import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { isClient, verifyToken } from "./middleware/authMiddleware.js";
import { createBooking } from "./controllers/bookingController.js";
import { loginUser, registerUser, loginVendor } from "./controllers/authController.js";
import Booking from "./models/Booking.js";
import Service from "./models/Service.js";
import User from "./models/User.js";
import Notification from "./models/Notification.js";

const runTests = async () => {
  console.log("=====================================================================");
  console.log("  Running Comprehensive Automated Verification Suite for Vivah Auth  ");
  console.log("=====================================================================\n");

  const jwtSecret = process.env.JWT_SECRET || "vivah_secret_key_fallback";

  // Helper to mock response object
  const mockResponse = () => {
    const res = { statusCode: 200, headersSent: false };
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

  let passedTests = 0;
  let totalTests = 0;

  const test = async (name, fn) => {
    totalTests++;
    try {
      await fn();
      console.log(`✅ [PASS] Test ${totalTests}: ${name}`);
      passedTests++;
    } catch (err) {
      console.error(`❌ [FAIL] Test ${totalTests}: ${name}`);
      console.error(err);
      process.exit(1);
    }
  };

  // ---------------------------------------------------------
  // Scenario 1: Unauthenticated request to verifyToken middleware
  // ---------------------------------------------------------
  await test("Unauthenticated request (no token) returns HTTP 401", async () => {
    const req = { headers: {} };
    const res = mockResponse();
    let nextCalled = false;

    verifyToken(req, res, () => {
      nextCalled = true;
    });

    if (res.statusCode !== 401 || nextCalled) {
      throw new Error(`Expected 401, got ${res.statusCode}`);
    }
    if (res.body?.success !== false) {
      throw new Error(`Expected body.success === false`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 2: Invalid or expired token returns HTTP 401
  // ---------------------------------------------------------
  await test("Invalid or malformed token returns HTTP 401", async () => {
    const req = { headers: { authorization: "Bearer invalid.token.payload" } };
    const res = mockResponse();
    let nextCalled = false;

    verifyToken(req, res, () => {
      nextCalled = true;
    });

    if (res.statusCode !== 401 || nextCalled) {
      throw new Error(`Expected 401, got ${res.statusCode}`);
    }
    if (res.body?.message !== "Invalid Token") {
      throw new Error(`Expected message 'Invalid Token', got '${res.body?.message}'`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 3: Vendor token rejected from client booking middleware with 403
  // ---------------------------------------------------------
  await test("Vendor token cannot access client booking API (returns HTTP 403)", async () => {
    const vendorToken = jwt.sign({ id: "64b1f177bcf86cd799439001", role: "vendor" }, jwtSecret);
    const req = { headers: { authorization: `Bearer ${vendorToken}` } };
    const res = mockResponse();
    let nextCalled = false;

    verifyToken(req, res, () => {
      isClient(req, res, () => {
        nextCalled = true;
      });
    });

    if (res.statusCode !== 403 || nextCalled) {
      throw new Error(`Expected 403 for vendor token, got ${res.statusCode}`);
    }
    if (!res.body?.message?.includes("Vendor")) {
      throw new Error(`Expected vendor rejection message, got '${res.body?.message}'`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 4: Admin token rejected from client booking middleware with 403
  // ---------------------------------------------------------
  await test("Admin token cannot access client booking API (returns HTTP 403)", async () => {
    const adminToken = jwt.sign({ id: "64b1f177bcf86cd799439002", role: "admin" }, jwtSecret);
    const req = { headers: { authorization: `Bearer ${adminToken}` } };
    const res = mockResponse();
    let nextCalled = false;

    verifyToken(req, res, () => {
      isClient(req, res, () => {
        nextCalled = true;
      });
    });

    if (res.statusCode !== 403 || nextCalled) {
      throw new Error(`Expected 403 for admin token, got ${res.statusCode}`);
    }
    if (!res.body?.message?.includes("Admin")) {
      throw new Error(`Expected admin rejection message, got '${res.body?.message}'`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 5: Valid client token passes isClient middleware
  // ---------------------------------------------------------
  await test("Valid customer token successfully passes client authorization", async () => {
    const clientToken = jwt.sign({ id: "64b1f177bcf86cd799439003", role: "user" }, jwtSecret);
    const req = { headers: { authorization: `Bearer ${clientToken}` } };
    const res = mockResponse();
    let nextCalled = false;

    verifyToken(req, res, () => {
      isClient(req, res, () => {
        nextCalled = true;
      });
    });

    if (!nextCalled || res.statusCode !== 200) {
      throw new Error(`Expected next() to be called for client, got status ${res.statusCode}`);
    }
    if (req.user?.id !== "64b1f177bcf86cd799439003" || req.user?.role !== "user") {
      throw new Error(`Decoded user mismatch`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 6: Backend verifies client in database and ignores spoofed customer id/role
  // ---------------------------------------------------------
  await test("Backend verifies DB identity and ignores frontend-spoofed customer id", async () => {
    const verifiedClientId = "64b1f177bcf86cd799439004";
    const vendorId = "64b1f177bcf86cd799439005";
    const serviceId = "64b1f177bcf86cd799439006";

    // Stub User.findById
    User.findById = async (id) => {
      if (String(id) === verifiedClientId) {
        return {
          _id: verifiedClientId,
          name: "Real Customer",
          email: "real@customer.com",
          phone: "9876543210",
          role: "user",
        };
      }
      return null;
    };

    // Stub Service.findById
    Service.findById = (id) => ({
      populate: async () => ({
        _id: serviceId,
        title: "Royal Wedding Photography",
        price: 25000,
        vendor: { _id: vendorId, name: "Photo Vendor", email: "vendor@test.com" },
        commissionPercentage: 10,
        advanceAmount: 1000,
      }),
    });

    // Stub Notification.create
    Notification.create = async () => ({ _id: "notif_id" });

    let createdBookingData = null;
    Booking.findOne = async () => null; // No conflict
    Booking.create = async (data) => {
      createdBookingData = data;
      return { _id: "64b1f177bcf86cd799439007", ...data };
    };

    const req = {
      user: { id: verifiedClientId, role: "user" },
      body: {
        serviceId,
        eventDate: "2027-11-20",
        address: "Grand Palace Hotel, Mumbai",
        message: "Need 2 photographers",
        // Attacker attempting to spoof customer identity and role:
        customer: "64b1f177bcf86cd799439999",
        role: "admin",
      },
    };
    const res = mockResponse();

    await createBooking(req, res);

    if (res.statusCode !== 201) {
      throw new Error(`Expected 201, got ${res.statusCode}: ${JSON.stringify(res.body)}`);
    }
    // Verify customer id was set from DB identity, NOT from spoofed body
    if (String(createdBookingData.customer) !== verifiedClientId) {
      throw new Error(`Spoofing vulnerability: customer id was ${createdBookingData.customer}`);
    }
    // Verify customer details defaulted from verified user
    if (createdBookingData.customerName !== "Real Customer" || createdBookingData.customerEmail !== "real@customer.com") {
      throw new Error(`Customer details were not populated from verified user`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 7: If authenticated user role in DB is vendor, createBooking rejects with 403
  // ---------------------------------------------------------
  await test("createBooking rejects with 403 if DB user is a vendor", async () => {
    User.findById = async (id) => ({
      _id: id,
      name: "Sneaky Vendor",
      role: "vendor",
    });

    const req = {
      user: { id: "64b1f177bcf86cd799439010", role: "vendor" },
      body: {
        serviceId: "64b1f177bcf86cd799439006",
        eventDate: "2027-11-20",
        address: "Mumbai",
      },
    };
    const res = mockResponse();

    await createBooking(req, res);

    if (res.statusCode !== 403) {
      throw new Error(`Expected 403 for vendor in createBooking, got ${res.statusCode}`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 8: Availability and double-booking conflict returns 409
  // ---------------------------------------------------------
  await test("Double booking check rejects duplicate date with 409 Conflict", async () => {
    User.findById = async (id) => ({
      _id: id,
      name: "Customer One",
      role: "user",
    });

    Service.findById = (id) => ({
      populate: async () => ({
        _id: id,
        title: "Test Service",
        vendor: { _id: "64b1f177bcf86cd799439005", name: "Vendor One" },
      }),
    });

    // Mock existing accepted booking
    Booking.findOne = async () => ({
      _id: "64b1f177bcf86cd799439011",
      eventDateKey: "2027-11-20",
      status: "Accepted",
    });

    const req = {
      user: { id: "64b1f177bcf86cd799439004", role: "user" },
      body: {
        serviceId: "64b1f177bcf86cd799439006",
        eventDate: "2027-11-20",
        address: "Venue",
      },
    };
    const res = mockResponse();

    await createBooking(req, res);

    if (res.statusCode !== 409) {
      throw new Error(`Expected 409 for duplicate date booking, got ${res.statusCode}`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 9: Past event dates are rejected with 400
  // ---------------------------------------------------------
  await test("Past event date is rejected with 400 Bad Request", async () => {
    User.findById = async () => ({ role: "user" });

    const req = {
      user: { id: "64b1f177bcf86cd799439004", role: "user" },
      body: {
        serviceId: "64b1f177bcf86cd799439006",
        eventDate: "2020-01-01", // Past date
        address: "Venue",
      },
    };
    const res = mockResponse();

    await createBooking(req, res);

    if (res.statusCode !== 400) {
      throw new Error(`Expected 400 for past date, got ${res.statusCode}`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 10: Customer Register returns token and user for direct authentication
  // ---------------------------------------------------------
  await test("Customer register returns JWT token and customer user payload", async () => {
    User.findOne = async () => null; // Email doesn't exist yet
    User.create = async (data) => ({
      _id: "64b1f177bcf86cd799439020",
      ...data,
      role: "user",
    });

    const req = {
      body: {
        name: "Pooja Sharma",
        email: "pooja@example.com",
        phone: "9876543210",
        password: "securepassword123",
      },
    };
    const res = mockResponse();

    await registerUser(req, res);

    if (res.statusCode !== 201) {
      throw new Error(`Expected 201, got ${res.statusCode}`);
    }
    if (!res.body?.token) {
      throw new Error("registerUser must return token for immediate customer session creation");
    }
    const decoded = jwt.verify(res.body.token, jwtSecret);
    if (decoded.role !== "user") {
      throw new Error(`Expected token role 'user', got '${decoded.role}'`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 11: Customer Login rejects Vendor credentials (role separation)
  // ---------------------------------------------------------
  await test("Customer login rejects vendor account with role notification", async () => {
    User.findOne = async () => ({
      _id: "64b1f177bcf86cd799439030",
      name: "Vendor Account",
      email: "vendor@shop.com",
      role: "vendor",
    });

    const req = {
      body: {
        email: "vendor@shop.com",
        password: "vendorpassword",
      },
      originalUrl: "/api/auth/login",
    };
    const res = mockResponse();

    await loginUser(req, res);

    if (res.statusCode !== 400) {
      throw new Error(`Expected 400 when vendor tries customer login, got ${res.statusCode}`);
    }
    if (!res.body?.message?.includes("Vendor")) {
      throw new Error(`Expected Vendor rejection message, got: ${res.body?.message}`);
    }
  });

  // ---------------------------------------------------------
  // Scenario 12: Vendor Login rejects Customer credentials (role separation)
  // ---------------------------------------------------------
  await test("Vendor login rejects customer account with role notification", async () => {
    User.findOne = async () => ({
      _id: "64b1f177bcf86cd799439031",
      name: "Customer Account",
      email: "client@gmail.com",
      role: "user",
    });

    const req = {
      body: {
        email: "client@gmail.com",
        password: "clientpassword",
      },
      originalUrl: "/api/auth/vendor/login",
    };
    const res = mockResponse();

    await loginVendor(req, res);

    if (res.statusCode !== 400) {
      throw new Error(`Expected 400 when customer tries vendor login, got ${res.statusCode}`);
    }
    if (!res.body?.message?.includes("Customer")) {
      throw new Error(`Expected Customer rejection message, got: ${res.body?.message}`);
    }
  });

  console.log(`\n=====================================================================`);
  console.log(`  🎉 ALL ${passedTests}/${totalTests} AUTOMATED INTEGRATION TESTS PASSED SUCCESSFULLY! `);
  console.log(`=====================================================================\n`);
};

runTests();
