import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dns from "node:dns";

const __serverDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__serverDir, ".env") });
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import { initializeAdminAccount } from "./config/initAdmin.js";
import { initializeDefaultCoupons } from "./config/initCoupons.js";

// Top-level await MongoDB connection before initializing routes & middleware
await connectDB();
await initializeAdminAccount();
await initializeDefaultCoupons();

import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import locationRoutes from "./routes/locationRoutes.js";
import vendorRoutes from "./routes/vendorRoutes.js";
import whatsappRoutes from "./routes/whatsappRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { getJwtSecret } from "./middleware/authMiddleware.js";

// Fail fast on startup in production if critical auth secret is missing
getJwtSecret();

const app = express();

const configuredOrigins = [
  process.env.CLIENT_URL,
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : []),
]
  .map((origin) => origin?.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const devOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const allowedOrigins = new Set(
  process.env.NODE_ENV === "production"
    ? configuredOrigins
    : [...configuredOrigins, ...devOrigins]
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / webhook / curl requests that do not send an Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.trim().replace(/\/+$/, "");
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      const corsError = new Error(`CORS origin denied: ${origin}`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/vendor", vendorRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/whatsapp", whatsappRoutes);
app.use("/api/coupons", couponRoutes);

app.get("/", (req, res) => {
  res.send("🚀 VivahMyntra Backend Running");
});

// Centralized Error Handling Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});