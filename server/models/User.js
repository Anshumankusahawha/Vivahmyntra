import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["user", "vendor", "admin"],
      default: "user",
    },

    // Account Moderation Fields (Client & Vendor)
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockReason: {
      type: String,
      default: "",
    },

    city: {
      type: String,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    // Vendor Business Profile & Verification Fields
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ["Pending", "Under Review", "Verified", "Rejected", "Suspended"],
      default: "Pending",
    },
    vendorStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    businessName: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      default: "",
    },
    businessDescription: {
      type: String,
      default: "",
    },
    whatsappNumber: {
      type: String,
      default: "",
    },
    whatsappConsent: {
      type: Boolean,
      default: true,
    },
    whatsappOptedOut: {
      type: Boolean,
      default: false,
    },
    address: {
      type: String,
      default: "",
    },
    experienceYears: {
      type: Number,
      default: 0,
    },
    establishmentYear: {
      type: Number,
      default: null,
    },
    employeeCount: {
      type: String,
      default: "",
    },
    coverImage: {
      type: String,
      default: "",
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },

    // Hierarchical Location Architecture: State -> District -> Village / Locality -> Full Address
    location: {
      country: { type: String, default: "India" },
      state: {
        name: { type: String, default: "" },
        code: { type: String, default: "" },
      },
      district: {
        name: { type: String, default: "" },
        code: { type: String, default: "" },
      },
      village: { type: String, default: "" },
      pincode: { type: String, default: "" },
      address: { type: String, default: "" },
      mapUrl: { type: String, default: "" },
    },

    // Verification Badges & Statuses (Publicly Safe Statuses)
    aadhaarStatus: {
      type: String,
      enum: ["Not Verified", "Pending", "Verified"],
      default: "Not Verified",
    },
    panStatus: {
      type: String,
      enum: ["Not Verified", "Pending", "Verified"],
      default: "Not Verified",
    },
    bankStatus: {
      type: String,
      enum: ["Not Verified", "Pending", "Verified"],
      default: "Not Verified",
    },

    // Verification Numbers & Documents (STRICTLY PRIVATE - Never in Public API)
    gstNumber: {
      type: String,
      default: "",
    },
    businessRegistrationNumber: {
      type: String,
      default: "",
    },
    aadhaarNumber: {
      type: String,
      default: "",
    },
    panNumber: {
      type: String,
      default: "",
    },
    verificationDocument: {
      type: String,
      default: "",
    },
    businessProofDoc: {
      type: String,
      default: "",
    },
    gstDoc: {
      type: String,
      default: "",
    },
    panDoc: {
      type: String,
      default: "",
    },
    aadhaarDoc: {
      type: String,
      default: "",
    },

    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
      },
    ],

    // Password Reset System
    resetPasswordToken: {
      type: String,
      default: "",
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("User", userSchema);