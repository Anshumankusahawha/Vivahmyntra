import "dotenv/config";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

console.log("Testing mongoose.connect with { family: 4 }...");

for (let i = 1; i <= 5; i++) {
  try {
    const conn = await mongoose.connect(uri, { family: 4, serverSelectionTimeoutMS: 5000 });
    console.log(`✅ Attempt ${i}: Connected to ${conn.connection.host}`);
    await mongoose.disconnect();
  } catch (err) {
    console.error(`❌ Attempt ${i} Failed:`, err.message);
  }
}
