import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    title: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    advanceAmount: {
      type: Number,
      default: 500,
    },

    city: {
      type: String,
      required: true,
    },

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
    },

    description: {
      type: String,
    },

    image: {
      type: String,
    },

    images: [
      {
        type: String,
      },
    ],

    options: [
      {
        name: {
          type: String,
          required: true,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        image: {
          type: String,
          default: "",
        },
        description: {
          type: String,
          default: "",
        },
        isAvailable: {
          type: Boolean,
          default: true,
        },
      },
    ],

    isFeatured: {
      type: Boolean,
      default: false,
    },

    leadPrice: {
      type: Number,
      default: 0,
    },

    commissionPercentage: {
      type: Number,
      default: 10,
    },

    averageRating: {
      type: Number,
      default: 0,
    },

    numReviews: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Service", serviceSchema);