import mongoose from "mongoose";

const couponAuditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    performedByRole: {
      type: String,
      enum: ["user", "vendor", "admin", "system"],
      default: "system",
    },
    note: {
      type: String,
      default: "",
    },
    ipAddress: {
      type: String,
      default: "",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const couponRedemptionSchema = new mongoose.Schema(
  {
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      required: true,
      index: true,
    },
    couponCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    status: {
      type: String,
      enum: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED", "RELEASED", "EXPIRED"],
      default: "RESERVED",
      required: true,
      index: true,
    },
    totalBookingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    originalAdvanceAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    discountAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    finalAdvanceAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    reservedAt: {
      type: Date,
      default: Date.now,
    },
    // Set only while status === "RESERVED"; cleared on VERIFICATION_PENDING and REDEEMED
    expiresAt: {
      type: Date,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    redeemedAt: {
      type: Date,
      default: null,
    },
    releasedAt: {
      type: Date,
      default: null,
    },
    releaseReason: {
      type: String,
      default: "",
    },
    auditLogs: {
      type: [couponAuditLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// DB-level guarantee: At most ONE active reservation, pending verification,
// or permanent redemption per (couponCode, customer) lifetime.
couponRedemptionSchema.index(
  { couponCode: 1, customer: 1 },
  {
    unique: true,
    name: "unique_active_coupon_per_customer",
    partialFilterExpression: {
      status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] },
    },
  }
);

// DB-level guarantee: At most ONE active coupon record per (booking, couponCode).
couponRedemptionSchema.index(
  { booking: 1, couponCode: 1 },
  {
    unique: true,
    name: "unique_active_coupon_per_booking",
    partialFilterExpression: {
      status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] },
    },
  }
);

couponRedemptionSchema.index({ customer: 1, status: 1 });
couponRedemptionSchema.index({ status: 1, expiresAt: 1 });
couponRedemptionSchema.index({ couponCode: 1, redeemedAt: -1 });

export default mongoose.model("CouponRedemption", couponRedemptionSchema);
