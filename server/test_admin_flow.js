import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import { initializeAdminAccount } from "./config/initAdmin.js";
import { adminLogin, getAllUsers, updateVendorVerificationStatus } from "./controllers/adminController.js";
import { registerVendor, loginVendor, loginUser } from "./controllers/authController.js";
import { verifyToken, isAdmin } from "./middleware/authMiddleware.js";
import bcrypt from "bcryptjs";

dotenv.config();

const runAdminTests = async () => {
  console.log("=== Starting Vivah Admin Security & Vendor Approval Verification Tests ===");

  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) throw new Error("MONGODB_URI missing in .env");

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB successfully.");

    // Helper for mock req/res
    const mockRes = () => {
      const res = { statusCode: 200 };
      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (data) => {
        res.body = data;
        return res;
      };
      return res;
    };

    // Test 1: Initialize Admin Account from .env
    console.log("\n--- Test 1: Initialize Admin Account ---");
    await initializeAdminAccount();
    const adminUser = await User.findOne({ email: process.env.ADMIN_EMAIL.toLowerCase() });
    if (!adminUser || adminUser.role !== "admin") {
      throw new Error("Test 1 Failed: Admin user was not created with role 'admin'");
    }
    const isPassMatch = await bcrypt.compare(process.env.ADMIN_PASSWORD, adminUser.password);
    if (!isPassMatch) {
      throw new Error("Test 1 Failed: Admin password hash does not match ADMIN_PASSWORD from .env");
    }
    console.log(`✓ Test 1 Passed: Admin user initialized with email '${adminUser.email}' and hashed password.`);

    // Test 2: Admin Login API Success
    console.log("\n--- Test 2: Admin Login with Correct Credentials ---");
    let req = { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } };
    let res = mockRes();
    await adminLogin(req, res);
    console.log("Admin Login Response:", res.body);
    if (!res.body.success || !res.body.token) {
      throw new Error("Test 2 Failed: Admin login failed with valid credentials");
    }
    const adminToken = res.body.token;
    console.log("✓ Test 2 Passed: Admin login succeeded and generated JWT token.");

    // Test 3: Admin Login Failure with Wrong Password
    console.log("\n--- Test 3: Admin Login with Wrong Password ---");
    req = { body: { email: process.env.ADMIN_EMAIL, password: "wrongpassword123" } };
    res = mockRes();
    await adminLogin(req, res);
    if (res.statusCode !== 401) {
      throw new Error("Test 3 Failed: Admin login did not reject wrong password with 401");
    }
    console.log("✓ Test 3 Passed: Wrong password rejected with 401.");

    // Test 4: Vendor Registration Creates Pending Status
    console.log("\n--- Test 4: Vendor Registration (Pending Status) ---");
    const testVendorEmail = `testvendor_${Date.now()}@example.com`;
    req = {
      body: {
        name: "Test Vendor Owner",
        businessName: "Test Vendor Business",
        email: testVendorEmail,
        phone: "+919876543299",
        password: "VendorPassword123!",
      },
    };
    res = mockRes();
    await registerVendor(req, res);
    if (!res.body.success) throw new Error("Test 4 Failed: Vendor registration failed");

    const createdVendor = await User.findOne({ email: testVendorEmail });
    if (createdVendor.vendorStatus !== "Pending") {
      throw new Error(`Test 4 Failed: Vendor status is '${createdVendor.vendorStatus}', expected 'Pending'`);
    }
    console.log("✓ Test 4 Passed: Vendor registered with status 'Pending'.");

    // Test 5: Pending Vendor Login Attempt (Blocked)
    console.log("\n--- Test 5: Pending Vendor Login Attempt (Must Be Blocked) ---");
    req = { body: { email: testVendorEmail, password: "VendorPassword123!" } };
    res = mockRes();
    await loginVendor(req, res);
    console.log("Pending Vendor Login Response:", res.statusCode, res.body);
    if (res.statusCode !== 403 || res.body.success !== false) {
      throw new Error("Test 5 Failed: System allowed pending vendor to log in!");
    }
    console.log("✓ Test 5 Passed: Pending vendor login blocked with 403 Forbidden!");

    // Test 6: Non-Admin Access Protection (Vendor trying Admin route)
    console.log("\n--- Test 6: Non-Admin Protection for Admin Routes ---");
    const mockVendorUser = { id: createdVendor._id, role: "vendor" };
    req = { user: mockVendorUser };
    res = mockRes();
    let nextCalled = false;
    isAdmin(req, res, () => { nextCalled = true; });
    if (nextCalled || res.statusCode !== 403) {
      throw new Error("Test 6 Failed: isAdmin middleware allowed non-admin vendor to pass!");
    }
    console.log("✓ Test 6 Passed: Non-admin role blocked by isAdmin middleware with 403 Forbidden.");

    // Test 7: Admin Approves Vendor
    console.log("\n--- Test 7: Admin Approves Vendor ---");
    req = { params: { id: createdVendor._id.toString() }, body: { status: "Approved" } };
    res = mockRes();
    await updateVendorVerificationStatus(req, res);
    if (!res.body.success || res.body.vendor.vendorStatus !== "Approved") {
      throw new Error("Test 7 Failed: Could not approve vendor");
    }
    console.log("✓ Test 7 Passed: Admin approved vendor status to 'Approved'.");

    // Test 8: Approved Vendor Login (Now Allowed)
    console.log("\n--- Test 8: Approved Vendor Login (Now Allowed) ---");
    req = { body: { email: testVendorEmail, password: "VendorPassword123!" } };
    res = mockRes();
    await loginVendor(req, res);
    console.log("Approved Vendor Login Response:", res.body);
    if (!res.body.success || !res.body.token) {
      throw new Error("Test 8 Failed: Approved vendor could not log in!");
    }
    console.log("✓ Test 8 Passed: Approved vendor logged in successfully!");

    // Clean up test vendor
    await User.findByIdAndDelete(createdVendor._id);

    console.log("\n=======================================================");
    console.log("🎉 ALL ADMIN AUTH & VENDOR APPROVAL TESTS PASSED!");
    console.log("=======================================================\n");

  } catch (err) {
    console.error("❌ Admin Test Suite Error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

runAdminTests();
