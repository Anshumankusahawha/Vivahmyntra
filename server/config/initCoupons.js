import Coupon from "../models/Coupon.js";
import CouponRedemption from "../models/CouponRedemption.js";

export const DEFAULT_COUPONS = [
  {
    code: "VIVAH2027",
    description: "First-time customer offer: ₹100 flat off on advance payments above ₹200.",
    discountType: "FIXED",
    discountAmount: 100,
    minAdvanceAmount: 200,
    minAdvanceExclusive: true,
    firstTimeOnly: true,
    usageLimitPerCustomer: 1,
    reservationTtlMinutes: 30,
    appliesTo: "ADVANCE_ONLY",
    isActive: true,
    validFrom: null,
    validUntil: null,
  },
];

export const initializeDefaultCoupons = async () => {
  try {
    for (const def of DEFAULT_COUPONS) {
      const existing = await Coupon.findOne({ code: def.code });
      if (!existing) {
        await Coupon.create(def);
        console.log(`✅ [COUPON INIT]: Created default coupon '${def.code}' (₹${def.discountAmount} off advance > ₹${def.minAdvanceAmount}).`);
      } else {
        console.log(`ℹ️ [COUPON INIT]: Coupon '${def.code}' already exists (active: ${existing.isActive}).`);
      }
    }

    // Ensure declared partial unique indexes exist on CouponRedemption
    // (createIndexes is non-destructive and will not drop manually added indexes)
    if (typeof CouponRedemption.createIndexes === "function") {
      await CouponRedemption.createIndexes();
    }
  } catch (error) {
    console.error("🔥 [COUPON INIT ERROR]:", error.message);
  }
};
