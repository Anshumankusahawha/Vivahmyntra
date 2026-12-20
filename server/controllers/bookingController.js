import Booking from "../models/Booking.js";
import Service from "../models/Service.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { calculatePaymentBreakdown } from "../config/paymentConfig.js";
import { releaseCouponReservation } from "../services/couponService.js";
import { sendEmail } from "../utils/sendEmail.js";
import {
  sendVendorBookingNotification,
  sendClientBookingSubmittedNotification,
  sendClientBookingAcceptedNotification,
  sendClientBookingRejectedNotification,
  sendVendorBookingCancelledNotification,
  sendAdminWhatsAppAlert,
} from "../utils/whatsappService.js";

// Helper to convert Date object or string into YYYY-MM-DD local format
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

export const checkVendorAvailability = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { date } = req.query;

    if (!vendorId) {
      return res.status(400).json({ success: false, message: "Vendor ID is required" });
    }

    if (!date) {
      return res.status(400).json({ success: false, message: "Date is required" });
    }

    const dateKey = toDateKey(date);
    if (!dateKey) {
      return res.status(400).json({ success: false, message: "Invalid date format" });
    }

    const parsedDate = new Date(dateKey + "T00:00:00.000Z");
    const startOfDay = new Date(parsedDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(parsedDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const existingBooking = await Booking.findOne({
      vendor: vendorId,
      status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] },
      $or: [
        { eventDateKey: dateKey },
        { eventDate: { $gte: startOfDay, $lte: endOfDay } }
      ]
    });

    if (existingBooking) {
      return res.json({
        success: true,
        available: false,
        message: "Vendor is already booked for this date"
      });
    }

    res.json({
      success: true,
      available: true,
      message: "Vendor is available for this date"
    });
  } catch (error) {
    console.error("Check availability error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getVendorUnavailableDates = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!vendorId) {
      return res.status(400).json({ success: false, message: "Vendor ID is required" });
    }

    const acceptedBookings = await Booking.find({
      vendor: vendorId,
      status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] }
    })
      .populate("service", "title")
      .select("eventDate eventDateKey bookingType status customerName customerPhone address message totalAmount paymentType paymentStatus");

    // Check if requester is the vendor owner or admin (can see private client booking details)
    const isAuthorizedVendorOrAdmin = Boolean(
      req.user && (req.user.id === String(vendorId) || req.user.role === "admin")
    );

    const datesSet = new Set();
    const dateMap = {};

    acceptedBookings.forEach((b) => {
      const key = b.eventDateKey || toDateKey(b.eventDate);
      if (key) {
        datesSet.add(key);
        if (isAuthorizedVendorOrAdmin) {
          // Full details for vendor/admin
          dateMap[key] = {
            bookingId: b._id,
            bookingType: b.bookingType || "Online",
            status: b.status,
            serviceTitle: b.service?.title || "Service",
            customerName: b.customerName,
            customerPhone: b.customerPhone,
            address: b.address,
            totalAmount: b.totalAmount,
            paymentType: b.paymentType,
            paymentStatus: b.paymentStatus,
          };
        } else {
          // Public view - only availability indicator, no private customer PII
          dateMap[key] = {
            bookingId: b._id,
            bookingType: b.bookingType || "Online",
            status: b.status,
            isBooked: true,
            serviceTitle: b.service?.title || "Booked",
          };
        }
      }
    });

    res.json({
      success: true,
      dates: Array.from(datesSet).sort(),
      dateDetails: dateMap,
    });
  } catch (error) {
    console.error("Get unavailable dates error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const createBooking = async (req, res) => {
  try {
    const {
      serviceId,
      customerName,
      customerEmail,
      customerPhone,
      eventDate,
      address,
      message,
      selectedOptions: requestedOptions,
    } = req.body;

    // Validate the authenticated client identity on backend - do not trust frontend
    const dbCustomer = await User.findById(req.user?.id);
    if (!dbCustomer || (dbCustomer.role && dbCustomer.role !== 'user')) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only customer accounts can book services.',
      });
    }

    if (!eventDate) {
      return res.status(400).json({
        success: false,
        message: "Event Date is mandatory",
      });
    }

    const dateKey = toDateKey(eventDate);
    if (!dateKey) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date format",
      });
    }

    const todayKey = toDateKey(new Date());
    if (dateKey < todayKey) {
      return res.status(400).json({
        success: false,
        message: "Event date cannot be a past date",
      });
    }

    const service = await Service.findById(serviceId).populate(
      "vendor",
      "name email phone whatsappNumber whatsappOptedOut businessName"
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const targetVendorId = service.vendor._id || service.vendor;
    const parsedDate = new Date(dateKey + "T00:00:00.000Z");
    const startOfDay = new Date(parsedDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(parsedDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Double-booking check: verify vendor/service does not already have an active booking on this date
    const existingAccepted = await Booking.findOne({
      status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] },
      $and: [
        { $or: [{ service: service._id }, { vendor: targetVendorId }] },
        { $or: [{ eventDateKey: dateKey }, { eventDate: { $gte: startOfDay, $lte: endOfDay } }] },
      ],
    });

    if (existingAccepted) {
      return res.status(409).json({
        success: false,
        message: "This service is already booked for this date.",
      });
    }

    const basePrice = Number(service.price || 0);

    // Validate and snapshot selected options
    let selectedOptionsSnapshot = [];
    let optionsTotal = 0;

    if (requestedOptions && Array.isArray(requestedOptions)) {
      for (const reqOpt of requestedOptions) {
        const matched = (service.options || []).find(
          (o) =>
            (o._id && String(o._id) === String(reqOpt._id || reqOpt.optionId)) ||
            (o.name && o.name.toLowerCase() === String(reqOpt.name || "").toLowerCase())
        );

        if (matched && matched.isAvailable !== false) {
          const optPrice = Number(matched.price || 0);
          optionsTotal += optPrice;
          selectedOptionsSnapshot.push({
            optionId: matched._id ? String(matched._id) : reqOpt.optionId || "",
            name: matched.name,
            price: optPrice,
            image: matched.image || "",
            description: matched.description || "",
          });
        }
      }
    }

    const { totalAmount, advanceAmount, remainingAmount } = calculatePaymentBreakdown(basePrice + optionsTotal);

    const commPct = Number(service.commissionPercentage || 10);
    const commissionAmount = Number(((totalAmount * commPct) / 100).toFixed(2));
    const leadFee = Number(service.leadPrice || 0);

    const effectiveCustomerName = (customerName || dbCustomer.name || "Customer").trim();
    const effectiveCustomerEmail = (customerEmail || dbCustomer.email || "").trim();
    const effectiveCustomerPhone = (customerPhone || dbCustomer.phone || "").trim();

    const booking = await Booking.create({
      customer: dbCustomer._id,
      service: service._id,
      vendor: service.vendor._id || service.vendor,
      customerName: effectiveCustomerName,
      customerEmail: effectiveCustomerEmail,
      customerPhone: effectiveCustomerPhone,
      eventDate,
      eventDateKey: dateKey,
      address,
      message,
      basePrice,
      selectedOptions: selectedOptionsSnapshot,
      totalAmount,
      advanceAmount,
      originalAdvanceAmount: advanceAmount,
      remainingAmount,
      commissionAmount,
      leadFee,
      paymentStatus: "Not Initiated",
    });

    // Send WhatsApp Notification to Vendor
    try {
      if (!booking.whatsappTracking) {
        booking.whatsappTracking = {
          vendorNotification: { status: "not_sent", retryCount: 0 },
          vendorResponse: { received: false, action: "none", source: "none" },
          customerNotification: { status: "not_sent", type: "none", retryCount: 0 },
          paymentNotification: { status: "not_sent" },
          history: [],
        };
      }
      const waResult = await sendVendorBookingNotification(booking, service.vendor, service);
      booking.whatsappTracking.vendorNotification = {
        status: waResult.success ? "sent" : (waResult.skipped ? "skipped" : "failed"),
        messageId: waResult.messageId || "",
        sentAt: waResult.success ? new Date() : null,
        deliveredAt: null,
        readAt: null,
        error: waResult.error || "",
        recipientPhone: waResult.recipientPhone || service.vendor?.whatsappNumber || service.vendor?.phone || "",
        retryCount: 0,
        lastRetryAt: null,
      };
      booking.whatsappTracking.history.push({
        eventType: waResult.success ? "vendor_whatsapp_sent" : (waResult.skipped ? "vendor_whatsapp_skipped" : "vendor_whatsapp_failed"),
        timestamp: new Date(),
        details: waResult.success
          ? `Sent booking alert to vendor (${waResult.recipientPhone})`
          : `Vendor WhatsApp notification ${waResult.skipped ? "skipped" : "failed"}: ${waResult.error}`,
      });
      if (typeof booking.save === "function") {
        await booking.save();
      }
    } catch (waError) {
      console.error("Vendor WhatsApp notification trigger error:", waError.message);
    }

    // Non-blocking Customer booking submission WhatsApp confirmation
    try {
      const custSubResult = await sendClientBookingSubmittedNotification(booking, service.vendor, service);
      if (booking.whatsappTracking && Array.isArray(booking.whatsappTracking.history)) {
        booking.whatsappTracking.history.push({
          eventType: custSubResult.success
            ? "customer_submission_whatsapp_sent"
            : custSubResult.skipped
            ? "customer_submission_whatsapp_skipped"
            : "customer_submission_whatsapp_failed",
          timestamp: new Date(),
          details: custSubResult.success
            ? "Sent booking submission confirmation to customer"
            : `Customer submission WhatsApp ${custSubResult.skipped ? "skipped" : "failed"}: ${custSubResult.error}`,
        });
        if (typeof booking.save === "function") {
          await booking.save();
        }
      }
    } catch (custWaErr) {
      console.error("Customer submission WhatsApp error:", custWaErr.message);
    }

    // Optional non-blocking Admin WhatsApp alert (only if WHATSAPP_ADMIN_PHONE is set)
    try {
      await sendAdminWhatsAppAlert({
        templateKey: "admin_new_booking",
        templateParams: [
          String(booking._id),
          service.title || "Wedding Service",
          dateKey,
          `₹${Number(totalAmount || 0).toLocaleString("en-IN")}`,
        ],
        text: `📋 *New Booking Alert – VivahMyntra*\nBooking #${booking._id}\nService: ${service.title}\nDate: ${dateKey}\nTotal: ₹${Number(totalAmount || 0).toLocaleString("en-IN")}`,
      });
    } catch (admWaErr) {
      console.error("Admin booking WhatsApp alert error:", admWaErr.message);
    }

    // Create Notification for Vendor
    await Notification.create({
      recipient: service.vendor._id || service.vendor,
      sender: dbCustomer._id,
      title: "New Booking Request",
      message: `You have a new booking request from ${effectiveCustomerName} for service "${service.title}".`,
      link: "/vendor/bookings",
    });

    // Send Emails to Customer & Vendor
    sendEmail({
      to: effectiveCustomerEmail,
      subject: "Booking Request Received - VivahMyntra",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #720b22;">Booking Request Submitted</h2>
          <p>Hi <strong>${effectiveCustomerName}</strong>,</p>
          <p>Your booking request for <strong>${service.title}</strong> has been sent to the vendor.</p>
          <p><strong>Event Date:</strong> ${new Date(eventDate).toLocaleDateString()}</p>
          <p><strong>Location:</strong> ${address}</p>
          <p>We will notify you once the vendor responds.</p>
          <br>
          <p>Best regards,<br>Team VivahMyntra</p>
        </div>
      `,
    });

    if (service.vendor && service.vendor.email) {
      sendEmail({
        to: service.vendor.email,
        subject: "New Booking Request - VivahMyntra",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #2563eb;">New Booking Request Received</h2>
            <p>Hi <strong>${service.vendor.name}</strong>,</p>
            <p>You received a new booking request for <strong>${service.title}</strong> from ${customerName}.</p>
            <p><strong>Event Date:</strong> ${new Date(eventDate).toLocaleDateString()}</p>
            <p>Please log in to your Vendor Dashboard to Accept or Reject this request.</p>
          </div>
        `,
      });
    }

    res.status(201).json({
      success: true,
      message: "Booking Request Sent",
      booking,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const getVendorBookings = async (req, res) => {
  try {
    // Automatically record vendor viewing timestamp for unviewed bookings
    await Booking.updateMany(
      { vendor: req.user.id, vendorViewed: false },
      { $set: { vendorViewed: true, vendorViewedAt: new Date() } }
    );

    const bookings = await Booking.find({
      vendor: req.user.id,
    })
      .populate("service", "title image price category city location description")
      .populate("vendor", "name phone email businessName city location")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customer: req.user.id,
    })
      .populate("service", "title image price city description")
      .populate("vendor", "name phone email city")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    let query = Booking.findById(id);
    if (typeof query?.populate === "function") {
      const popRes = query.populate("service", "title price advanceAmount");
      if (typeof popRes?.populate === "function") {
        query = popRes.populate("vendor", "name businessName phone email whatsappNumber");
      } else {
        query = popRes;
      }
    }
    const booking = await query;

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Security: Check vendor ownership (unless admin)
    const vendorIdStr = booking.vendor?._id ? booking.vendor._id.toString() : booking.vendor?.toString();
    if (req.user?.role !== "admin" && vendorIdStr !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only update bookings assigned to your vendor account.",
      });
    }

    // Status validation: prevent changing already accepted/rejected bookings or re-triggering same status
    if (booking.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot update booking: already marked as ${booking.status}.`,
      });
    }

    if (status === "Accepted" || status === "Confirmed") {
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
          { $or: [{ service: booking.service?._id || booking.service }, { vendor: vendorIdStr }] },
          { $or: [{ eventDateKey: dateKey }, { eventDate: { $gte: startOfDay, $lte: endOfDay } }] },
        ],
      });

      if (existingAccepted) {
        return res.status(409).json({
          success: false,
          message: `Cannot Accept: Vendor is already booked on ${dateKey}`,
        });
      }
    }

    const now = new Date();
    booking.status = status;
    if ((status === "Accepted" || status === "Confirmed") && booking.bookingType !== "Offline" && !booking.advancePaid) {
      booking.paymentStatus = "Awaiting Payment";
      const breakdown = calculatePaymentBreakdown(booking.totalAmount || booking.service?.price || 0);
      booking.totalAmount = breakdown.totalAmount;
      booking.originalAdvanceAmount = breakdown.advanceAmount;
      booking.advanceAmount = breakdown.advanceAmount;
      booking.remainingAmount = breakdown.remainingAmount;
    } else if (status === "Rejected" && (booking.couponRedemption || booking.couponCode)) {
      await releaseCouponReservation({
        booking,
        actorId: req.user?.id || null,
        actorRole: req.user?.role === "admin" ? "admin" : "vendor",
        reason: "Released because vendor rejected the booking.",
        ipAddress: req.ip || "",
      });
    }
    booking.vendorRespondedAt = now;
    booking.vendorResponseSource = "dashboard";
    if (!booking.vendorViewed) {
      booking.vendorViewed = true;
      booking.vendorViewedAt = now;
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

    booking.whatsappTracking.vendorResponse = {
      received: true,
      action: status.toLowerCase(),
      source: "dashboard",
      receivedAt: now,
      senderPhone: req.user?.phone || "",
    };

    booking.whatsappTracking.history.push({
      eventType: `vendor_${status.toLowerCase()}_via_dashboard`,
      timestamp: now,
      details: `Vendor updated booking status to ${status} via Web Dashboard`,
    });

    await booking.save();

    // Trigger WhatsApp notification to customer
    if (status === "Accepted" || status === "Confirmed") {
      try {
        const clientWaResult = await sendClientBookingAcceptedNotification(booking, booking.vendor, booking.service);
        booking.whatsappTracking.customerNotification = {
          status: clientWaResult.success ? "sent" : (clientWaResult.skipped ? "skipped" : "failed"),
          type: "acceptance",
          messageId: clientWaResult.messageId || "",
          sentAt: clientWaResult.success ? now : null,
          deliveredAt: null,
          readAt: null,
          error: clientWaResult.error || "",
          recipientPhone: booking.customerPhone,
          retryCount: 0,
          lastRetryAt: null,
        };
        booking.whatsappTracking.history.push({
          eventType: clientWaResult.success ? "customer_acceptance_whatsapp_sent" : "customer_acceptance_whatsapp_failed",
          timestamp: now,
          details: clientWaResult.success
            ? `Customer WhatsApp notification sent (${booking.customerPhone})`
            : `Customer WhatsApp notification skipped/failed: ${clientWaResult.error}`,
        });
        if (typeof booking.save === "function") {
        await booking.save();
      }
      } catch (waErr) {
        console.error("Client WhatsApp notification error:", waErr.message);
      }
    } else if (status === "Rejected") {
      try {
        const clientWaResult = await sendClientBookingRejectedNotification(booking, booking.vendor, booking.service);
        booking.whatsappTracking.customerNotification = {
          status: clientWaResult.success ? "sent" : (clientWaResult.skipped ? "skipped" : "failed"),
          type: "rejection",
          messageId: clientWaResult.messageId || "",
          sentAt: clientWaResult.success ? now : null,
          deliveredAt: null,
          readAt: null,
          error: clientWaResult.error || "",
          recipientPhone: booking.customerPhone,
          retryCount: 0,
          lastRetryAt: null,
        };
        booking.whatsappTracking.history.push({
          eventType: clientWaResult.success ? "customer_rejection_whatsapp_sent" : "customer_rejection_whatsapp_failed",
          timestamp: now,
          details: clientWaResult.success
            ? `Customer WhatsApp rejection sent (${booking.customerPhone})`
            : `Customer WhatsApp rejection skipped/failed: ${clientWaResult.error}`,
        });
        if (typeof booking.save === "function") {
        await booking.save();
      }
      } catch (waErr) {
        console.error("Client WhatsApp rejection notification error:", waErr.message);
      }
    }

    // Create In-App Notification for Customer if customer user exists
    if (booking.customer) {
      await Notification.create({
        recipient: booking.customer,
        sender: req.user.id,
        title: `Booking Request ${status}`,
        message:
          status === "Accepted" || status === "Confirmed"
            ? `Your booking for "${booking.service?.title || "Service"}" has been accepted! Please pay the advance via UPI QR to confirm.`
            : `Your booking for "${booking.service?.title || "Service"}" has been ${status.toLowerCase()} by the vendor.`,
        link: status === "Accepted" || status === "Confirmed" ? `/payment/${booking._id}` : "/my-bookings",
      });
    }

    // Trigger Email if customerEmail provided
    if (booking.customerEmail) {
      sendEmail({
        to: booking.customerEmail,
        subject: `Booking Request ${status} - VivahMyntra`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: ${status === "Accepted" || status === "Confirmed" ? "#16a34a" : "#dc2626"};">
              Booking ${status}
            </h2>
            <p>Hi <strong>${booking.customerName}</strong>,</p>
            <p>Your booking request for <strong>${booking.service?.title || "Service"}</strong> has been <strong>${status}</strong>.</p>
            ${
              status === "Accepted" || status === "Confirmed"
                ? "<p>Your event date has been locked with the vendor.</p>"
                : "<p>Thank you for using VivahMyntra. You can explore other vendors on our platform.</p>"
            }
            <br>
            <p>Warm regards,<br>Team VivahMyntra</p>
          </div>
        `,
      });
    }

    res.json({
      success: true,
      message: `Booking ${status.toLowerCase()} successfully`,
      booking,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    let query = Booking.findOne({
      _id: id,
      customer: req.user.id,
    });
    if (typeof query?.populate === "function") {
      const popRes = query.populate("service", "title");
      if (typeof popRes?.populate === "function") {
        query = popRes.populate("vendor", "name businessName phone whatsappNumber whatsappOptedOut");
      } else {
        query = popRes;
      }
    }
    const booking = await query;

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (booking.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel a booking that has already been accepted or processed.",
      });
    }

    booking.status = "Cancelled";
    if (booking.couponRedemption || booking.couponCode) {
      await releaseCouponReservation({
        booking,
        actorId: req.user?.id || null,
        actorRole: "user",
        reason: "Released because customer cancelled the booking.",
        ipAddress: req.ip || "",
      });
    }
    await booking.save();

    // Non-blocking WhatsApp notification to vendor
    try {
      const vendorWaResult = await sendVendorBookingCancelledNotification(
        booking,
        booking.vendor,
        booking.service
      );
      if (booking.whatsappTracking && Array.isArray(booking.whatsappTracking.history)) {
        booking.whatsappTracking.history.push({
          eventType: vendorWaResult.success
            ? "vendor_cancellation_whatsapp_sent"
            : "vendor_cancellation_whatsapp_skipped",
          timestamp: new Date(),
          details: vendorWaResult.success
            ? "Sent booking cancellation WhatsApp to vendor"
            : `Vendor cancellation WhatsApp skipped/failed: ${vendorWaResult.error}`,
        });
        await booking.save();
      }
    } catch (waErr) {
      console.error("Vendor cancellation WhatsApp error:", waErr.message);
    }

    // Notify Vendor
    await Notification.create({
      recipient: booking.vendor?._id || booking.vendor,
      sender: req.user.id,
      title: "Booking Cancelled",
      message: `Customer ${booking.customerName} cancelled their pending booking request.`,
      link: "/vendor/bookings",
    });

    res.json({
      success: true,
      message: "Booking cancelled successfully",
      booking,
    });
  } catch (error) {
    console.error("Cancel Booking Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getVendorAnalytics = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const totalServices = await Service.countDocuments({ vendor: vendorId });

    const bookings = await Booking.find({ vendor: vendorId }).populate("service", "price title");

    const totalBookings = bookings.length;
    const acceptedBookings = bookings.filter((b) => b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid" || b.status === "Completed").length;
    const pendingBookings = bookings.filter((b) => b.status === "Pending").length;
    const rejectedBookings = bookings.filter((b) => b.status === "Rejected").length;
    const cancelledBookings = bookings.filter((b) => b.status === "Cancelled").length;

    // Calculate total revenue from accepted/confirmed bookings
    const totalRevenue = bookings
      .filter((b) => b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid" || b.status === "Completed")
      .reduce((sum, b) => sum + (b.totalAmount || b.service?.price || 0), 0);

    // Group bookings by month for chart representation
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyData = months.map((month, idx) => {
      const count = bookings.filter((b) => new Date(b.createdAt).getMonth() === idx).length;
      const revenue = bookings
        .filter((b) => (b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid" || b.status === "Completed") && new Date(b.createdAt).getMonth() === idx)
        .reduce((sum, b) => sum + (b.totalAmount || b.service?.price || 0), 0);

      return { month, bookings: count, revenue };
    });

    res.json({
      success: true,
      analytics: {
        totalServices,
        totalBookings,
        acceptedBookings,
        pendingBookings,
        rejectedBookings,
        cancelledBookings,
        totalRevenue,
        monthlyData,
        recentBookings: bookings.slice(0, 5),
      },
    });
  } catch (error) {
    console.error("Vendor Analytics Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= OFFLINE BOOKING CONTROLLER FUNCTIONS =================

export const createOfflineBooking = async (req, res) => {
  try {
    const {
      serviceId,
      eventDate,
      customerName,
      customerPhone,
      customerEmail,
      address,
      message,
      notes,
      bookingAmount,
      paymentType,
      paymentStatus,
    } = req.body;

    if (!eventDate) {
      return res.status(400).json({ success: false, message: "Date is required to block." });
    }

    const dateKey = toDateKey(eventDate);
    if (!dateKey) {
      return res.status(400).json({ success: false, message: "Invalid event date format" });
    }

    let service = null;
    if (serviceId) {
      service = await Service.findById(serviceId);
      if (service && service.vendor.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized: You can only block dates for your own services.",
        });
      }
    } else {
      service = await Service.findOne({ vendor: req.user.id });
    }

    const parsedDate = new Date(dateKey + "T00:00:00.000Z");
    const startOfDay = new Date(parsedDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(parsedDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Critical Backend Date Conflict Check across all vendor bookings (Online & Offline)
    const existingActiveBooking = await Booking.findOne({
      vendor: req.user.id,
      status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] },
      $or: [
        { eventDateKey: dateKey },
        { eventDate: { $gte: startOfDay, $lte: endOfDay } }
      ]
    });

    if (existingActiveBooking) {
      return res.status(409).json({
        success: false,
        message: `Date (${dateKey}) is already marked as booked / unavailable!`,
      });
    }

    const totalAmt = bookingAmount !== undefined && bookingAmount !== "" ? Number(bookingAmount) : (service?.price ? Number(service.price) : 0);

    const offlineBooking = await Booking.create({
      service: service ? service._id : undefined,
      vendor: req.user.id,
      customerName: customerName?.trim() || "Offline Booking",
      customerPhone: customerPhone?.trim() || "N/A",
      customerEmail: customerEmail?.trim() || "",
      eventDate: parsedDate,
      eventDateKey: dateKey,
      address: address?.trim() || "Offline Event Venue",
      message: notes?.trim() || message?.trim() || "Date Blocked by Vendor (Offline)",
      bookingType: "Offline",
      status: "Confirmed",
      paymentType: paymentType || "Cash",
      paymentStatus: paymentStatus || "Paid Offline",
      totalAmount: totalAmt,
      basePrice: service?.price ? Number(service.price) : 0,
    });

    const populatedBooking = await Booking.findById(offlineBooking._id).populate("service", "title category price");

    res.status(201).json({
      success: true,
      message: `Date (${dateKey}) marked as booked successfully!`,
      booking: populatedBooking,
    });
  } catch (error) {
    console.error("Create Offline Booking Error:", error);
    res.status(500).json({ success: false, message: error.message || "Server Error" });
  }
};

export const updateOfflineBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      eventDate,
      customerName,
      customerPhone,
      customerEmail,
      address,
      message,
      notes,
      bookingAmount,
      paymentType,
      paymentStatus,
    } = req.body;

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Offline booking not found" });
    }

    // Security Check: Must be the vendor who owns this booking
    if (booking.vendor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only edit your own offline bookings.",
      });
    }

    if (booking.bookingType !== "Offline") {
      return res.status(400).json({
        success: false,
        message: "Only offline bookings can be edited through this action.",
      });
    }

    if (eventDate) {
      const dateKey = toDateKey(eventDate);
      const currentKey = booking.eventDateKey || toDateKey(booking.eventDate);

      if (dateKey !== currentKey) {
        const parsedDate = new Date(dateKey + "T00:00:00.000Z");
        const startOfDay = new Date(parsedDate);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(parsedDate);
        endOfDay.setUTCHours(23, 59, 59, 999);

        const existingBooking = await Booking.findOne({
          _id: { $ne: booking._id },
          vendor: req.user.id,
          status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] },
          $or: [
            { eventDateKey: dateKey },
            { eventDate: { $gte: startOfDay, $lte: endOfDay } }
          ]
        });

        if (existingBooking) {
          return res.status(409).json({
            success: false,
            message: `Date (${dateKey}) is already booked!`,
          });
        }
        booking.eventDate = parsedDate;
        booking.eventDateKey = dateKey;
      }
    }

    if (customerName) booking.customerName = customerName;
    if (customerPhone) booking.customerPhone = customerPhone;
    if (customerEmail !== undefined) booking.customerEmail = customerEmail;
    if (address !== undefined) booking.address = address;
    if (message !== undefined || notes !== undefined) booking.message = message !== undefined ? message : notes;
    if (bookingAmount !== undefined && bookingAmount !== "") booking.totalAmount = Number(bookingAmount);
    if (paymentType) booking.paymentType = paymentType;
    if (paymentStatus) booking.paymentStatus = paymentStatus;

    await booking.save();

    const updatedBooking = await Booking.findById(booking._id).populate("service", "title category price");

    res.json({
      success: true,
      message: "Offline booking updated successfully",
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("Update Offline Booking Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const deleteOfflineBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Offline booking not found" });
    }

    // Security Check: Must belong to requesting vendor
    if (booking.vendor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only delete your own offline bookings.",
      });
    }

    if (booking.bookingType !== "Offline") {
      return res.status(400).json({
        success: false,
        message: "Only offline bookings can be deleted.",
      });
    }

    await Booking.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "Offline booking deleted successfully",
    });
  } catch (error) {
    console.error("Delete Offline Booking Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const getVendorOfflineBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      vendor: req.user.id,
      bookingType: "Offline",
    })
      .populate("service", "title image price category city")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error("Get Vendor Offline Bookings Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};