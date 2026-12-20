import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    discountType: {
      type: String,
      enum: ["FIXED"],
      default: "FIXED",
      required: true,
    },
    discountAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    minAdvanceAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 200,
    },
    // When true, advance must be strictly greater than minAdvanceAmount (e.g., > 200)
    minAdvanceExclusive: {
      type: Boolean,
      default: true,
    },
    firstTimeOnly: {
      type: Boolean,
      default: true,
    },
    usageLimitPerCustomer: {
      type: Number,
      default: 1,
      min: 1,
    },
    reservationTtlMinutes: {
      type: Number,
      default: 30,
      min: 5,
    },
    appliesTo: {
      type: String,
      enum: ["ADVANCE_ONLY"],
      default: "ADVANCE_ONLY",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    validFrom: {
      type: Date,
      default: null,
    },
    validUntil: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Coupon", couponSchema);
