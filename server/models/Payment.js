import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    performedByRole: {
      type: String,
      enum: ["user", "vendor", "admin", "system"],
      default: "admin",
    },
    performedByName: {
      type: String,
      default: "",
    },
    previousStatus: {
      type: String,
      default: "",
    },
    newStatus: {
      type: String,
      default: "",
    },
    reason: {
      type: String,
      default: "",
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

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    advanceAmount: {
      type: Number,
      default: 0,
    },
    originalAdvanceAmount: {
      type: Number,
      default: 0,
    },
    couponCode: {
      type: String,
      default: "",
      uppercase: true,
      trim: true,
    },
    couponDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    couponStatus: {
      type: String,
      enum: ["None", "Reserved", "Verification Pending", "Redeemed", "Released", "Expired"],
      default: "None",
    },
    couponRedemption: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CouponRedemption",
      default: null,
    },
    remainingAmount: {
      type: Number,
      default: 0,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    paymentGateway: {
      type: String,
      default: "Manual UPI",
    },
    paymentMethod: {
      type: String,
      default: "UPI QR Code",
    },
    upiId: {
      type: String,
      default: "6307662190@pthdfc",
    },
    upiDisplayName: {
      type: String,
      default: "Anshuman Kushwaha",
    },
    utrNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    transactionId: {
      type: String,
      default: "",
    },
    // Protected local payment proof storage metadata (never expose raw server path to client)
    screenshotFilename: {
      type: String,
      default: "",
    },
    screenshotMimeType: {
      type: String,
      default: "",
    },
    screenshotOriginalName: {
      type: String,
      default: "",
    },
    screenshotSize: {
      type: Number,
      default: 0,
    },
    submittedAt: {
      type: Date,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    paidAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: [
        "Not Initiated",
        "Awaiting Payment",
        "Verification Pending",
        "Paid",
        "Rejected",
        "Refund Pending",
        "Refunded",
        // Legacy values kept for backward compatibility
        "Pending",
        "Created",
        "Advance Paid",
        "Failed",
      ],
      default: "Verification Pending",
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    screenshotResubmissionRequested: {
      type: Boolean,
      default: false,
    },
    adminNote: {
      type: String,
      default: "",
    },
    receiptNumber: {
      type: String,
      default: "",
    },
    auditLogs: {
      type: [auditLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Prevent duplicate active/verified UTR submissions at DB level
paymentSchema.index(
  { utrNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      utrNumber: { $exists: true, $type: "string" },
      status: { $in: ["Verification Pending", "Paid", "Refund Pending", "Refunded"] },
    },
  }
);

// Pre-save hook to mirror user and customer fields
paymentSchema.pre("save", function (next) {
  if (this.customer && !this.user) {
    this.user = this.customer;
  } else if (this.user && !this.customer) {
    this.customer = this.user;
  }
  if (typeof next === "function") next();
});

export default mongoose.model("Payment", paymentSchema);
