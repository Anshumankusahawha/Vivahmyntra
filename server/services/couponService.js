import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import CouponRedemption from "../models/CouponRedemption.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { calculatePaymentBreakdown, PAYMENT_STATUSES } from "../config/paymentConfig.js";

export const DEFAULT_COUPON_CODE = "VIVAH2027";
export const DEFAULT_RESERVATION_TTL_MINUTES = 30;

export const COUPON_STATUS_LABELS = {
  NONE: "None",
  RESERVED: "Reserved",
  VERIFICATION_PENDING: "Verification Pending",
  REDEEMED: "Redeemed",
  RELEASED: "Released",
  EXPIRED: "Expired",
};

export const normalizeCouponCode = (rawCode) => {
  return String(rawCode || "").trim().toUpperCase();
};

export const makeCouponError = (statusCode, code, message, meta = {}) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  err.meta = meta;
  return err;
};

/**
 * Pure server-side payment calculation when a coupon is applied.
 * Discount applies ONLY to the advance payment.
 * Total service price, vendor service price, and remaining balance are NEVER discounted.
 */
export const calculateCouponAmounts = ({
  totalAmount,
  originalAdvanceAmount,
  discountAmount = 0,
}) => {
  const safeTotal = Math.max(0, Number(totalAmount) || 0);
  const safeOrigAdvance = Math.max(0, Number(originalAdvanceAmount) || 0);
  const requestedDiscount = Math.max(0, Number(discountAmount) || 0);
  // Never allow final advance to become negative
  const appliedDiscount = Math.min(requestedDiscount, safeOrigAdvance);
  const finalAdvanceAmount = Math.max(0, safeOrigAdvance - appliedDiscount);
  // Remaining balance is always based on the ORIGINAL advance (not discounted)
  const remainingAmount = Math.max(0, safeTotal - safeOrigAdvance);

  return {
    totalAmount: safeTotal,
    originalAdvanceAmount: safeOrigAdvance,
    discountAmount: appliedDiscount,
    finalAdvanceAmount,
    remainingAmount,
  };
};

/**
 * Computes the undiscounted base breakdown for a booking using server-side rules.
 */
export const getBaseBookingBreakdown = (booking) => {
  const rawTotal = Number(booking?.totalAmount || booking?.service?.price || 0);
  const breakdown = calculatePaymentBreakdown(rawTotal);
  return {
    totalAmount: breakdown.totalAmount,
    originalAdvanceAmount: breakdown.advanceAmount,
    remainingAmount: breakdown.remainingAmount,
  };
};

/**
 * Returns true if the coupon satisfies minAdvanceAmount threshold.
 * For VIVAH2027: minAdvanceAmount = 200, minAdvanceExclusive = true => advance > 200.
 */
export const meetsMinAdvanceRequirement = (coupon, originalAdvanceAmount) => {
  const adv = Number(originalAdvanceAmount) || 0;
  const minAdv = Number(coupon?.minAdvanceAmount ?? 0);
  if (coupon?.minAdvanceExclusive !== false) {
    return adv > minAdv;
  }
  return adv >= minAdv;
};

/**
 * Checks whether the customer has any prior completed/paid online service booking.
 * Used to enforce first-time customer eligibility on the backend.
 */
export const hasPriorPaidServiceBooking = async (customerId, excludeBookingId = null) => {
  if (!customerId) return false;

  const bookingQuery = {
    customer: customerId,
    bookingType: { $ne: "Offline" },
    $or: [
      { advancePaid: true },
      { paymentStatus: { $in: ["Paid", "Advance Paid"] } },
      { status: { $in: ["Advance Paid", "Completed"] } },
    ],
  };
  if (excludeBookingId) {
    bookingQuery._id = { $ne: excludeBookingId };
  }

  const existingBooking = await Booking.findOne(bookingQuery).select("_id status paymentStatus");
  if (existingBooking) return true;

  const paymentQuery = {
    $or: [{ customer: customerId }, { user: customerId }],
    status: { $in: ["Paid", "Advance Paid"] },
  };
  if (excludeBookingId) {
    paymentQuery.booking = { $ne: excludeBookingId };
  }

  const existingPayment = await Payment.findOne(paymentQuery).select("_id status");
  return Boolean(existingPayment);
};

/**
 * Releases expired RESERVED coupon holds (never expires VERIFICATION_PENDING or REDEEMED).
 * Also restores affected bookings back to their original undiscounted advance amounts.
 */
export const releaseExpiredCouponReservations = async ({
  customerId = null,
  bookingId = null,
  couponCode = null,
} = {}) => {
  const now = new Date();
  const filter = {
    status: "RESERVED",
    expiresAt: { $lte: now },
  };
  if (customerId) filter.customer = customerId;
  if (bookingId) filter.booking = bookingId;
  if (couponCode) filter.couponCode = normalizeCouponCode(couponCode);

  const candidates = await CouponRedemption.find(filter);
  const expiredIds = [];

  for (const cand of candidates) {
    const expired = await CouponRedemption.findOneAndUpdate(
      {
        _id: cand._id,
        status: "RESERVED",
        expiresAt: { $lte: now },
      },
      {
        $set: {
          status: "EXPIRED",
          releasedAt: now,
          expiresAt: null,
          releaseReason: "Reservation expired before payment proof submission.",
        },
        $push: {
          auditLogs: {
            action: "RESERVATION_EXPIRED",
            performedBy: null,
            performedByRole: "system",
            note: "Coupon reservation TTL elapsed without payment proof submission.",
            timestamp: now,
          },
        },
      },
      { returnDocument: "after" }
    );

    if (!expired) continue;
    expiredIds.push(expired._id);

    // Restore booking only if it still references this expired reservation and isn't paid/pending review
    const booking = await Booking.findById(expired.booking);
    if (
      booking &&
      !booking.advancePaid &&
      booking.paymentStatus !== PAYMENT_STATUSES.VERIFICATION_PENDING &&
      booking.paymentStatus !== PAYMENT_STATUSES.PAID &&
      booking.paymentStatus !== "Advance Paid" &&
      String(booking.couponRedemption || "") === String(expired._id)
    ) {
      const base = getBaseBookingBreakdown(booking);
      booking.originalAdvanceAmount = base.originalAdvanceAmount;
      booking.advanceAmount = base.originalAdvanceAmount;
      booking.remainingAmount = base.remainingAmount;
      booking.couponCode = "";
      booking.couponDiscount = 0;
      booking.couponStatus = COUPON_STATUS_LABELS.EXPIRED;
      booking.couponRedemption = null;
      booking.couponExpiresAt = null;
      await booking.save();
    }
  }

  return expiredIds;
};

/**
 * Checks if a coupon is active and within its validity date window.
 */
const validateCouponActiveWindow = (coupon, now = new Date()) => {
  if (!coupon) {
    throw makeCouponError(404, "INVALID_COUPON", "Invalid coupon code. Please check and try again.");
  }
  if (!coupon.isActive) {
    throw makeCouponError(400, "COUPON_INACTIVE", "This coupon is currently inactive or expired.");
  }
  if (coupon.validFrom && new Date(coupon.validFrom) > now) {
    throw makeCouponError(400, "COUPON_NOT_STARTED", "This coupon is not active yet.");
  }
  if (coupon.validUntil && new Date(coupon.validUntil) < now) {
    throw makeCouponError(400, "COUPON_EXPIRED", "This coupon has expired.");
  }
};

/**
 * Evaluates full coupon eligibility strictly on the backend.
 * Throws structured coupon error on failure; returns eligibility payload on success.
 */
export const evaluateCouponEligibility = async ({
  couponCode,
  userId,
  bookingId = null,
  requirePayableState = false,
}) => {
  if (!userId) {
    throw makeCouponError(401, "AUTH_REQUIRED", "Please log in to check or apply a coupon code.");
  }

  const normalizedCode = normalizeCouponCode(couponCode);
  if (!normalizedCode) {
    throw makeCouponError(400, "COUPON_REQUIRED", "Please enter a coupon code.");
  }

  // Opportunistically expire any stale RESERVED holds for this user/coupon
  await releaseExpiredCouponReservations({
    customerId: userId,
    couponCode: normalizedCode,
  });

  const coupon = await Coupon.findOne({ code: normalizedCode });
  validateCouponActiveWindow(coupon);

  let booking = null;
  let baseBreakdown = null;
  let existingForThisBooking = null;

  if (bookingId) {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw makeCouponError(400, "INVALID_BOOKING_ID", "Valid Booking ID is required.");
    }
    booking = await Booking.findById(bookingId).populate("service", "title price category");
    if (!booking) {
      throw makeCouponError(404, "BOOKING_NOT_FOUND", "Booking not found.");
    }

    const bookingCustomerId = booking.customer?._id?.toString() || booking.customer?.toString();
    if (!bookingCustomerId || bookingCustomerId !== String(userId)) {
      throw makeCouponError(
        403,
        "BOOKING_OWNERSHIP_REQUIRED",
        "Unauthorized: You can only apply a coupon to your own booking."
      );
    }

    if (booking.bookingType === "Offline") {
      throw makeCouponError(
        400,
        "OFFLINE_BOOKING_NOT_ELIGIBLE",
        "Coupons are not applicable to offline bookings."
      );
    }

    if (
      booking.advancePaid ||
      booking.paymentStatus === PAYMENT_STATUSES.PAID ||
      booking.paymentStatus === "Advance Paid"
    ) {
      throw makeCouponError(
        400,
        "PAYMENT_ALREADY_PAID",
        "Advance payment has already been verified. Coupons cannot be applied."
      );
    }

    if (requirePayableState) {
      if (booking.status !== "Accepted" && booking.status !== "Confirmed") {
        throw makeCouponError(
          400,
          "BOOKING_NOT_ACCEPTED",
          "Coupons can only be applied after the vendor accepts your booking."
        );
      }
      if (booking.paymentStatus === PAYMENT_STATUSES.VERIFICATION_PENDING) {
        throw makeCouponError(
          409,
          "PAYMENT_VERIFICATION_PENDING",
          "Cannot modify coupon while payment proof is awaiting admin verification."
        );
      }
      if (
        booking.paymentStatus === PAYMENT_STATUSES.REFUND_PENDING ||
        booking.paymentStatus === PAYMENT_STATUSES.REFUNDED
      ) {
        throw makeCouponError(
          400,
          "PAYMENT_STATE_BLOCKED",
          `Cannot apply coupon while payment status is ${booking.paymentStatus}.`
        );
      }
    }

    baseBreakdown = getBaseBookingBreakdown(booking);
    if (!meetsMinAdvanceRequirement(coupon, baseBreakdown.originalAdvanceAmount)) {
      const comparator = coupon.minAdvanceExclusive !== false ? "more than" : "at least";
      throw makeCouponError(
        400,
        "MIN_ADVANCE_NOT_MET",
        `Coupon ${coupon.code} requires an advance payment of ${comparator} ₹${coupon.minAdvanceAmount}. Your current advance is ₹${baseBreakdown.originalAdvanceAmount}.`,
        {
          minAdvanceAmount: coupon.minAdvanceAmount,
          originalAdvanceAmount: baseBreakdown.originalAdvanceAmount,
        }
      );
    }

    existingForThisBooking = await CouponRedemption.findOne({
      booking: booking._id,
      couponCode: normalizedCode,
      status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] },
    });
  }

  // Check lifetime / active reservations for this customer & coupon
  const activeRedemption = await CouponRedemption.findOne({
    couponCode: normalizedCode,
    customer: userId,
    status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] },
  });

  if (activeRedemption) {
    if (activeRedemption.status === "REDEEMED") {
      throw makeCouponError(
        409,
        "COUPON_ALREADY_USED",
        `You have already redeemed ${coupon.code}. This coupon can only be used once per account.`
      );
    }
    const sameBooking =
      bookingId && String(activeRedemption.booking) === String(bookingId);
    if (!sameBooking) {
      throw makeCouponError(
        409,
        "COUPON_RESERVED_ELSEWHERE",
        `Coupon ${coupon.code} is currently reserved for another pending booking. Complete or remove it there first.`,
        { reservedBookingId: activeRedemption.booking, expiresAt: activeRedemption.expiresAt }
      );
    }
  }

  // First-time customer validation against existing booking/payment records
  if (coupon.firstTimeOnly) {
    const hasPriorPaid = await hasPriorPaidServiceBooking(userId, bookingId);
    if (hasPriorPaid) {
      throw makeCouponError(
        403,
        "NOT_FIRST_TIME_CUSTOMER",
        `Coupon ${coupon.code} is valid for first-time customers only.`
      );
    }
  }

  const amounts = baseBreakdown
    ? calculateCouponAmounts({
        totalAmount: baseBreakdown.totalAmount,
        originalAdvanceAmount: baseBreakdown.originalAdvanceAmount,
        discountAmount: coupon.discountAmount,
      })
    : null;

  return {
    eligible: true,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountAmount: coupon.discountAmount,
      minAdvanceAmount: coupon.minAdvanceAmount,
      minAdvanceExclusive: coupon.minAdvanceExclusive,
      firstTimeOnly: coupon.firstTimeOnly,
      reservationTtlMinutes: coupon.reservationTtlMinutes || DEFAULT_RESERVATION_TTL_MINUTES,
      appliesTo: coupon.appliesTo,
    },
    booking,
    existingForThisBooking,
    amounts,
  };
};

/**
 * Reserves (applies) a coupon on a booking WITHOUT permanently redeeming it.
 * Uses DB unique partial index + atomic conditional booking update to prevent races.
 */
export const applyCouponToBooking = async ({
  couponCode,
  userId,
  bookingId,
  ipAddress = "",
}) => {
  const evalResult = await evaluateCouponEligibility({
    couponCode,
    userId,
    bookingId,
    requirePayableState: true,
  });

  const { coupon, booking, amounts, existingForThisBooking } = evalResult;
  const now = new Date();
  const ttlMinutes = coupon.reservationTtlMinutes || DEFAULT_RESERVATION_TTL_MINUTES;
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);

  // If already applied/reserved on this exact booking, refresh idempotently
  if (existingForThisBooking) {
    if (existingForThisBooking.status === "VERIFICATION_PENDING") {
      throw makeCouponError(
        409,
        "COUPON_LOCKED_FOR_VERIFICATION",
        "Coupon is locked while your payment proof is awaiting admin verification."
      );
    }
    if (existingForThisBooking.status === "REDEEMED") {
      throw makeCouponError(
        409,
        "COUPON_ALREADY_USED",
        `Coupon ${coupon.code} has already been redeemed.`
      );
    }

    existingForThisBooking.originalAdvanceAmount = amounts.originalAdvanceAmount;
    existingForThisBooking.discountAmount = amounts.discountAmount;
    existingForThisBooking.finalAdvanceAmount = amounts.finalAdvanceAmount;
    existingForThisBooking.totalBookingAmount = amounts.totalAmount;
    existingForThisBooking.expiresAt = expiresAt;
    existingForThisBooking.auditLogs.push({
      action: "RESERVATION_REFRESHED",
      performedBy: userId,
      performedByRole: "user",
      note: `Refreshed reservation for ₹${amounts.discountAmount} off advance (₹${amounts.originalAdvanceAmount} -> ₹${amounts.finalAdvanceAmount}).`,
      ipAddress,
      timestamp: now,
    });
    await existingForThisBooking.save();

    booking.originalAdvanceAmount = amounts.originalAdvanceAmount;
    booking.advanceAmount = amounts.finalAdvanceAmount;
    booking.remainingAmount = amounts.remainingAmount;
    booking.couponCode = coupon.code;
    booking.couponDiscount = amounts.discountAmount;
    booking.couponStatus = COUPON_STATUS_LABELS.RESERVED;
    booking.couponRedemption = existingForThisBooking._id;
    booking.couponExpiresAt = expiresAt;
    await booking.save();

    return {
      redemption: existingForThisBooking,
      booking,
      coupon,
      amounts,
      idempotent: true,
    };
  }

  // Create atomic reservation protected by unique partial index (couponCode + customer)
  const couponDoc = await Coupon.findOne({ code: coupon.code });
  let redemption;
  try {
    redemption = await CouponRedemption.create({
      coupon: couponDoc._id,
      couponCode: coupon.code,
      customer: userId,
      booking: booking._id,
      status: "RESERVED",
      totalBookingAmount: amounts.totalAmount,
      originalAdvanceAmount: amounts.originalAdvanceAmount,
      discountAmount: amounts.discountAmount,
      finalAdvanceAmount: amounts.finalAdvanceAmount,
      reservedAt: now,
      expiresAt,
      auditLogs: [
        {
          action: "COUPON_RESERVED",
          performedBy: userId,
          performedByRole: "user",
          note: `Reserved ${coupon.code} on booking ${booking._id}: advance ₹${amounts.originalAdvanceAmount} -> ₹${amounts.finalAdvanceAmount} (discount ₹${amounts.discountAmount}).`,
          ipAddress,
          timestamp: now,
        },
      ],
    });
  } catch (err) {
    if (err?.code === 11000) {
      const existingActive = await CouponRedemption.findOne({
        couponCode: coupon.code,
        customer: userId,
        status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] },
      });
      if (existingActive?.status === "REDEEMED") {
        throw makeCouponError(
          409,
          "COUPON_ALREADY_USED",
          `You have already redeemed ${coupon.code}. This coupon can only be used once per account.`
        );
      }
      if (existingActive && String(existingActive.booking) !== String(booking._id)) {
        throw makeCouponError(
          409,
          "COUPON_RESERVED_ELSEWHERE",
          `Coupon ${coupon.code} is currently reserved for another pending booking. Complete or remove it there first.`
        );
      }
      throw makeCouponError(
        409,
        "COUPON_CONFLICT",
        `Coupon ${coupon.code} is already active for your account. Please refresh and try again.`
      );
    }
    throw err;
  }

  // Atomically apply reservation metadata onto the booking; roll back reservation if booking state changed concurrently
  const updatedBooking = await Booking.findOneAndUpdate(
    {
      _id: booking._id,
      customer: userId,
      advancePaid: { $ne: true },
      status: { $in: ["Accepted", "Confirmed"] },
      paymentStatus: {
        $nin: [
          PAYMENT_STATUSES.VERIFICATION_PENDING,
          PAYMENT_STATUSES.PAID,
          "Advance Paid",
          PAYMENT_STATUSES.REFUND_PENDING,
          PAYMENT_STATUSES.REFUNDED,
        ],
      },
    },
    {
      $set: {
        totalAmount: amounts.totalAmount,
        originalAdvanceAmount: amounts.originalAdvanceAmount,
        advanceAmount: amounts.finalAdvanceAmount,
        remainingAmount: amounts.remainingAmount,
        couponCode: coupon.code,
        couponDiscount: amounts.discountAmount,
        couponStatus: COUPON_STATUS_LABELS.RESERVED,
        couponRedemption: redemption._id,
        couponExpiresAt: expiresAt,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedBooking) {
    // Compensating rollback so no dangling lock stays active
    await CouponRedemption.findOneAndUpdate(
      { _id: redemption._id, status: "RESERVED" },
      {
        $set: {
          status: "RELEASED",
          releasedAt: new Date(),
          expiresAt: null,
          releaseReason: "Booking state changed concurrently during coupon reservation.",
        },
      }
    );
    throw makeCouponError(
      409,
      "BOOKING_STATE_CHANGED",
      "Booking status changed while applying the coupon. Please refresh and try again."
    );
  }

  // Preserve populated service/vendor fields if present on original fetched doc
  if (typeof updatedBooking.populate === "function") {
    await updatedBooking.populate([
      { path: "service", select: "title price image category city" },
      { path: "vendor", select: "name email phone businessName" },
      { path: "customer", select: "name email phone" },
    ]);
  }

  return {
    redemption,
    booking: updatedBooking,
    coupon,
    amounts,
    idempotent: false,
  };
};

/**
 * Releases a customer's RESERVED coupon from a booking and restores undiscounted amounts.
 */
export const removeCouponFromBooking = async ({
  userId,
  bookingId,
  isAdmin = false,
  reason = "Removed by customer before payment.",
  ipAddress = "",
}) => {
  if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
    throw makeCouponError(400, "INVALID_BOOKING_ID", "Valid Booking ID is required.");
  }

  const booking = await Booking.findById(bookingId)
    .populate("service", "title price image category city")
    .populate("vendor", "name email phone businessName")
    .populate("customer", "name email phone");

  if (!booking) {
    throw makeCouponError(404, "BOOKING_NOT_FOUND", "Booking not found.");
  }

  const bookingCustomerId = booking.customer?._id?.toString() || booking.customer?.toString();
  if (!isAdmin && (!bookingCustomerId || bookingCustomerId !== String(userId))) {
    throw makeCouponError(
      403,
      "BOOKING_OWNERSHIP_REQUIRED",
      "Unauthorized: You can only remove a coupon from your own booking."
    );
  }

  if (
    booking.advancePaid ||
    booking.paymentStatus === PAYMENT_STATUSES.PAID ||
    booking.paymentStatus === "Advance Paid"
  ) {
    throw makeCouponError(
      400,
      "PAYMENT_ALREADY_PAID",
      "Cannot remove coupon after advance payment has been verified."
    );
  }

  if (booking.paymentStatus === PAYMENT_STATUSES.VERIFICATION_PENDING) {
    throw makeCouponError(
      409,
      "PAYMENT_VERIFICATION_PENDING",
      "Cannot remove coupon while payment proof is awaiting admin verification."
    );
  }

  const now = new Date();
  let releasedRedemption = null;

  if (booking.couponRedemption) {
    releasedRedemption = await CouponRedemption.findOneAndUpdate(
      { _id: booking.couponRedemption, status: "RESERVED" },
      {
        $set: {
          status: "RELEASED",
          releasedAt: now,
          expiresAt: null,
          releaseReason: reason,
        },
        $push: {
          auditLogs: {
            action: "COUPON_RELEASED",
            performedBy: userId || null,
            performedByRole: isAdmin ? "admin" : "user",
            note: reason,
            ipAddress,
            timestamp: now,
          },
        },
      },
      { returnDocument: "after" }
    );
  } else {
    releasedRedemption = await CouponRedemption.findOneAndUpdate(
      { booking: booking._id, status: "RESERVED" },
      {
        $set: {
          status: "RELEASED",
          releasedAt: now,
          expiresAt: null,
          releaseReason: reason,
        },
        $push: {
          auditLogs: {
            action: "COUPON_RELEASED",
            performedBy: userId || null,
            performedByRole: isAdmin ? "admin" : "user",
            note: reason,
            ipAddress,
            timestamp: now,
          },
        },
      },
      { returnDocument: "after" }
    );
  }

  const base = getBaseBookingBreakdown(booking);
  booking.totalAmount = base.totalAmount;
  booking.originalAdvanceAmount = base.originalAdvanceAmount;
  booking.advanceAmount = base.originalAdvanceAmount;
  booking.remainingAmount = base.remainingAmount;
  booking.couponCode = "";
  booking.couponDiscount = 0;
  booking.couponStatus = COUPON_STATUS_LABELS.NONE;
  booking.couponRedemption = null;
  booking.couponExpiresAt = null;
  await booking.save();

  return {
    booking,
    releasedRedemption,
    amounts: {
      totalAmount: base.totalAmount,
      originalAdvanceAmount: base.originalAdvanceAmount,
      discountAmount: 0,
      finalAdvanceAmount: base.originalAdvanceAmount,
      remainingAmount: base.remainingAmount,
    },
  };
};

/**
 * Reconciles booking amounts strictly on the server, preserving active coupon reservations
 * and releasing expired ones. Safe to call during GET payment details and before proof submit.
 */
export const reconcileBookingAmountsWithCoupon = async (booking) => {
  if (!booking || booking.bookingType === "Offline" || booking.advancePaid) {
    return {
      totalAmount: Number(booking?.totalAmount || 0),
      originalAdvanceAmount: Number(booking?.originalAdvanceAmount || booking?.advanceAmount || 0),
      discountAmount: Number(booking?.couponDiscount || 0),
      finalAdvanceAmount: Number(booking?.advanceAmount || 0),
      remainingAmount: Number(booking?.remainingAmount || 0),
      activeRedemption: null,
      reservationExpired: false,
    };
  }

  const base = getBaseBookingBreakdown(booking);
  const hadCouponRef = Boolean(booking.couponRedemption || booking.couponCode);

  let activeRedemption = null;
  let reservationExpired = false;

  // Only hit CouponRedemption collection when booking references a coupon or DB is connected
  if (hadCouponRef || mongoose.connection?.readyState === 1) {
    const expiredIds = await releaseExpiredCouponReservations({ bookingId: booking._id });
    if (expiredIds.length > 0 && hadCouponRef) {
      reservationExpired = true;
    }

    activeRedemption = await CouponRedemption.findOne({
      booking: booking._id,
      status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] },
    });
  }

  let amounts;
  let couponStatusLabel = booking.couponStatus || COUPON_STATUS_LABELS.NONE;

  if (activeRedemption) {
    amounts = calculateCouponAmounts({
      totalAmount: base.totalAmount,
      originalAdvanceAmount: base.originalAdvanceAmount,
      discountAmount: activeRedemption.discountAmount,
    });

    if (activeRedemption.status === "RESERVED") {
      couponStatusLabel = COUPON_STATUS_LABELS.RESERVED;
    } else if (activeRedemption.status === "VERIFICATION_PENDING") {
      couponStatusLabel = COUPON_STATUS_LABELS.VERIFICATION_PENDING;
    } else if (activeRedemption.status === "REDEEMED") {
      couponStatusLabel = COUPON_STATUS_LABELS.REDEEMED;
    }

    const needsSave =
      booking.totalAmount !== amounts.totalAmount ||
      booking.originalAdvanceAmount !== amounts.originalAdvanceAmount ||
      booking.advanceAmount !== amounts.finalAdvanceAmount ||
      booking.remainingAmount !== amounts.remainingAmount ||
      booking.couponCode !== activeRedemption.couponCode ||
      booking.couponDiscount !== amounts.discountAmount ||
      booking.couponStatus !== couponStatusLabel ||
      String(booking.couponRedemption || "") !== String(activeRedemption._id);

    if (needsSave) {
      booking.totalAmount = amounts.totalAmount;
      booking.originalAdvanceAmount = amounts.originalAdvanceAmount;
      booking.advanceAmount = amounts.finalAdvanceAmount;
      booking.remainingAmount = amounts.remainingAmount;
      booking.couponCode = activeRedemption.couponCode;
      booking.couponDiscount = amounts.discountAmount;
      booking.couponStatus = couponStatusLabel;
      booking.couponRedemption = activeRedemption._id;
      booking.couponExpiresAt = activeRedemption.expiresAt || null;
      await booking.save();
    }
  } else {
    amounts = {
      totalAmount: base.totalAmount,
      originalAdvanceAmount: base.originalAdvanceAmount,
      discountAmount: 0,
      finalAdvanceAmount: base.originalAdvanceAmount,
      remainingAmount: base.remainingAmount,
    };

    const nextStatus = reservationExpired
      ? COUPON_STATUS_LABELS.EXPIRED
      : hadCouponRef && ["Reserved", "Verification Pending"].includes(booking.couponStatus)
      ? COUPON_STATUS_LABELS.RELEASED
      : booking.couponStatus || COUPON_STATUS_LABELS.NONE;

    const needsSave =
      booking.totalAmount !== amounts.totalAmount ||
      booking.advanceAmount !== amounts.finalAdvanceAmount ||
      booking.remainingAmount !== amounts.remainingAmount ||
      (hadCouponRef && (booking.couponDiscount !== 0 || booking.couponCode !== "" || booking.couponRedemption));

    if (needsSave) {
      booking.totalAmount = amounts.totalAmount;
      booking.originalAdvanceAmount = amounts.originalAdvanceAmount;
      booking.advanceAmount = amounts.finalAdvanceAmount;
      booking.remainingAmount = amounts.remainingAmount;
      booking.couponCode = "";
      booking.couponDiscount = 0;
      booking.couponStatus = nextStatus;
      booking.couponRedemption = null;
      booking.couponExpiresAt = null;
      await booking.save();
    }
  }

  return {
    ...amounts,
    activeRedemption,
    reservationExpired,
  };
};

/**
 * Transitions a RESERVED coupon hold to VERIFICATION_PENDING once payment proof is submitted.
 * Clears expiresAt so the reservation cannot expire while admin reviews the proof.
 */
export const lockCouponForPaymentVerification = async ({
  redemptionId,
  paymentId,
  userId,
  ipAddress = "",
}) => {
  if (!redemptionId) return null;
  const now = new Date();
  return CouponRedemption.findOneAndUpdate(
    {
      _id: redemptionId,
      status: { $in: ["RESERVED", "VERIFICATION_PENDING"] },
    },
    {
      $set: {
        status: "VERIFICATION_PENDING",
        payment: paymentId || null,
        submittedAt: now,
        expiresAt: null,
      },
      $push: {
        auditLogs: {
          action: "PAYMENT_PROOF_SUBMITTED",
          performedBy: userId || null,
          performedByRole: "user",
          note: "Coupon locked pending manual UPI payment verification.",
          ipAddress,
          timestamp: now,
        },
      },
    },
    { returnDocument: "after" }
  );
};

/**
 * Permanently redeems the coupon ONLY after admin verifies & approves the manual UPI payment.
 * Idempotent & race-safe: duplicate approvals never double-redeem.
 */
export const finalizeCouponRedemptionOnApproval = async ({
  booking,
  payment,
  adminUserId,
  adminName = "Admin",
  ipAddress = "",
}) => {
  const redemptionId = payment?.couponRedemption || booking?.couponRedemption;
  if (!redemptionId && !payment?.couponCode && !booking?.couponCode) {
    return null;
  }

  const now = new Date();
  const filter = redemptionId
    ? { _id: redemptionId, status: { $in: ["RESERVED", "VERIFICATION_PENDING"] } }
    : { booking: booking?._id || payment?.booking, status: { $in: ["RESERVED", "VERIFICATION_PENDING"] } };

  const redeemed = await CouponRedemption.findOneAndUpdate(
    filter,
    {
      $set: {
        status: "REDEEMED",
        payment: payment?._id || null,
        redeemedAt: now,
        expiresAt: null,
      },
      $push: {
        auditLogs: {
          action: "COUPON_REDEEMED",
          performedBy: adminUserId || null,
          performedByRole: "admin",
          note: `Permanently redeemed after payment approval by ${adminName}.`,
          ipAddress,
          timestamp: now,
        },
      },
    },
    { returnDocument: "after" }
  );

  if (redeemed) return redeemed;

  // Check if already redeemed (idempotent retry)
  if (redemptionId) {
    const existing = await CouponRedemption.findById(redemptionId);
    if (existing?.status === "REDEEMED") return existing;
  }
  return null;
};

/**
 * Releases a RESERVED or VERIFICATION_PENDING coupon when payment is rejected or booking is cancelled.
 * Never releases a permanently REDEEMED coupon.
 */
export const releaseCouponReservation = async ({
  booking,
  payment = null,
  actorId = null,
  actorRole = "system",
  reason = "Payment rejected.",
  ipAddress = "",
}) => {
  const redemptionId = payment?.couponRedemption || booking?.couponRedemption;
  const bookingId = booking?._id || payment?.booking;
  if (!redemptionId && !bookingId && !payment?.couponCode && !booking?.couponCode) {
    return null;
  }

  const now = new Date();
  const filter = redemptionId
    ? { _id: redemptionId, status: { $in: ["RESERVED", "VERIFICATION_PENDING"] } }
    : { booking: bookingId, status: { $in: ["RESERVED", "VERIFICATION_PENDING"] } };

  const released = await CouponRedemption.findOneAndUpdate(
    filter,
    {
      $set: {
        status: "RELEASED",
        releasedAt: now,
        expiresAt: null,
        releaseReason: reason,
      },
      $push: {
        auditLogs: {
          action: "COUPON_RELEASED",
          performedBy: actorId || null,
          performedByRole: actorRole,
          note: reason,
          ipAddress,
          timestamp: now,
        },
      },
    },
    { returnDocument: "after" }
  );

  if (booking && !booking.advancePaid) {
    const base = getBaseBookingBreakdown(booking);
    booking.totalAmount = base.totalAmount;
    booking.originalAdvanceAmount = base.originalAdvanceAmount;
    booking.advanceAmount = base.originalAdvanceAmount;
    booking.remainingAmount = base.remainingAmount;
    booking.couponCode = "";
    booking.couponDiscount = 0;
    booking.couponStatus = released ? COUPON_STATUS_LABELS.RELEASED : (booking.couponStatus || COUPON_STATUS_LABELS.NONE);
    booking.couponRedemption = null;
    booking.couponExpiresAt = null;
  }

  return released;
};
