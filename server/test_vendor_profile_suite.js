import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Service from "./models/Service.js";
import { getPublicVendorProfile } from "./controllers/authController.js";

const mockResponse = () => {
  const res = { statusCode: 200, body: null };
  res.status = function (code) {
    this.statusCode = code;
    return this;
  };
  res.json = function (data) {
    this.body = data;
    return this;
  };
  return res;
};

const formatWhatsAppNumber = (phone) => {
  if (!phone) return "";
  let digits = String(phone).replace(/[^0-9]/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
};

const runVendorProfileTests = async () => {
  console.log("=====================================================================");
  console.log("   Running VivahMyntra Vendor Profile & Navigation Test Suite        ");
  console.log("=====================================================================\n");

  await connectDB();

  let passed = 0;
  let total = 0;

  const test = async (name, fn) => {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] Test ${total}: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] Test ${total}: ${name}`);
      console.error(err.message || err);
      process.exit(1);
    }
  };

  // 1. Fetch vendors from MongoDB
  const vendors = await User.find({ role: "vendor" }).limit(5);
  console.log(`Found ${vendors.length} vendors in database for testing.`);

  // 2. Test First Vendor Profile Fetch
  if (vendors.length > 0) {
    const v1 = vendors[0];
    await test(`Fetch First Vendor Profile (${v1.businessName || v1.name}) returns correct MongoDB data`, async () => {
      const req = { params: { id: v1._id.toString() } };
      const res = mockResponse();
      await getPublicVendorProfile(req, res);

      if (res.statusCode !== 200) {
        throw new Error(`Expected HTTP 200, got ${res.statusCode}`);
      }
      if (!res.body?.success || !res.body?.vendor) {
        throw new Error("Response body missing success or vendor object");
      }
      if (res.body.vendor._id.toString() !== v1._id.toString()) {
        throw new Error(`Vendor ID mismatch: expected ${v1._id}, got ${res.body.vendor._id}`);
      }
      console.log(`   -> Vendor 1 verified: ID=${res.body.vendor._id}, Name=${res.body.vendor.name}`);
    });

    // 3. Sensitive Data Protection Audit
    await test("Security Audit: Sensitive credentials (passwords, Aadhaar, PAN, GST docs) are strictly excluded", async () => {
      const req = { params: { id: v1._id.toString() } };
      const res = mockResponse();
      await getPublicVendorProfile(req, res);

      const v = res.body.vendor;
      if (v.password) throw new Error("CRITICAL: Password exposed in public vendor profile!");
      if (v.aadhaarNumber) throw new Error("CRITICAL: Aadhaar number exposed in public vendor profile!");
      if (v.panNumber) throw new Error("CRITICAL: PAN number exposed in public vendor profile!");
      if (v.aadhaarDoc) throw new Error("CRITICAL: Aadhaar doc exposed in public vendor profile!");
      if (v.panDoc) throw new Error("CRITICAL: PAN doc exposed in public vendor profile!");
      if (v.gstDoc) throw new Error("CRITICAL: GST doc exposed in public vendor profile!");
      if (v.businessProofDoc) throw new Error("CRITICAL: Business proof doc exposed in public vendor profile!");
      if (v.verificationDocument) throw new Error("CRITICAL: Verification doc exposed in public vendor profile!");
      console.log("   -> Verified: No sensitive government IDs or private documents are exposed.");
    });
  }

  // 4. Test Second Vendor Profile Fetch (Distinct Profiles)
  if (vendors.length > 1) {
    const v1 = vendors[0];
    const v2 = vendors[1];
    await test(`Fetch Second Vendor Profile (${v2.businessName || v2.name}) returns distinct information`, async () => {
      const req1 = { params: { id: v1._id.toString() } };
      const res1 = mockResponse();
      await getPublicVendorProfile(req1, res1);

      const req2 = { params: { id: v2._id.toString() } };
      const res2 = mockResponse();
      await getPublicVendorProfile(req2, res2);

      if (res1.body.vendor._id.toString() === res2.body.vendor._id.toString()) {
        throw new Error("Both vendor profiles returned the exact same ID!");
      }
      console.log(`   -> Distinct Profiles Confirmed:`);
      console.log(`      Vendor 1: ${res1.body.vendor.name} (${res1.body.vendor._id})`);
      console.log(`      Vendor 2: ${res2.body.vendor.name} (${res2.body.vendor._id})`);
    });
  }

  // 5. Test Invalid MongoDB ID format returns 404 (not 500)
  await test("Invalid MongoDB ID string ('invalid_id_123') returns HTTP 404", async () => {
    const req = { params: { id: "invalid_id_123" } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 404) {
      throw new Error(`Expected HTTP 404 for invalid ID, got ${res.statusCode}`);
    }
    if (res.body?.success !== false) {
      throw new Error("Expected success: false in 404 response");
    }
    console.log(`   -> Correctly handled invalid ID with 404: "${res.body?.message}"`);
  });

  // 6. Test Non-existent MongoDB ObjectId returns 404
  await test("Non-existent valid ObjectId ('507f1f77bcf86cd799439011') returns HTTP 404", async () => {
    const req = { params: { id: "507f1f77bcf86cd799439011" } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 404) {
      throw new Error(`Expected HTTP 404 for missing vendor, got ${res.statusCode}`);
    }
    console.log(`   -> Correctly returned 404 for non-existent vendor profile`);
  });

  // 7. Test Customer/Admin User ID (Role != vendor) returns 404
  const nonVendorUser = await User.findOne({ role: { $in: ["user", "admin"] } });
  if (nonVendorUser) {
    await test(`Non-vendor account (Role=${nonVendorUser.role}) returns HTTP 404 on public vendor profile`, async () => {
      const req = { params: { id: nonVendorUser._id.toString() } };
      const res = mockResponse();
      await getPublicVendorProfile(req, res);

      if (res.statusCode !== 404) {
        throw new Error(`Expected HTTP 404 for non-vendor role, got ${res.statusCode}`);
      }
      console.log(`   -> Non-vendor user cannot be accessed as vendor profile.`);
    });
  }

  // 8. Test Services Population and Categories
  if (vendors.length > 0) {
    const v1 = vendors[0];
    await test("Services and Trust Metrics populated properly", async () => {
      const req = { params: { id: v1._id.toString() } };
      const res = mockResponse();
      await getPublicVendorProfile(req, res);

      const { services, trustMetrics } = res.body;
      if (!Array.isArray(services)) {
        throw new Error("Services should be returned as an array");
      }
      if (!trustMetrics) {
        throw new Error("Trust metrics object is missing");
      }
      if (typeof trustMetrics.isVerified !== "boolean") {
        throw new Error("trustMetrics.isVerified should be boolean");
      }
      console.log(`   -> Vendor services count: ${services.length}`);
      console.log(`   -> Verified partner status: ${trustMetrics.isVerified}`);
      console.log(`   -> Average rating: ${trustMetrics.averageRating}`);
      console.log(`   -> Service categories:`, trustMetrics.serviceCategories);
    });
  }

  // 9. Test WhatsApp Phone Formatter
  await test("WhatsApp phone international format helper works accurately", async () => {
    // 10-digit standard Indian mobile
    const res1 = formatWhatsAppNumber("9876543210");
    if (res1 !== "919876543210") throw new Error(`Expected 919876543210, got ${res1}`);

    // With +91 and spaces
    const res2 = formatWhatsAppNumber("+91 98765 43210");
    if (res2 !== "919876543210") throw new Error(`Expected 919876543210, got ${res2}`);

    // With leading 0 (11 digits)
    const res3 = formatWhatsAppNumber("09876543210");
    if (res3 !== "919876543210") throw new Error(`Expected 919876543210, got ${res3}`);

    // Already formatted 91
    const res4 = formatWhatsAppNumber("919876543210");
    if (res4 !== "919876543210") throw new Error(`Expected 919876543210, got ${res4}`);

    console.log("   -> All WhatsApp international formats tested and validated!");
  });

  console.log("\n=====================================================================");
  console.log(`  ALL ${passed}/${total} VENDOR PROFILE TESTS COMPLETED SUCCESSFULLY!  `);
  console.log("=====================================================================\n");

  await mongoose.disconnect();
  process.exit(0);
};

runVendorProfileTests().catch((err) => {
  console.error("Test Suite Run Error:", err);
  process.exit(1);
});
