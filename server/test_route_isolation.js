import "dotenv/config";
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

const routesToTest = [
  { name: "authRoutes", path: "./routes/authRoutes.js" },
  { name: "serviceRoutes", path: "./routes/serviceRoutes.js" },
  { name: "bookingRoutes", path: "./routes/bookingRoutes.js" },
  { name: "reviewRoutes", path: "./routes/reviewRoutes.js" },
  { name: "wishlistRoutes", path: "./routes/wishlistRoutes.js" },
  { name: "notificationRoutes", path: "./routes/notificationRoutes.js" },
  { name: "paymentRoutes", path: "./routes/paymentRoutes.js" },
  { name: "adminRoutes", path: "./routes/adminRoutes.js" },
  { name: "categoryRoutes", path: "./routes/categoryRoutes.js" },
];

for (const route of routesToTest) {
  try {
    console.log(`\nImporting ${route.name}...`);
    await import(route.path);
    
    // Test Mongoose connect
    const conn = await mongoose.connect(uri);
    console.log(`✅ ${route.name}: Mongoose Connected (${conn.connection.host})`);
    await mongoose.disconnect();
  } catch (err) {
    console.error(`❌ ${route.name} BROKE TLS:`, err.message);
    break;
  }
}
