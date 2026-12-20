import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: false,
    },

    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    customerName: {
      type: String,
      default: "Offline Booking",
    },

    customerEmail: {
      type: String,
      default: "",
    },

    customerPhone: {
      type: String,
      default: "N/A",
    },

    eventDate: {
      type: Date,
      required: true,
    },

    eventDateKey: {
      type: String,
      required: true,
      index: true,
    },

    address: {
      type: String,
      default: "Offline Event Venue",
    },

    message: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["Pending", "Accepted", "Confirmed", "Advance Paid", "Completed", "Rejected", "Cancelled"],
      default: "Pending",
    },
    bookingType: {
      type: String,
      enum: ["Online", "Offline"],
      default: "Online",
    },
    paymentType: {
      type: String,
      enum: ["Cash", "UPI", "Other", "Online", "N/A"],
      default: "Online",
    },
    paymentStatus: {
      type: String,
      enum: [
        "Not Initiated",
        "Awaiting Payment",
        "Verification Pending",
        "Paid",
        "Rejected",
        "Refund Pending",
        "Refunded",
        "Not Paid",
        "Unpaid",
        "Pending",
        "Advance Paid",
        "Failed",
        "Not Applicable",
        "Paid Offline",
        "Pending Offline",
      ],
      default: "Not Initiated",
    },
    paymentRejectionReason: {
      type: String,
      default: "",
    },
    paymentVerifiedAt: {
      type: Date,
      default: null,
    },
    receiptNumber: {
      type: String,
      default: "",
    },
    advancePaid: {
      type: Boolean,
      default: false,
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
    couponExpiresAt: {
      type: Date,
      default: null,
    },
    remainingAmount: {
      type: Number,
      default: 0,
    },
    basePrice: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    selectedOptions: [
      {
        optionId: {
          type: String,
        },
        name: {
          type: String,
          required: true,
        },
        price: {
          type: Number,
          required: true,
        },
        image: {
          type: String,
          default: "",
        },
        description: {
          type: String,
          default: "",
        },
      },
    ],
    paymentId: {
      type: String,
      default: "",
    },
    commissionAmount: {
      type: Number,
      default: 0,
    },
    leadFee: {
      type: Number,
      default: 0,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    // Vendor Response Tracking Fields
    vendorViewed: {
      type: Boolean,
      default: false,
    },
    vendorViewedAt: {
      type: Date,
      default: null,
    },
    vendorRespondedAt: {
      type: Date,
      default: null,
    },
    vendorResponseSource: {
      type: String,
      enum: ["none", "dashboard", "whatsapp"],
      default: "none",
    },

    // WhatsApp Notification & Response Tracking System
    whatsappTracking: {
      vendorNotification: {
        status: {
          type: String,
          enum: ["not_sent", "sent", "delivered", "read", "failed", "skipped"],
          default: "not_sent",
        },
        messageId: { type: String, default: "" },
        sentAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null },
        readAt: { type: Date, default: null },
        error: { type: String, default: "" },
        recipientPhone: { type: String, default: "" },
        retryCount: { type: Number, default: 0 },
        lastRetryAt: { type: Date, default: null },
      },
      vendorResponse: {
        received: { type: Boolean, default: false },
        action: {
          type: String,
          enum: ["none", "accepted", "rejected"],
          default: "none",
        },
        source: {
          type: String,
          enum: ["none", "whatsapp", "dashboard"],
          default: "none",
        },
        receivedAt: { type: Date, default: null },
        senderPhone: { type: String, default: "" },
      },
      customerNotification: {
        status: {
          type: String,
          enum: ["not_sent", "sent", "delivered", "read", "failed", "skipped"],
          default: "not_sent",
        },
        type: {
          type: String,
          enum: ["none", "acceptance", "rejection"],
          default: "none",
        },
        messageId: { type: String, default: "" },
        sentAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null },
        readAt: { type: Date, default: null },
        error: { type: String, default: "" },
        recipientPhone: { type: String, default: "" },
        retryCount: { type: Number, default: 0 },
        lastRetryAt: { type: Date, default: null },
      },
      paymentNotification: {
        status: {
          type: String,
          enum: ["not_sent", "sent", "delivered", "read", "failed", "skipped"],
          default: "not_sent",
        },
        messageId: { type: String, default: "" },
        sentAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null },
        readAt: { type: Date, default: null },
        error: { type: String, default: "" },
        recipientPhone: { type: String, default: "" },
      },
      history: [
        {
          eventType: { type: String, required: true },
          timestamp: { type: Date, default: Date.now },
          details: { type: String, default: "" },
        },
      ],
    },
  },
  { timestamps: true }
);

// Pre-validate hook to derive eventDateKey from eventDate if not manually supplied
bookingSchema.pre("validate", function (next) {
  if (this.eventDate && !this.eventDateKey) {
    const d = new Date(this.eventDate);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      this.eventDateKey = `${year}-${month}-${day}`;
    }
  }
  if (typeof next === "function") next();
});

bookingSchema.index({ vendor: 1, eventDateKey: 1 });
bookingSchema.index({ service: 1, eventDateKey: 1 });

export default mongoose.model("Booking", bookingSchema);
