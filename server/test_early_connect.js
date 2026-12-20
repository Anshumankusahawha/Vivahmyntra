import "dotenv/config";
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import connectDB from "./config/db.js";

console.log("Connecting DB FIRST before importing any routes or controllers...");
await connectDB();

console.log("Now importing all routes...");
import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";

console.log("✅ All routes imported AFTER connection succeeded!");
