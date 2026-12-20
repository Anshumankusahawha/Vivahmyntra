import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import {
  calculatePaymentBreakdown,
  getPaymentConfig,
  PAYMENT_STATUSES,
} from "../config/paymentConfig.js";
import {
  sendClientPaymentSubmittedNotification,
  sendAdminWhatsAppAlert,
} from "../utils/whatsappService.js";
import {
  reconcileBookingAmountsWithCoupon,
  lockCouponForPaymentVerification,
  COUPON_STATUS_LABELS,
} from "../services/couponService.js";
import { detectTamperedPricingFields } from "./couponController.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const PAYMENT_PROOFS_DIR = path.resolve(__dirname, "..", "uploads", "payment-proofs");

const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png"]);

const ensureProofsDirectory = () => {
  if (!fs.existsSync(PAYMENT_PROOFS_DIR)) {
    fs.mkdirSync(PAYMENT_PROOFS_DIR, { recursive: true });
  }
};

export const validateUtrNumber = (rawUtr) => {
  const normalized = String(rawUtr || "").trim().toUpperCase();
  if (!normalized) {
    return { valid: false, message: "UTR / UPI Transaction Reference Number is required." };
  }
  if (!/^[A-Z0-9]{12,26}$/.test(normalized)) {
    return {
      valid: false,
      message:
        "Invalid UTR format. Enter a valid 12 to 26 character alphanumeric UPI UTR / Reference Number without spaces or special characters.",
    };
  }
  if (/^(.)\1+$/.test(normalized)) {
    return {
      valid: false,
      message: "Invalid UTR number. Repeated identical characters are not allowed.",
    };
  }
  if (!/\d/.test(normalized)) {
    return {
      valid: false,
      message: "Invalid UTR number. A valid UPI transaction reference must contain digits.",
    };
  }
  return { valid: true, utr: normalized };
};

export const validateScreenshotFile = (file) => {
  if (!file) {
    return { valid: false, message: "Payment screenshot is required (JPG, JPEG, or PNG, max 5 MB)." };
  }

  if (file.size <= 0) {
    return { valid: false, message: "Uploaded screenshot file is empty." };
  }

  if (file.size > MAX_SCREENSHOT_SIZE) {
    return { valid: false, message: "Screenshot file size must not exceed 5 MB." };
  }

  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = String(file.mimetype || "").toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      message: "Invalid file format. Only JPG, JPEG, and PNG screenshots are allowed.",
    };
  }

  const buf = file.buffer;
  if (!buf || buf.length < 8) {
    return { valid: false, message: "Invalid or corrupted image file." };
  }

  const isPng =
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a;

  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

  if (!isPng && !isJpeg) {
    return {
      valid: false,
      message: "File content does not match a valid PNG or JPG image.",
    };
  }

  return {
    valid: true,
    ext: isPng ? "png" : "jpg",
    mimeType: isPng ? "image/png" : "image/jpeg",
  };
};

export const sanitizePaymentRecord = (paymentDoc, { includeScreenshotUrl = false } = {}) => {
  if (!paymentDoc) return null;
  const obj = typeof paymentDoc.toObject === "function" ? paymentDoc.toObject() : { ...paymentDoc };
  const hasScreenshot = Boolean(obj.screenshotFilename);
  delete obj.screenshotFilename;
  return {
    ...obj,
    hasScreenshot,
    screenshotUrl: includeScreenshotUrl && hasScreenshot ? `/api/payments/${obj._id}/screenshot` : null,
  };
};

// ================= 1. Get Non-Secret Payment Configuration =================
export const getPublicPaymentConfig = async (req, res) => {
  try {
    res.json({
      success: true,
      config: getPaymentConfig(),
    });
  } catch (error) {
    console.error("Get Payment Config Error:", error);
    res.status(500).json({ success: false, message: "Failed to load payment configuration" });
  }
};

// ================= 2. Submit Manual UPI Payment Proof =================
export const submitManualPaymentProof = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookingId, utrNumber } = req.body;

    // Reject client attempts to tamper with discount or advance payment amounts
    const tamperedFields = detectTamperedPricingFields(req.body);
    if (tamperedFields.length > 0) {
      return res.status(400).json({
        success: false,
        code: "TAMPERED_FIELDS_REJECTED",
        message:
          "Invalid request: discount and advance payment amounts are calculated strictly on the server and cannot be modified by the client.",
      });
    }

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Valid Booking ID is required." });
    }

    const booking = await Booking.findById(bookingId)
      .populate("service", "title price category")
      .populate("vendor", "name businessName email phone");

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    // Ownership verification: prevent client from submitting proof for another client's booking
    const bookingCustomerId = booking.customer?._id?.toString() || booking.customer?.toString();
    if (!bookingCustomerId || bookingCustomerId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You cannot submit payment proof for another client's booking.",
      });
    }

    if (booking.bookingType === "Offline") {
      return res.status(400).json({
        success: false,
        message: "Offline bookings do not use online UPI advance verification.",
      });
    }

    if (booking.status !== "Accepted" && booking.status !== "Confirmed") {
      return res.status(400).json({
        success: false,
        message: "Advance payment can only be submitted after the vendor accepts your booking.",
      });
    }

    if (
      booking.advancePaid ||
      booking.paymentStatus === PAYMENT_STATUSES.PAID ||
      booking.paymentStatus === "Advance Paid"
    ) {
      return res.status(400).json({
        success: false,
        message: "Advance payment has already been verified and marked as Paid.",
      });
    }

    if (booking.paymentStatus === PAYMENT_STATUSES.VERIFICATION_PENDING) {
      return res.status(400).json({
        success: false,
        message:
          "Your payment proof is already submitted and awaiting admin verification.",
      });
    }

    if (
      booking.paymentStatus === PAYMENT_STATUSES.REFUND_PENDING ||
      booking.paymentStatus === PAYMENT_STATUSES.REFUNDED
    ) {
      return res.status(400).json({
        success: false,
        message: `Cannot submit payment proof while payment status is ${booking.paymentStatus}.`,
      });
    }

    // Validate UTR
    const utrValidation = validateUtrNumber(utrNumber);
    if (!utrValidation.valid) {
      return res.status(400).json({ success: false, message: utrValidation.message });
    }
    const normalizedUtr = utrValidation.utr;

    // Validate Screenshot file
    const fileValidation = validateScreenshotFile(req.file);
    if (!fileValidation.valid) {
      return res.status(400).json({ success: false, message: fileValidation.message });
    }

    // Check duplicate UTR across all payments
    const existingWithUtr = await Payment.findOne({ utrNumber: normalizedUtr }).sort({ createdAt: -1 });
    if (existingWithUtr) {
      const sameBooking = existingWithUtr.booking?.toString() === booking._id.toString();
      const canReuseForScreenshotResubmission =
        sameBooking &&
        existingWithUtr.status === PAYMENT_STATUSES.AWAITING_PAYMENT &&
        existingWithUtr.screenshotResubmissionRequested === true;

      if (!canReuseForScreenshotResubmission) {
        return res.status(409).json({
          success: false,
          message:
            "Duplicate UTR: This UTR / UPI Transaction Reference Number has already been submitted.",
        });
      }
    }

    // Server-side calculation of total, original advance, coupon discount, final advance, and remaining balance
    // (Never trust frontend amounts or discount claims)
    const reconciled = await reconcileBookingAmountsWithCoupon(booking);
    if (reconciled.reservationExpired) {
      return res.status(409).json({
        success: false,
        code: "COUPON_RESERVATION_EXPIRED",
        message:
          "Your coupon reservation expired before payment proof was submitted. The advance payable has been restored to the original amount. Please review and re-apply the coupon if still eligible.",
        amounts: {
          totalAmount: reconciled.totalAmount,
          originalAdvanceAmount: reconciled.originalAdvanceAmount,
          discountAmount: 0,
          finalAdvanceAmount: reconciled.finalAdvanceAmount,
          remainingAmount: reconciled.remainingAmount,
        },
      });
    }

    const totalAmount = reconciled.totalAmount;
    const originalAdvanceAmount = reconciled.originalAdvanceAmount;
    const couponDiscount = reconciled.discountAmount;
    const advanceAmount = reconciled.finalAdvanceAmount;
    const remainingAmount = reconciled.remainingAmount;
    const activeRedemption = reconciled.activeRedemption;
    const appliedCouponCode = activeRedemption?.couponCode || "";
    const nextCouponStatus = activeRedemption
      ? COUPON_STATUS_LABELS.VERIFICATION_PENDING
      : booking.couponStatus || COUPON_STATUS_LABELS.NONE;

    const config = getPaymentConfig();

    // Save proof safely in protected uploads directory with randomized filename
    ensureProofsDirectory();
    const safeFilename = `${crypto.randomUUID()}.${fileValidation.ext}`;
    const destinationPath = path.join(PAYMENT_PROOFS_DIR, safeFilename);
    await fs.promises.writeFile(destinationPath, req.file.buffer);

    const now = new Date();
    const isResubmission =
      booking.paymentStatus === PAYMENT_STATUSES.REJECTED ||
      Boolean(existingWithUtr?.screenshotResubmissionRequested);

    const customerUser = await User.findById(userId).select("name");

    let payment;
    try {
      payment = await Payment.create({
        booking: booking._id,
        customer: userId,
        user: userId,
        vendor: booking.vendor?._id || booking.vendor,
        service: booking.service?._id,
        totalAmount,
        originalAdvanceAmount,
        advanceAmount,
        remainingAmount,
        amount: advanceAmount,
        couponCode: appliedCouponCode,
        couponDiscount,
        couponStatus: nextCouponStatus,
        couponRedemption: activeRedemption?._id || null,
        currency: "INR",
        paymentGateway: "Manual UPI",
        paymentMethod: config.paymentMethod,
        upiId: config.upiId,
        upiDisplayName: config.upiDisplayName,
        utrNumber: normalizedUtr,
        transactionId: normalizedUtr,
        screenshotFilename: safeFilename,
        screenshotMimeType: fileValidation.mimeType,
        screenshotOriginalName: path.basename(req.file.originalname || "screenshot"),
        screenshotSize: req.file.size,
        submittedAt: now,
        paymentDate: now,
        status: PAYMENT_STATUSES.VERIFICATION_PENDING,
        screenshotResubmissionRequested: false,
        auditLogs: [
          {
            action: isResubmission ? "PAYMENT_RESUBMITTED" : "PAYMENT_PROOF_SUBMITTED",
            performedBy: userId,
            performedByRole: "user",
            performedByName: customerUser?.name || booking.customerName || "Client",
            previousStatus: booking.paymentStatus || PAYMENT_STATUSES.AWAITING_PAYMENT,
            newStatus: PAYMENT_STATUSES.VERIFICATION_PENDING,
            note: appliedCouponCode
              ? `Submitted manual UPI proof with UTR ${normalizedUtr} for ₹${advanceAmount} (Original ₹${originalAdvanceAmount} - ${appliedCouponCode} ₹${couponDiscount})`
              : `Submitted manual UPI proof with UTR ${normalizedUtr} for ₹${advanceAmount}`,
            ipAddress: req.ip || "",
            timestamp: now,
          },
        ],
      });
    } catch (createErr) {
      // Remove orphaned file if DB save fails (e.g., concurrent duplicate UTR race condition)
      await fs.promises.unlink(destinationPath).catch(() => {});
      if (createErr?.code === 11000) {
        return res.status(409).json({
          success: false,
          message:
            "Duplicate UTR: This UTR / UPI Transaction Reference Number has already been submitted.",
        });
      }
      throw createErr;
    }

    // Lock coupon reservation while admin reviews proof (never permanently consumed yet!)
    if (activeRedemption) {
      await lockCouponForPaymentVerification({
        redemptionId: activeRedemption._id,
        paymentId: payment._id,
        userId,
        ipAddress: req.ip || "",
      });
    }

    // Update booking payment status to Verification Pending (NEVER Paid automatically)
    booking.paymentStatus = PAYMENT_STATUSES.VERIFICATION_PENDING;
    booking.advancePaid = false;
    booking.totalAmount = totalAmount;
    booking.originalAdvanceAmount = originalAdvanceAmount;
    booking.advanceAmount = advanceAmount;
    booking.remainingAmount = remainingAmount;
    booking.couponCode = appliedCouponCode;
    booking.couponDiscount = couponDiscount;
    booking.couponStatus = nextCouponStatus;
    booking.couponRedemption = activeRedemption?._id || null;
    booking.couponExpiresAt = null;
    booking.paymentRejectionReason = "";
    await booking.save();

    // Notify admins for manual verification
    try {
      const admins = await User.find({ role: "admin" }).select("_id");
      if (admins.length > 0) {
        await Notification.insertMany(
          admins.map((adm) => ({
            recipient: adm._id,
            sender: userId,
            title: "New UPI Payment Proof Submitted",
            message: `${booking.customerName} submitted UTR ${normalizedUtr} (₹${advanceAmount.toLocaleString("en-IN")}) for "${booking.service?.title || "Service"}". Verification required.`,
            link: "/admin/payments",
          }))
        );
      }
    } catch (notifErr) {
      console.error("Admin payment notification error:", notifErr.message);
    }

    // Non-blocking WhatsApp acknowledgment to customer (never sends UTR or screenshot URLs)
    try {
      await sendClientPaymentSubmittedNotification(booking, payment, booking.service);
    } catch (waErr) {
      console.error("Customer payment submission WhatsApp error:", waErr.message);
    }

    // Optional non-blocking Admin WhatsApp alert (only if WHATSAPP_ADMIN_PHONE is configured)
    try {
      await sendAdminWhatsAppAlert({
        templateKey: "admin_payment_pending",
        templateParams: [
          String(booking._id),
          booking.service?.title || "Wedding Service",
          `₹${Number(advanceAmount || 0).toLocaleString("en-IN")}`,
        ],
        text: `💳 *Payment Proof Pending Review – VivahMyntra*\nBooking #${booking._id}\nService: ${booking.service?.title || "Service"}\nAdvance: ₹${Number(advanceAmount || 0).toLocaleString("en-IN")}\nPlease review in Admin Dashboard.`,
      });
    } catch (admWaErr) {
      console.error("Admin payment WhatsApp alert error:", admWaErr.message);
    }

    res.status(201).json({
      success: true,
      message:
        "Your payment proof has been submitted successfully. Our team will verify your transaction and update your payment status.",
      payment: sanitizePaymentRecord(payment, { includeScreenshotUrl: true }),
      booking,
      paymentConfig: config,
    });
  } catch (error) {
    console.error("Submit Manual Payment Proof Error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit payment proof.",
    });
  }
};

// ================= 3. Get Protected Payment Screenshot =================
export const getPaymentScreenshot = async (req, res) => {
  try {
    const { paymentId } = req.params;
    if (!paymentId || !mongoose.Types.ObjectId.isValid(paymentId)) {
      return res.status(400).json({ success: false, message: "Invalid payment ID." });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment || !payment.screenshotFilename) {
      return res.status(404).json({ success: false, message: "Payment screenshot not found." });
    }

    // Strictly restrict screenshot access to relevant client and authorized admins
    const ownerClientId = payment.customer?._id?.toString() || payment.customer?.toString();
    const isOwnerClient = ownerClientId === req.user.id;
    const isAdmin = req.user.role === "admin";
    if (!isOwnerClient && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only the booking client or an authorized admin can view this screenshot.",
      });
    }

    const safeName = path.basename(payment.screenshotFilename);
    const filePath = path.resolve(PAYMENT_PROOFS_DIR, safeName);
    if (!filePath.startsWith(PAYMENT_PROOFS_DIR + path.sep)) {
      return res.status(403).json({ success: false, message: "Invalid file path." });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "Screenshot file no longer exists on server." });
    }

    res.setHeader("Content-Type", payment.screenshotMimeType || "image/png");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    res.sendFile(filePath);
  } catch (error) {
    console.error("Get Payment Screenshot Error:", error);
    res.status(500).json({ success: false, message: "Failed to load screenshot." });
  }
};

// ================= 4. Get Payment Details for a Booking =================
export const getBookingPayment = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID." });
    }

    const booking = await Booking.findById(bookingId)
      .populate("service", "title price image category city")
      .populate("vendor", "name email phone businessName")
      .populate("customer", "name email phone");

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const isCustomer = booking.customer?._id?.toString() === userId;
    const isVendor = booking.vendor?._id?.toString() === userId;
    const isAdmin = req.user.role === "admin";

    if (!isCustomer && !isVendor && !isAdmin) {
      return res.status(403).json({ success: false, message: "Unauthorized access to payment details" });
    }

    // Ensure backend-calculated breakdown (including active coupon reservation & expiry) is always up to date
    let couponReservationExpired = false;
    if (!booking.advancePaid && booking.bookingType !== "Offline") {
      const reconciled = await reconcileBookingAmountsWithCoupon(booking);
      couponReservationExpired = reconciled.reservationExpired;
    }

    const paymentHistory = await Payment.find({ booking: bookingId })
      .populate("verifiedBy", "name email")
      .sort({ createdAt: -1 });

    const canViewScreenshot = isCustomer || isAdmin;
    const sanitizedHistory = paymentHistory.map((p) =>
      sanitizePaymentRecord(p, { includeScreenshotUrl: canViewScreenshot })
    );

    const config = getPaymentConfig();

    res.json({
      success: true,
      booking,
      payment: sanitizedHistory[0] || null,
      paymentHistory: sanitizedHistory,
      paymentConfig: config,
      businessUpiId: config.upiId,
      couponReservationExpired,
    });
  } catch (error) {
    console.error("Get Booking Payment Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 5. Get User Payment History =================
export const getMyPayments = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === "admin";

    const payments = await Payment.find({
      $or: [{ customer: userId }, { user: userId }, { vendor: userId }],
    })
      .populate({
        path: "booking",
        populate: { path: "service", select: "title image" },
      })
      .populate("vendor", "name email businessName")
      .populate("customer", "name email")
      .sort({ createdAt: -1 });

    const sanitized = payments.map((p) => {
      const isOwnerCustomer = p.customer?._id?.toString() === userId || p.customer?.toString() === userId;
      return sanitizePaymentRecord(p, {
        includeScreenshotUrl: isAdmin || isOwnerCustomer,
      });
    });

    res.json({
      success: true,
      payments: sanitized,
    });
  } catch (error) {
    console.error("Get Payments Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
