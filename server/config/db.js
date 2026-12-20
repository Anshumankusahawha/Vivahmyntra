import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dns from "node:dns";

// Ensure server/.env is loaded even when scripts are invoked from the repository root
if (!process.env.MONGODB_URI && !process.env.MONGO_URI) {
  const __dir = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(__dir, "../.env") });
}

// Force Node.js to prioritize IPv4 over IPv6 to prevent TLS handshake failure with MongoDB Atlas on dual-stack networks
dns.setDefaultResultOrder("ipv4first");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

    console.log("MONGO_URI:", mongoUri ? "Loaded" : "Missing");
    console.log("JWT_SECRET:", process.env.JWT_SECRET ? "Loaded" : "Missing");

    if (!mongoUri) {
      throw new Error("MONGODB_URI is missing in environment variables.");
    }

    const conn = await mongoose.connect(mongoUri);

    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error("❌ MongoDB Connection Failed");
    console.error(error.message);
    throw error;
  }
};

export default connectDB;