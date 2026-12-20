import crypto from "crypto";
import Booking from "../models/Booking.js";
import Notification from "../models/Notification.js";
import {
  normalizePhoneNumber,
  verifyWebhookSignature,
  maskPhoneForLog,
  sendClientBookingAcceptedNotification,
  sendClientBookingRejectedNotification,
  sendVendorActionConfirmation,
  sendWhatsAppMessage,
} from "../utils/whatsappService.js";

// Bounded in-memory deduplication store for inbound webhook message IDs (prevents Meta retry duplicates)
const PROCESSED_MSG_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_PROCESSED_MSG_IDS = 5000;
const processedInboundMessages = new Map();

export const clearWebhookDeduplicationCache = () => {
  processedInboundMessages.clear();
};

const isDuplicateInboundMessage = (messageId) => {
  if (!messageId) return false;
  const now = Date.now();
  const recordedAt = processedInboundMessages.get(messageId);
  if (recordedAt && now - recordedAt < PROCESSED_MSG_TTL_MS) {
    return true;
  }

  // Prune expired or oldest entries if bounded capacity reached
  if (processedInboundMessages.size >= MAX_PROCESSED_MSG_IDS) {
    for (const [key, ts] of processedInboundMessages.entries()) {
      if (now - ts >= PROCESSED_MSG_TTL_MS || processedInboundMessages.size >= MAX_PROCESSED_MSG_IDS) {
        processedInboundMessages.delete(key);
        if (processedInboundMessages.size < MAX_PROCESSED_MSG_IDS * 0.8) break;
      }
    }
  }

  processedInboundMessages.set(messageId, now);
  return false;
};

// Monotonic status progression ranking to prevent out-of-order regressions or duplicate updates
const STATUS_RANK = {
  not_sent: 0,
  skipped: 0,
  sent: 1,
  delivered: 2,
  read: 3,
  failed: 1,
};

const timingSafeEqualString = (a, b) => {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

// Helper for date key
const toDateKey = (dateVal) => {
  if (!dateVal) return "";
  if (typeof dateVal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateVal.trim())) {
    return dateVal.trim();
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Applies a Meta status callback monotonically and idempotently to a booking's tracking subdocument.
 */
const applyTrackingStatusUpdate = (booking, trackingField, eventPrefix, newStatus, timestamp, errorMsg) => {
  const normalizedStatus = String(newStatus || "").toLowerCase();
  if (!["sent", "delivered", "read", "failed"].includes(normalizedStatus)) {
    return false;
  }

  if (!booking.whatsappTracking) {
    booking.whatsappTracking = { history: [] };
  }
  if (!booking.whatsappTracking[trackingField]) {
    booking.whatsappTracking[trackingField] = { status: "not_sent" };
  }
  if (!Array.isArray(booking.whatsappTracking.history)) {
    booking.whatsappTracking.history = [];
  }

  const target = booking.whatsappTracking[trackingField];
  const currentStatus = target.status || "not_sent";

  // Idempotent: ignore exact duplicate status
  if (currentStatus === normalizedStatus) {
    return false;
  }

  const currentRank = STATUS_RANK[currentStatus] ?? 0;
  const nextRank = STATUS_RANK[normalizedStatus] ?? 0;

  // Never regress a delivered/read message back to sent/failed, or read back to delivered
  if (normalizedStatus === "failed") {
    if (currentRank >= STATUS_RANK.delivered) return false;
    target.status = "failed";
    target.error = errorMsg || "Delivery failed";
  } else {
    if (nextRank <= currentRank && currentStatus !== "not_sent" && currentStatus !== "skipped") {
      return false;
    }
    target.status = normalizedStatus;
    if (normalizedStatus === "sent" && !target.sentAt) {
      target.sentAt = timestamp;
    } else if (normalizedStatus === "delivered") {
      target.deliveredAt = timestamp;
    } else if (normalizedStatus === "read") {
      if (!target.deliveredAt) target.deliveredAt = timestamp;
      target.readAt = timestamp;
    }
  }

  booking.whatsappTracking.history.push({
    eventType: `${eventPrefix}_${normalizedStatus}`,
    timestamp,
    details: `Status updated to ${normalizedStatus}`,
  });

  return true;
};

/**
 * 1. GET /api/whatsapp/webhook – Verification handshake for Meta Cloud API
 * Fails closed if WHATSAPP_VERIFY_TOKEN is not configured; never logs token values.
 */
export const verifyWebhook = (req, res) => {
  const mode = req.query?.["hub.mode"];
  const token = req.query?.["hub.verify_token"];
  const challenge = req.query?.["hub.challenge"];

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!expectedToken) {
    console.error("WHATSAPP_VERIFY_TOKEN is not configured. Rejecting webhook verification.");
    return res.status(500).json({ success: false, message: "Webhook verification is not configured" });
  }

  if (mode && token) {
    if (mode === "subscribe" && timingSafeEqualString(token, expectedToken)) {
      console.log("✓ WhatsApp Webhook verified successfully!");
      const statusRes = res.status(200);
      if (typeof statusRes.type === "function") {
        return statusRes.type("text/plain").send(String(challenge ?? ""));
      }
      return statusRes.send(String(challenge ?? ""));
    }
    console.warn("⚠️ WhatsApp Webhook verification token mismatch.");
    return res.status(403).json({ success: false, message: "Verification token mismatch" });
  }

  return res.status(400).json({ success: false, message: "Invalid verification request parameters" });
};

/**
 * Core business logic for processing vendor Accept / Reject action
 */
export const processVendorAction = async ({ action, bookingId, senderPhone }) => {
  if (!bookingId || !action) {
    return { success: false, code: "INVALID_REQUEST", message: "Missing booking ID or action" };
  }

  const normalizedAction = String(action).trim().toUpperCase();
  if (normalizedAction !== "ACCEPT" && normalizedAction !== "REJECT") {
    return { success: false, code: "UNKNOWN_ACTION", message: `Unknown action: ${action}` };
  }

  // 1. Fetch Booking safely (handle Mongoose CastError on invalid IDs)
  let booking;
  try {
    let query = Booking.findById(String(bookingId).trim());
    if (typeof query?.populate === "function") {
      const popRes = query.populate("service", "title price advanceAmount");
      if (typeof popRes?.populate === "function") {
        query = popRes.populate("vendor", "name businessName phone email whatsappNumber");
      } else {
        query = popRes;
      }
    }
    booking = await query;
  } catch (err) {
    if (err?.name === "CastError") {
      return { success: false, code: "INVALID_BOOKING_ID", message: "Invalid booking ID format" };
    }
    throw err;
  }

  if (!booking) {
    return { success: false, code: "BOOKING_NOT_FOUND", message: `Booking #${bookingId} not found` };
  }

  // 2. Vendor Authorization Check (strict normalized E.164 equality)
  const senderCheck = normalizePhoneNumber(senderPhone);
  const vendorPhoneCheck = normalizePhoneNumber(booking.vendor?.phone);
  const vendorWaCheck = normalizePhoneNumber(booking.vendor?.whatsappNumber);

  const isAuthorized = Boolean(
    senderCheck.isValid &&
      ((vendorPhoneCheck.isValid && senderCheck.normalized === vendorPhoneCheck.normalized) ||
        (vendorWaCheck.isValid && senderCheck.normalized === vendorWaCheck.normalized))
  );

  if (!isAuthorized) {
    console.warn(
      `Unauthorized WhatsApp action attempt on booking #${bookingId} from ${maskPhoneForLog(senderPhone)}`
    );
    return {
      success: false,
      code: "UNAUTHORIZED_VENDOR",
      message: "Sender phone does not match the assigned vendor for this booking.",
      booking,
    };
  }

  const senderNorm = senderCheck.normalized;

  // 3. Status Check: Must still be Pending
  if (booking.status !== "Pending") {
    return {
      success: false,
      code: "ALREADY_PROCESSED",
      message: `Booking #${bookingId} is already marked as ${booking.status}.`,
      currentStatus: booking.status,
      booking,
    };
  }

  if (!booking.whatsappTracking) {
    booking.whatsappTracking = {
      vendorNotification: { status: "not_sent", retryCount: 0 },
      vendorResponse: { received: false, action: "none", source: "none" },
      customerNotification: { status: "not_sent", type: "none", retryCount: 0 },
      paymentNotification: { status: "not_sent" },
      history: [],
    };
  }
  if (!Array.isArray(booking.whatsappTracking.history)) {
    booking.whatsappTracking.history = [];
  }

  const now = new Date();

  // 4. If Accepting: Check Date Availability & Double Booking Conflict
  if (normalizedAction === "ACCEPT") {
    const dateKey = booking.eventDateKey || toDateKey(booking.eventDate);
    const parsedDate = new Date(dateKey + "T00:00:00.000Z");
    const startOfDay = new Date(parsedDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(parsedDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const existingAccepted = await Booking.findOne({
      _id: { $ne: booking._id },
      status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] },
      $and: [
        {
          $or: [
            { service: booking.service?._id || booking.service },
            { vendor: booking.vendor?._id || booking.vendor },
          ],
        },
        {
          $or: [
            { eventDateKey: dateKey },
            { eventDate: { $gte: startOfDay, $lte: endOfDay } },
          ],
        },
      ],
    });

    if (existingAccepted) {
      return {
        success: false,
        code: "DATE_CONFLICT",
        message: `Cannot Accept: Vendor is already booked on ${dateKey}.`,
        booking,
      };
    }

    // Update to Accepted
    booking.status = "Accepted";
    if (booking.bookingType !== "Offline" && !booking.advancePaid) {
      booking.paymentStatus = "Awaiting Payment";
    }
    booking.vendorRespondedAt = now;
    booking.vendorResponseSource = "whatsapp";
    if (!booking.vendorViewed) {
      booking.vendorViewed = true;
      booking.vendorViewedAt = now;
    }

    booking.whatsappTracking.vendorResponse = {
      received: true,
      action: "accepted",
      source: "whatsapp",
      receivedAt: now,
      senderPhone: senderNorm,
    };

    booking.whatsappTracking.history.push({
      eventType: "vendor_accepted_via_whatsapp",
      timestamp: now,
      details: `Vendor accepted booking via WhatsApp from ${maskPhoneForLog(senderNorm)}`,
    });

    await booking.save();

    // Notify Customer via WhatsApp (non-blocking)
    let clientNotificationResult = { success: false, skipped: true, error: "Not attempted" };
    try {
      clientNotificationResult = await sendClientBookingAcceptedNotification(
        booking,
        booking.vendor,
        booking.service
      );
    } catch (waErr) {
      clientNotificationResult = { success: false, error: waErr.message };
    }

    booking.whatsappTracking.customerNotification = {
      status: clientNotificationResult.success ? "sent" : clientNotificationResult.skipped ? "skipped" : "failed",
      type: "acceptance",
      messageId: clientNotificationResult.messageId || "",
      sentAt: clientNotificationResult.success ? now : null,
      deliveredAt: null,
      readAt: null,
      error: clientNotificationResult.error || "",
      recipientPhone: booking.customerPhone,
      retryCount: 0,
      lastRetryAt: null,
    };

    booking.whatsappTracking.history.push({
      eventType: clientNotificationResult.success
        ? "customer_acceptance_whatsapp_sent"
        : "customer_acceptance_whatsapp_failed",
      timestamp: now,
      details: clientNotificationResult.success
        ? `Sent acceptance WhatsApp to customer (${maskPhoneForLog(booking.customerPhone)})`
        : `Failed/Skipped sending customer WhatsApp: ${clientNotificationResult.error}`,
    });

    await booking.save();

    // Create in-app notification if customer user exists
    if (booking.customer) {
      try {
        await Notification.create({
          recipient: booking.customer,
          sender: booking.vendor?._id || booking.vendor,
          title: "Booking Request Accepted! 🎉",
          message: `Your booking for "${booking.service?.title || "Service"}" was accepted by the vendor via WhatsApp. Please proceed with the advance payment.`,
          link: `/payment/${booking._id}`,
        });
      } catch (notifErr) {
        console.error("In-app notification error on WhatsApp accept:", notifErr.message);
      }
    }

    // Send confirmation back to vendor (non-blocking)
    await sendVendorActionConfirmation(senderNorm, "accept", booking).catch(() => {});

    return {
      success: true,
      action: "Accepted",
      booking,
      clientNotificationResult,
    };
  }

  // 5. If Rejecting
  if (normalizedAction === "REJECT") {
    booking.status = "Rejected";
    booking.vendorRespondedAt = now;
    booking.vendorResponseSource = "whatsapp";
    if (!booking.vendorViewed) {
      booking.vendorViewed = true;
      booking.vendorViewedAt = now;
    }

    booking.whatsappTracking.vendorResponse = {
      received: true,
      action: "rejected",
      source: "whatsapp",
      receivedAt: now,
      senderPhone: senderNorm,
    };

    booking.whatsappTracking.history.push({
      eventType: "vendor_rejected_via_whatsapp",
      timestamp: now,
      details: `Vendor rejected booking via WhatsApp from ${maskPhoneForLog(senderNorm)}`,
    });

    await booking.save();

    // Notify Customer via WhatsApp (non-blocking)
    let clientNotificationResult = { success: false, skipped: true, error: "Not attempted" };
    try {
      clientNotificationResult = await sendClientBookingRejectedNotification(
        booking,
        booking.vendor,
        booking.service
      );
    } catch (waErr) {
      clientNotificationResult = { success: false, error: waErr.message };
    }

    booking.whatsappTracking.customerNotification = {
      status: clientNotificationResult.success ? "sent" : clientNotificationResult.skipped ? "skipped" : "failed",
      type: "rejection",
      messageId: clientNotificationResult.messageId || "",
      sentAt: clientNotificationResult.success ? now : null,
      deliveredAt: null,
      readAt: null,
      error: clientNotificationResult.error || "",
      recipientPhone: booking.customerPhone,
      retryCount: 0,
      lastRetryAt: null,
    };

    booking.whatsappTracking.history.push({
      eventType: clientNotificationResult.success
        ? "customer_rejection_whatsapp_sent"
        : "customer_rejection_whatsapp_failed",
      timestamp: now,
      details: clientNotificationResult.success
        ? `Sent rejection WhatsApp to customer (${maskPhoneForLog(booking.customerPhone)})`
        : `Failed/Skipped sending customer WhatsApp: ${clientNotificationResult.error}`,
    });

    await booking.save();

    // Create in-app notification if customer user exists
    if (booking.customer) {
      try {
        await Notification.create({
          recipient: booking.customer,
          sender: booking.vendor?._id || booking.vendor,
          title: "Booking Request Declined",
          message: `Your booking request for "${booking.service?.title || "Service"}" was declined by the vendor. You can explore other verified vendors.`,
          link: "/services",
        });
      } catch (notifErr) {
        console.error("In-app notification error on WhatsApp reject:", notifErr.message);
      }
    }

    // Send confirmation back to vendor (non-blocking)
    await sendVendorActionConfirmation(senderNorm, "reject", booking).catch(() => {});

    return {
      success: true,
      action: "Rejected",
      booking,
      clientNotificationResult,
    };
  }

  return { success: false, code: "UNHANDLED", message: "Unhandled action" };
};

/**
 * 2. POST /api/whatsapp/webhook – Inbound events & interactive button clicks
 */
export const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers?.["x-hub-signature-256"];
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    // Require rawBody captured via express.json verify hook in production
    const rawBody =
      req.rawBody !== undefined
        ? req.rawBody
        : process.env.NODE_ENV === "production"
        ? null
        : req.body !== undefined
        ? JSON.stringify(req.body)
        : null;

    const isSignatureValid = verifyWebhookSignature(rawBody, signature, appSecret);

    if (!isSignatureValid) {
      console.warn("⚠️ Invalid or missing WhatsApp Webhook Signature!");
      return res.status(401).json({ success: false, message: "Invalid webhook signature" });
    }

    const payload = req.body || {};

    if (payload.object === "whatsapp_business_account" && Array.isArray(payload.entry)) {
      for (const entry of payload.entry) {
        if (!Array.isArray(entry.changes)) continue;

        for (const change of entry.changes) {
          const value = change.value;
          if (!value || value.messaging_product !== "whatsapp") continue;

          // A) Process Status Callbacks (sent, delivered, read, failed)
          if (Array.isArray(value.statuses)) {
            for (const statusObj of value.statuses) {
              try {
                const messageId = typeof statusObj?.id === "string" ? statusObj.id.trim() : "";
                const newStatus = statusObj?.status;
                // Critical guard: never query empty messageId (would match unrelated bookings with default "")
                if (!messageId || !newStatus) continue;

                const timestamp = statusObj.timestamp
                  ? new Date(Number(statusObj.timestamp) * 1000)
                  : new Date();
                const errorMsg =
                  statusObj.errors?.[0]?.title ||
                  statusObj.errors?.[0]?.message ||
                  "Delivery failed";

                const vendorBooking = await Booking.findOne({
                  "whatsappTracking.vendorNotification.messageId": messageId,
                });
                if (vendorBooking) {
                  const changed = applyTrackingStatusUpdate(
                    vendorBooking,
                    "vendorNotification",
                    "vendor_notification",
                    newStatus,
                    timestamp,
                    errorMsg
                  );
                  if (changed) await vendorBooking.save();
                }

                const customerBooking = await Booking.findOne({
                  "whatsappTracking.customerNotification.messageId": messageId,
                });
                if (customerBooking) {
                  const changed = applyTrackingStatusUpdate(
                    customerBooking,
                    "customerNotification",
                    "customer_notification",
                    newStatus,
                    timestamp,
                    errorMsg
                  );
                  if (changed) await customerBooking.save();
                }

                const paymentBooking = await Booking.findOne({
                  "whatsappTracking.paymentNotification.messageId": messageId,
                });
                if (paymentBooking) {
                  const changed = applyTrackingStatusUpdate(
                    paymentBooking,
                    "paymentNotification",
                    "payment_notification",
                    newStatus,
                    timestamp,
                    errorMsg
                  );
                  if (changed) await paymentBooking.save();
                }
              } catch (statusErr) {
                console.error("WhatsApp status callback processing error:", statusErr.message);
              }
            }
          }

          // B) Process Incoming Messages & Button Replies
          if (Array.isArray(value.messages)) {
            for (const msg of value.messages) {
              try {
                if (!msg) continue;

                // Deduplicate repeated Meta webhook deliveries by msg.id
                if (msg.id && isDuplicateInboundMessage(msg.id)) {
                  console.log(`ℹ️ Skipping duplicate WhatsApp webhook message ID: ${msg.id}`);
                  continue;
                }

                const senderPhone = msg.from;
                let action = null;
                let bookingId = null;

                // 1. Interactive Button Reply
                if (msg.type === "interactive" && msg.interactive?.button_reply) {
                  const buttonId = msg.interactive.button_reply.id || "";
                  const parts = buttonId.split("_");
                  action = parts[0]?.toUpperCase();
                  bookingId = parts.slice(1).join("_");
                }
                // 2. Quick Reply Button (Template button)
                else if (msg.type === "button" && msg.button?.payload) {
                  const payloadStr = msg.button.payload;
                  const parts = payloadStr.split("_");
                  action = parts[0]?.toUpperCase();
                  bookingId = parts.slice(1).join("_");
                }
                // 3. Fallback Text ("ACCEPT <bookingId>" or "REJECT <bookingId>")
                else if (msg.type === "text" && msg.text?.body) {
                  const text = msg.text.body.trim();
                  const parts = text.split(/\s+/);
                  if (
                    parts[0] &&
                    (parts[0].toUpperCase() === "ACCEPT" || parts[0].toUpperCase() === "REJECT")
                  ) {
                    action = parts[0].toUpperCase();
                    bookingId = parts[1];
                  }
                }

                if (action && bookingId) {
                  console.log(
                    `Processing inbound WhatsApp action: ${action} for booking #${bookingId} from ${maskPhoneForLog(senderPhone)}`
                  );
                  const actionResult = await processVendorAction({
                    action,
                    bookingId,
                    senderPhone,
                  });

                  // If action failed, inform sender via WhatsApp cleanly
                  if (!actionResult.success) {
                    const replyText =
                      actionResult.code === "UNAUTHORIZED_VENDOR"
                        ? `⛔ *Unauthorized*\nYour phone number is not registered to manage booking #${bookingId}.`
                        : actionResult.code === "ALREADY_PROCESSED"
                        ? `⚠️ *Already Handled*\nBooking #${bookingId} is already marked as *${actionResult.currentStatus}*. No further changes can be made.`
                        : actionResult.code === "DATE_CONFLICT"
                        ? `❌ *Date Conflict*\nYou already have a confirmed booking on this date. Booking #${bookingId} cannot be accepted.`
                        : `⚠️ *Notice*\nCould not process request for booking #${bookingId}: ${actionResult.message}`;

                    await sendWhatsAppMessage({
                      to: senderPhone,
                      type: "text",
                      text: replyText,
                    });
                  }
                }
              } catch (msgErr) {
                console.error("WhatsApp inbound message processing error:", msgErr.message);
              }
            }
          }
        }
      }
    }

    // Always respond 200 OK swiftly to Meta
    return res.status(200).json({ success: true, message: "Webhook processed" });
  } catch (error) {
    console.error("WhatsApp Webhook Error:", error.message);
    // Return 200 so Meta does not flood retries on internal unexpected errors, without leaking internals
    return res.status(200).json({
      success: false,
      message: "Webhook processing encountered an internal error",
    });
  }
};
