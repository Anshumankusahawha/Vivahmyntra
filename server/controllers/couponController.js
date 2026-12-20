import Coupon from "../models/Coupon.js";
import CouponRedemption from "../models/CouponRedemption.js";
import {
  evaluateCouponEligibility,
  applyCouponToBooking,
  removeCouponFromBooking,
  releaseExpiredCouponReservations,
  normalizeCouponCode,
} from "../services/couponService.js";

const TAMPER_FIELDS = [
  "discount",
  "discountAmount",
  "couponDiscount",
  "finalAdvance",
  "finalAdvanceAmount",
  "advanceAmount",
  "originalAdvanceAmount",
  "remainingAmount",
  "totalAmount",
  "eligible",
  "isEligible",
];

export const detectTamperedPricingFields = (body = {}) => {
  if (!body || typeof body !== "object") return [];
  return TAMPER_FIELDS.filter(
    (field) => Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined
  );
};

const handleCouponControllerError = (res, error, fallbackMsg) => {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    code: error?.code || "COUPON_ERROR",
    message: error?.message || fallbackMsg,
    ...(error?.meta ? { meta: error.meta } : {}),
  });
};

// ================= 1. Check Coupon Eligibility (Authenticated Client) =================
export const checkCouponEligibility = async (req, res) => {
  try {
    const userId = req.user?.id;
    const rawCode = req.query?.code || req.body?.code || "";
    const bookingId = req.query?.bookingId || req.body?.bookingId || null;

    const result = await evaluateCouponEligibility({
      couponCode: rawCode,
      userId,
      bookingId,
      requirePayableState: false,
    });

    res.json({
      success: true,
      eligible: true,
      coupon: result.coupon,
      amounts: result.amounts,
      alreadyAppliedToBooking: Boolean(result.existingForThisBooking),
      reservationStatus: result.existingForThisBooking?.status || null,
      expiresAt: result.existingForThisBooking?.expiresAt || null,
      message: result.amounts
        ? `Coupon ${result.coupon.code} is eligible! Save ₹${result.amounts.discountAmount} on your advance payment.`
        : `Coupon ${result.coupon.code} is eligible for your first booking advance above ₹${result.coupon.minAdvanceAmount}.`,
    });
  } catch (error) {
    if (!error?.statusCode) {
      console.error("Check Coupon Eligibility Error:", error);
    }
    return handleCouponControllerError(res, error, "Failed to validate coupon eligibility.");
  }
};

// ================= 2. Apply / Reserve Coupon on Booking (Authenticated Client) =================
export const applyCoupon = async (req, res) => {
  try {
    const tampered = detectTamperedPricingFields(req.body);
    if (tampered.length > 0) {
      return res.status(400).json({
        success: false,
        code: "TAMPERED_FIELDS_REJECTED",
        message:
          "Invalid request: discount and payment amounts are calculated strictly on the server and cannot be submitted by the client.",
      });
    }

    const userId = req.user?.id;
    const { code, couponCode, bookingId } = req.body || {};
    const rawCode = code ?? couponCode ?? "";

    const result = await applyCouponToBooking({
      couponCode: rawCode,
      userId,
      bookingId,
      ipAddress: req.ip || "",
    });

    res.json({
      success: true,
      message: result.idempotent
        ? `Coupon ${result.coupon.code} is already applied to this booking. Save ₹${result.amounts.discountAmount} on your advance!`
        : `Coupon ${result.coupon.code} applied! ₹${result.amounts.discountAmount} discount reserved on your advance payment.`,
      coupon: result.coupon,
      redemption: {
        id: result.redemption._id,
        couponCode: result.redemption.couponCode,
        status: result.redemption.status,
        originalAdvanceAmount: result.redemption.originalAdvanceAmount,
        discountAmount: result.redemption.discountAmount,
        finalAdvanceAmount: result.redemption.finalAdvanceAmount,
        reservedAt: result.redemption.reservedAt,
        expiresAt: result.redemption.expiresAt,
      },
      amounts: result.amounts,
      booking: result.booking,
    });
  } catch (error) {
    if (!error?.statusCode) {
      console.error("Apply Coupon Error:", error);
    }
    return handleCouponControllerError(res, error, "Failed to apply coupon.");
  }
};

// ================= 3. Remove Reserved Coupon from Booking (Authenticated Client) =================
export const removeCoupon = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { bookingId } = req.body || {};

    const result = await removeCouponFromBooking({
      userId,
      bookingId,
      isAdmin: false,
      reason: "Removed by customer before payment.",
      ipAddress: req.ip || "",
    });

    res.json({
      success: true,
      message: "Coupon removed. Original advance amount restored.",
      amounts: result.amounts,
      booking: result.booking,
    });
  } catch (error) {
    if (!error?.statusCode) {
      console.error("Remove Coupon Error:", error);
    }
    return handleCouponControllerError(res, error, "Failed to remove coupon.");
  }
};

// ================= 4. Admin: List Coupon Definitions =================
export const getAdminCoupons = async (req, res) => {
  try {
    await releaseExpiredCouponReservations();
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    const allRedemptions = await CouponRedemption.find().select("couponCode status discountAmount");

    const statsByCode = {};
    for (const r of allRedemptions) {
      if (!statsByCode[r.couponCode]) {
        statsByCode[r.couponCode] = {
          reserved: 0,
          verificationPending: 0,
          redeemed: 0,
          released: 0,
          expired: 0,
          totalDiscountRedeemed: 0,
        };
      }
      const bucket = statsByCode[r.couponCode];
      if (r.status === "RESERVED") bucket.reserved += 1;
      else if (r.status === "VERIFICATION_PENDING") bucket.verificationPending += 1;
      else if (r.status === "REDEEMED") {
        bucket.redeemed += 1;
        bucket.totalDiscountRedeemed += Number(r.discountAmount || 0);
      } else if (r.status === "RELEASED") bucket.released += 1;
      else if (r.status === "EXPIRED") bucket.expired += 1;
    }

    const enriched = coupons.map((c) => {
      const obj = typeof c.toObject === "function" ? c.toObject() : { ...c };
      return {
        ...obj,
        stats: statsByCode[c.code] || {
          reserved: 0,
          verificationPending: 0,
          redeemed: 0,
          released: 0,
          expired: 0,
          totalDiscountRedeemed: 0,
        },
      };
    });

    res.json({
      success: true,
      coupons: enriched,
    });
  } catch (error) {
    console.error("Get Admin Coupons Error:", error);
    res.status(500).json({ success: false, message: "Failed to load coupons." });
  }
};

// ================= 5. Admin: List Coupon Usage & Redemptions (No Sensitive Proof Exposed) =================
export const getAdminCouponRedemptions = async (req, res) => {
  try {
    await releaseExpiredCouponReservations();

    const { status, code, search } = req.query;
    const query = {};

    if (status && status !== "All" && status !== "all") {
      query.status = status.toUpperCase();
    }
    if (code && code.trim()) {
      query.couponCode = normalizeCouponCode(code);
    }

    const records = await CouponRedemption.find(query)
      .populate("customer", "name email")
      .populate("booking", "eventDate status paymentStatus advancePaid totalAmount advanceAmount originalAdvanceAmount couponDiscount")
      .populate("payment", "status paidAt verifiedAt submittedAt amount advanceAmount originalAdvanceAmount couponDiscount")
      .sort({ createdAt: -1 });

    // Explicitly sanitize — NEVER expose screenshotFilename, screenshotUrl, screenshotOriginalName, or UTR here
    let redemptions = records.map((rec) => {
      const customerId = rec.customer?._id || rec.customer;
      const bookingId = rec.booking?._id || rec.booking;
      return {
        _id: rec._id,
        couponCode: rec.couponCode,
        customerId: customerId ? String(customerId) : "",
        customerName: rec.customer?.name || "Unknown Customer",
        bookingId: bookingId ? String(bookingId) : "",
        bookingStatus: rec.booking?.status || "",
        originalAdvanceAmount: rec.originalAdvanceAmount,
        discountAmount: rec.discountAmount,
        finalAdvanceAmount: rec.finalAdvanceAmount,
        totalBookingAmount: rec.totalBookingAmount || rec.booking?.totalAmount || 0,
        redemptionStatus: rec.status,
        paymentVerificationStatus: rec.payment?.status || rec.booking?.paymentStatus || "Not Initiated",
        reservedAt: rec.reservedAt,
        expiresAt: rec.expiresAt,
        submittedAt: rec.submittedAt,
        redeemedAt: rec.redeemedAt,
        releasedAt: rec.releasedAt,
        releaseReason: rec.releaseReason || "",
        createdAt: rec.createdAt,
      };
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      redemptions = redemptions.filter(
        (r) =>
          r.customerName.toLowerCase().includes(q) ||
          r.customerId.toLowerCase().includes(q) ||
          r.bookingId.toLowerCase().includes(q) ||
          r.couponCode.toLowerCase().includes(q)
      );
    }

    const allRecords = await CouponRedemption.find().select("status discountAmount");
    const stats = {
      totalRecords: allRecords.length,
      reservedCount: allRecords.filter((r) => r.status === "RESERVED").length,
      verificationPendingCount: allRecords.filter((r) => r.status === "VERIFICATION_PENDING").length,
      redeemedCount: allRecords.filter((r) => r.status === "REDEEMED").length,
      releasedCount: allRecords.filter((r) => r.status === "RELEASED").length,
      expiredCount: allRecords.filter((r) => r.status === "EXPIRED").length,
      totalDiscountRedeemed: allRecords
        .filter((r) => r.status === "REDEEMED")
        .reduce((sum, r) => sum + Number(r.discountAmount || 0), 0),
    };

    res.json({
      success: true,
      redemptions,
      stats,
    });
  } catch (error) {
    console.error("Get Admin Coupon Redemptions Error:", error);
    res.status(500).json({ success: false, message: "Failed to load coupon usage records." });
  }
};

// ================= 6. Admin: Release Expired Coupon Reservations Manually =================
export const triggerExpiredCouponCleanup = async (req, res) => {
  try {
    const expiredIds = await releaseExpiredCouponReservations();
    res.json({
      success: true,
      expiredCount: expiredIds.length,
      message: `Released ${expiredIds.length} expired coupon reservation(s).`,
    });
  } catch (error) {
    console.error("Expire Stale Coupons Error:", error);
    res.status(500).json({ success: false, message: "Failed to expire stale coupon reservations." });
  }
};
