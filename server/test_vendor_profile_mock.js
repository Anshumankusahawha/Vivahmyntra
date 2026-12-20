import mongoose from "mongoose";
import { getPublicVendorProfile } from "./controllers/authController.js";
import User from "./models/User.js";
import Service from "./models/Service.js";
import Booking from "./models/Booking.js";
import Review from "./models/Review.js";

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

const runMockUnitTests = async () => {
  console.log("=====================================================================");
  console.log("  Running In-Memory Controller Unit Tests for Vendor Profile Suite   ");
  console.log("=====================================================================\n");

  const vendorId1 = new mongoose.Types.ObjectId().toString();
  const vendorId2 = new mongoose.Types.ObjectId().toString();
  const userId = new mongoose.Types.ObjectId().toString();
  const blockedVendorId = new mongoose.Types.ObjectId().toString();

  const mockUsers = [
    {
      _id: vendorId1,
      name: "Vishnu Sharma",
      businessName: "visnuevent",
      role: "vendor",
      email: "vishnu@example.com",
      phone: "9876543210",
      whatsappNumber: "9876543210",
      isVerified: true,
      verificationStatus: "Verified",
      city: "rigwan bara",
      businessDescription: "Premier wedding professional based in rigwan bara.",
      category: "Event Management",
      experienceYears: 7,
      password: "hashed_secret_password",
      aadhaarNumber: "123456789012",
      panNumber: "ABCDE1234F",
      gstDoc: "https://cloudinary.com/secret_gst.pdf",
      aadhaarDoc: "https://cloudinary.com/secret_aadhaar.pdf",
    },
    {
      _id: vendorId2,
      name: "Anshuman Kushwaha",
      businessName: "Anshuman Vendor",
      role: "vendor",
      email: "anshuman@example.com",
      phone: "+91 9123456789",
      whatsappNumber: "9123456789",
      isVerified: true,
      verificationStatus: "Verified",
      city: "Prayagraj",
      businessDescription: "Premier wedding professional based in Prayagraj.",
      category: "Photography",
      experienceYears: 5,
      password: "hashed_secret_password_2",
      aadhaarNumber: "987654321098",
      panNumber: "VWXYZ9876Q",
    },
    {
      _id: userId,
      name: "Customer John",
      role: "user",
      email: "john@example.com",
      phone: "9998887770",
    },
    {
      _id: blockedVendorId,
      name: "Suspended Vendor",
      businessName: "Bad Vendor",
      role: "vendor",
      isBlocked: true,
      blockReason: "Fraudulent reviews",
    },
  ];

  const mockServices = [
    {
      _id: new mongoose.Types.ObjectId().toString(),
      vendor: vendorId1,
      title: "Royal Stage & Mandap Decoration",
      category: "Decoration",
      price: 45000,
    },
    {
      _id: new mongoose.Types.ObjectId().toString(),
      vendor: vendorId1,
      title: "Full Wedding Planning & Coordination",
      category: "Event Management",
      price: 85000,
    },
    {
      _id: new mongoose.Types.ObjectId().toString(),
      vendor: vendorId2,
      title: "Pre-Wedding & Candid Photography",
      category: "Photography",
      price: 35000,
    },
  ];

  // Stub User.findById
  User.findById = (id) => {
    const user = mockUsers.find((u) => u._id === String(id));
    return {
      select: (excludeFields) => {
        if (!user) return null;
        const copy = { ...user };
        const fields = excludeFields.split(" ");
        for (const f of fields) {
          if (f.startsWith("-")) {
            delete copy[f.substring(1)];
          }
        }
        return copy;
      },
    };
  };

  // Stub Service.find
  Service.find = (query) => {
    const matched = mockServices.filter((s) => s.vendor === query.vendor);
    return {
      populate: () => ({
        sort: () => matched,
      }),
      sort: () => matched,
    };
  };

  // Stub Booking.countDocuments
  Booking.countDocuments = async (query) => {
    if (query.status) return 12; // completed bookings
    return 15; // total bookings
  };

  // Stub Review.find
  Review.find = () => {
    return {
      populate: () => ({
        populate: () => ({
          sort: () => [
            { _id: "rev1", rating: 5, comment: "Exceptional service!", user: { name: "Priya" } },
            { _id: "rev2", rating: 5, comment: "Very professional team", user: { name: "Rahul" } },
          ],
        }),
      }),
    };
  };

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
      console.error(err);
      process.exit(1);
    }
  };

  // Test 1: Fetch Vendor 1 Profile
  await test("Fetch Vendor 1 ('visnuevent') returns correct vendor profile and 200 OK", async () => {
    const req = { params: { id: vendorId1 } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 200) throw new Error(`Expected 200, got ${res.statusCode}`);
    if (res.body.vendor.businessName !== "visnuevent") throw new Error("Incorrect businessName");
    if (res.body.services.length !== 2) throw new Error(`Expected 2 services, got ${res.body.services.length}`);
    if (res.body.trustMetrics.isVerified !== true) throw new Error("Expected isVerified to be true");
    if (res.body.trustMetrics.averageRating !== 5) throw new Error("Expected 5.0 rating");
    if (!res.body.trustMetrics.serviceCategories.includes("Event Management")) {
      throw new Error("Missing category in serviceCategories");
    }
  });

  // Test 2: Fetch Vendor 2 Profile (Distinct)
  await test("Fetch Vendor 2 ('Anshuman Vendor') returns distinct profile information", async () => {
    const req = { params: { id: vendorId2 } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 200) throw new Error(`Expected 200, got ${res.statusCode}`);
    if (res.body.vendor.businessName !== "Anshuman Vendor") throw new Error("Incorrect businessName for Vendor 2");
    if (res.body.vendor.city !== "Prayagraj") throw new Error("Incorrect city for Vendor 2");
    if (res.body.services.length !== 1) throw new Error(`Expected 1 service, got ${res.body.services.length}`);
    if (res.body.vendor._id === vendorId1) throw new Error("Vendor 2 returned Vendor 1 ID!");
  });

  // Test 3: Sensitive Credentials Sanitization
  await test("Security Audit: Passwords, Aadhaar, PAN, and internal documents are completely stripped", async () => {
    const req = { params: { id: vendorId1 } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    const v = res.body.vendor;
    if (v.password) throw new Error("Password leaked!");
    if (v.aadhaarNumber) throw new Error("Aadhaar leaked!");
    if (v.panNumber) throw new Error("PAN leaked!");
    if (v.gstDoc) throw new Error("GST doc leaked!");
    if (v.aadhaarDoc) throw new Error("Aadhaar doc leaked!");
  });

  // Test 4: Invalid MongoDB ID returns 404 (not 500)
  await test("Invalid MongoDB ID string ('invalid-vendor-id-123') returns HTTP 404", async () => {
    const req = { params: { id: "invalid-vendor-id-123" } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 404) throw new Error(`Expected 404, got ${res.statusCode}`);
    if (res.body.success !== false) throw new Error("Expected success: false");
  });

  // Test 5: Missing / non-existent MongoDB ObjectId returns 404
  await test("Valid ObjectId not present in database returns HTTP 404", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const req = { params: { id: missingId } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 404) throw new Error(`Expected 404, got ${res.statusCode}`);
    if (res.body.success !== false) throw new Error("Expected success: false");
  });

  // Test 6: Non-vendor user (role === 'user') returns 404
  await test("Customer account (role === 'user') returns HTTP 404 on public vendor profile", async () => {
    const req = { params: { id: userId } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 404) throw new Error(`Expected 404, got ${res.statusCode}`);
  });

  // Test 7: Blocked/Suspended vendor returns 404
  await test("Suspended/Blocked vendor returns HTTP 404 on public vendor profile", async () => {
    const req = { params: { id: blockedVendorId } };
    const res = mockResponse();
    await getPublicVendorProfile(req, res);

    if (res.statusCode !== 404) throw new Error(`Expected 404, got ${res.statusCode}`);
  });

  // Test 8: WhatsApp Phone International Formatter
  await test("WhatsApp phone formatter produces international country code (91) for Indian numbers", async () => {
    if (formatWhatsAppNumber("9876543210") !== "919876543210") throw new Error("Failed 10-digit format");
    if (formatWhatsAppNumber("+91 98765 43210") !== "919876543210") throw new Error("Failed +91 format");
    if (formatWhatsAppNumber("09876543210") !== "919876543210") throw new Error("Failed 0-prefixed format");
    if (formatWhatsAppNumber("919876543210") !== "919876543210") throw new Error("Failed 91-prefixed format");
  });

  console.log("\n=====================================================================");
  console.log(`  ALL ${passed}/${total} IN-MEMORY CONTROLLER TESTS PASSED SUCCESSFULLY! `);
  console.log("=====================================================================\n");
  process.exit(0);
};

runMockUnitTests().catch((err) => {
  console.error("Test Suite Error:", err);
  process.exit(1);
});
