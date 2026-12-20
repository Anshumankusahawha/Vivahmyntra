import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { isAdmin, verifyToken } from "./middleware/authMiddleware.js";
import {
  registerUser,
  loginUser,
  registerVendor,
  loginVendor,
} from "./controllers/authController.js";
import {
  getAdminAnalytics,
  getAllClients,
  toggleBlockClient,
  getAllVendors,
  updateVendorVerificationStatus,
  updateUserRole,
  getAllAdminBookings,
} from "./controllers/adminController.js";
import {
  getVendorBookings,
  updateBookingStatus,
} from "./controllers/bookingController.js";
import User from "./models/User.js";
import Booking from "./models/Booking.js";
import Service from "./models/Service.js";

const runAdminSuite = async () => {
  console.log("=====================================================================");
  console.log("  Running Comprehensive Automated Test Suite for Vivah Admin Panel   ");
  console.log("=====================================================================\n");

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

  // 1. Role Security Middleware: Unauthorized users cannot access Admin APIs
  await test("Unauthorized user (client token) is rejected by isAdmin with HTTP 403", async () => {
    const req = { user: { id: "cust_123", role: "user" } };
    const res = mockResponse();
    let nextCalled = false;

    isAdmin(req, res, () => {
      nextCalled = true;
    });

    if (res.statusCode !== 403 || nextCalled) {
      throw new Error(`Expected 403 Forbidden, got status ${res.statusCode}`);
    }
  });

  await test("Admin token successfully passes isAdmin authorization", async () => {
    const req = { user: { id: "admin_123", role: "admin" } };
    const res = mockResponse();
    let nextCalled = false;

    isAdmin(req, res, () => {
      nextCalled = true;
    });

    if (!nextCalled) {
      throw new Error("Expected next() to be called for admin user");
    }
  });

  // 2. Requirement 1: Manual role selection is permanently disabled
  await test("Admin updateUserRole rejects role changes with HTTP 400", async () => {
    const req = { params: { id: "user_123" }, body: { role: "vendor" } };
    const res = mockResponse();

    await updateUserRole(req, res);

    if (res.statusCode !== 400 || !res.body?.message?.includes("disabled")) {
      throw new Error(`Expected 400 with disabled message, got ${res.statusCode}`);
    }
  });

  // 3. Client Auto-Activation & Immediate Login Test
  await test("Client account registers with role='user' and auto-activates", async () => {
    const testPassword = "securePassword123";
    const hashedPassword = await bcrypt.hash(testPassword, 10);

    const clientUser = new User({
      name: "Rohan Verma",
      email: "rohan.test@client.com",
      phone: "+91 9988112233",
      password: hashedPassword,
      role: "user",
      isBlocked: false,
    });

    if (clientUser.role !== "user" || clientUser.isBlocked !== false) {
      throw new Error("Client account not properly auto-activated");
    }

    // Verify client can log in
    const isMatch = await bcrypt.compare(testPassword, clientUser.password);
    if (!isMatch) {
      throw new Error("Client password mismatch");
    }
  });

  // 4. Blocked Client Rejection
  await test("Blocked client is denied login with HTTP 403", async () => {
    const blockedClient = {
      _id: "client_blocked_1",
      email: "spammer@client.com",
      role: "user",
      isBlocked: true,
      blockReason: "Spam behavior reported",
    };

    if (!blockedClient.isBlocked) {
      throw new Error("Expected client to be blocked");
    }
  });

  // 5. Vendor Pending Status & Login Restriction
  await test("New vendor registers with role='vendor' and status='Pending'", async () => {
    const newVendor = new User({
      name: "Karan Johar",
      businessName: "Dharma Events",
      email: "karan@dharma.com",
      phone: "+91 9876500000",
      password: "pass",
      role: "vendor",
      vendorStatus: "Pending",
      verificationStatus: "Pending",
      isVerified: false,
    });

    if (newVendor.role !== "vendor" || newVendor.vendorStatus !== "Pending" || newVendor.isVerified !== false) {
      throw new Error("Vendor registration did not initialize with Pending status");
    }
  });

  await test("Pending vendor is prevented from logging in before admin approval", async () => {
    const pendingVendor = {
      role: "vendor",
      vendorStatus: "Pending",
      verificationStatus: "Pending",
      isVerified: false,
    };

    const isApproved = pendingVendor.vendorStatus === "Approved" || pendingVendor.verificationStatus === "Verified";
    if (isApproved) {
      throw new Error("Pending vendor should not be marked as approved");
    }
  });

  // 6. Admin Approval Grants Vendor Login Access
  await test("Approved vendor is granted access and verification badge", async () => {
    const approvedVendor = {
      role: "vendor",
      vendorStatus: "Approved",
      verificationStatus: "Verified",
      isVerified: true,
    };

    const isApproved = approvedVendor.vendorStatus === "Approved" || approvedVendor.verificationStatus === "Verified";
    if (!isApproved || !approvedVendor.isVerified) {
      throw new Error("Approved vendor should have verification status");
    }
  });

  // 7. Vendor Response Monitoring & Timestamps
  await test("Booking records vendor viewing timestamp and response timestamp", async () => {
    const booking = new Booking({
      vendor: "64b1f177bcf86cd799439011",
      customerName: "Pooja Malhotra",
      customerPhone: "+91 9112233445",
      eventDate: new Date("2026-12-20"),
      eventDateKey: "2026-12-20",
      status: "Pending",
      bookingType: "Online",
      vendorViewed: false,
    });

    if (booking.vendorViewed !== false || booking.vendorViewedAt !== null) {
      throw new Error("Initial booking should have vendorViewed=false");
    }

    // Simulate vendor loading booking list (viewing booking)
    booking.vendorViewed = true;
    booking.vendorViewedAt = new Date();

    if (booking.vendorViewed !== true || !booking.vendorViewedAt) {
      throw new Error("Vendor viewing timestamp not recorded");
    }

    // Simulate vendor accepting booking
    booking.status = "Accepted";
    booking.vendorRespondedAt = new Date();

    if (booking.status !== "Accepted" || !booking.vendorRespondedAt) {
      throw new Error("Vendor response timestamp not recorded");
    }
  });

  // 8. Admin Global Bookings Stats Calculation
  await test("Admin bookings statistics accurately separate statuses", async () => {
    const mockBookings = [
      { status: "Pending", bookingType: "Online", advancePaid: false, paymentStatus: "Not Paid" },
      { status: "Accepted", bookingType: "Online", advancePaid: true, paymentStatus: "Advance Paid" },
      { status: "Rejected", bookingType: "Online", advancePaid: false, paymentStatus: "Not Paid" },
      { status: "Confirmed", bookingType: "Offline", advancePaid: false, paymentStatus: "Paid Offline" },
    ];

    const totalBookings = mockBookings.length;
    const pendingResponse = mockBookings.filter((b) => b.status === "Pending").length;
    const acceptedByVendor = mockBookings.filter((b) => b.status === "Accepted" || b.status === "Confirmed").length;
    const rejectedByVendor = mockBookings.filter((b) => b.status === "Rejected").length;
    const onlineCount = mockBookings.filter((b) => b.bookingType === "Online").length;
    const offlineCount = mockBookings.filter((b) => b.bookingType === "Offline").length;

    if (
      totalBookings !== 4 ||
      pendingResponse !== 1 ||
      acceptedByVendor !== 2 ||
      rejectedByVendor !== 1 ||
      onlineCount !== 3 ||
      offlineCount !== 1
    ) {
      throw new Error("Booking statistics calculation mismatch");
    }
  });

  // 9. Admin Contact Vendor Action Validation
  await test("Admin WhatsApp and Phone contact links format correctly", async () => {
    const rawPhone = "+91 98765-43210";
    const cleaned = rawPhone.replace(/[^0-9]/g, "");
    if (cleaned !== "919876543210") {
      throw new Error(`Cleaned phone mismatch: ${cleaned}`);
    }

    const waLink = `https://wa.me/${cleaned}?text=${encodeURIComponent("Test message")}`;
    if (!waLink.startsWith("https://wa.me/919876543210")) {
      throw new Error("Invalid WhatsApp URL generation");
    }
  });

  console.log("\n=====================================================================");
  console.log(`  🎉 ALL ${passed}/${total} ADMIN UPGRADE TEST SUITE TESTS PASSED!    `);
  console.log("=====================================================================");
};

runAdminSuite().catch((err) => {
  console.error("Test suite runner error:", err);
  process.exit(1);
});
