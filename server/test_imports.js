import "dotenv/config";
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import cors from "cors";
import mongoose from "mongoose";

console.log("Testing Mongoose connect before route imports...");

try {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const conn = await mongoose.connect(uri);
  console.log(`✅ Connected before routes: ${conn.connection.host}`);
  await mongoose.disconnect();
} catch (err) {
  console.error("❌ Failed before routes:", err.message);
}

// Now import routes
import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";

console.log("Testing Mongoose connect after route imports...");
try {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const conn = await mongoose.connect(uri);
  console.log(`✅ Connected after routes: ${conn.connection.host}`);
  await mongoose.disconnect();
} catch (err) {
  console.error("❌ Failed after routes:", err.message);
}
