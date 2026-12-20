import "dotenv/config";
import mongoose from "mongoose";
import dns from "node:dns";
import tls from "node:tls";

dns.setDefaultResultOrder("ipv4first");

const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

console.log("Node Version:", process.version);
console.log("OpenSSL Version:", process.versions.openssl);
console.log("MONGO_URI Loaded:", Boolean(uri));

// 1. Direct TLS Socket test to shard 0
const host = "ac-vkcfkjl-shard-00-00.hokaaz7.mongodb.net";
const port = 27017;

console.log(`\nTesting raw TLS socket connection to ${host}:${port}...`);

const socket = tls.connect(
  {
    host,
    port,
    servername: host, // SNI
    rejectUnauthorized: true,
  },
  () => {
    console.log("✅ Raw TLS Socket Connected & Handshake Succeeded!");
    console.log("Protocol:", socket.getProtocol());
    console.log("Cipher:", socket.getCipher());
    socket.end();

    // 2. Test Mongoose connection
    console.log("\nTesting Mongoose Connection...");
    mongoose
      .connect(uri)
      .then((conn) => {
        console.log(`✅ Mongoose Connected Successfully: ${conn.connection.host}`);
        mongoose.disconnect();
      })
      .catch((err) => {
        console.error("❌ Mongoose Connect Error:", err.message);
      });
  }
);

socket.on("error", (err) => {
  console.error("❌ Raw TLS Socket Error:", err.message);
});
