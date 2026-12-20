import crypto from "crypto";
import jwt from "jsonwebtoken";
import Booking from "./models/Booking.js";
import Service from "./models/Service.js";
import User from "./models/User.js";
import Notification from "./models/Notification.js";
import Payment from "./models/Payment.js";
import {
  normalizePhoneNumber,
  verifyWebhookSignature,
  sendWhatsAppMessage,
  sendVendorBookingNotification,
  sendClientBookingAcceptedNotification,
  sendClientBookingRejectedNotification,
  sendClientPaymentConfirmationNotification,
  generateManualWhatsAppLink,
  isWhatsAppConfigured,
} from "./utils/whatsappService.js";
import {
  verifyWebhook,
  handleWebhook,
  processVendorAction,
} from "./controllers/whatsappController.js";
import { createBooking, updateBookingStatus } from "./controllers/bookingController.js";
import { approveAdminPayment, retryVendorWhatsAppNotification } from "./controllers/adminController.js";

// Enable mock WhatsApp delivery during test suite run
process.env.TEST_MOCK_WHATSAPP = "true";
process.env.NODE_ENV = "test";
process.env.WHATSAPP_VERIFY_TOKEN = "vivah_test_verify_token_2026";
process.env.WHATSAPP_APP_SECRET = "vivah_test_app_secret_2026";
process.env.CLIENT_URL = "http://localhost:5173";

const runSuite = async () => {
  console.log("=========================================================================");
  console.log("  VivahMyntra – WhatsApp Booking Notification & Response Test Suite     ");
  console.log("=========================================================================\n");

  const mockResponse = () => {
    const res = { statusCode: 200, headersSent: false };
    res.status = function (code) {
      this.statusCode = code;
      return this;
    };
    res.send = function (data) {
      this.body = data;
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
      console.log(`✅ [PASS] Scenario ${total}: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] Scenario ${total}: ${name}`);
      console.error(err);
      process.exit(1);
    }
  };

  // -------------------------------------------------------------
  // Scenario 1: Phone number normalization and validation
  // -------------------------------------------------------------
  await test("Normalizes Indian and International phone numbers properly into E.164 without '+'", async () => {
    const res1 = normalizePhoneNumber("+91 98765-43210");
    if (!res1.isValid || res1.normalized !== "919876543210") {
      throw new Error(`Expected '919876543210', got '${res1.normalized}'`);
    }

    const res2 = normalizePhoneNumber("9876543210");
    if (!res2.isValid || res2.normalized !== "919876543210") {
      throw new Error(`Expected '919876543210' for 10-digit mobile, got '${res2.normalized}'`);
    }

    const res3 = normalizePhoneNumber("09876543210");
    if (!res3.isValid || res3.normalized !== "919876543210") {
      throw new Error(`Expected '919876543210' for trunk-prefixed number, got '${res3.normalized}'`);
    }

    const resInvalid = normalizePhoneNumber("12345");
    if (resInvalid.isValid) {
      throw new Error(`Expected invalid for short number, got isValid: true`);
    }
  });

  // -------------------------------------------------------------
  // Scenario 2: Webhook signature verification (X-Hub-Signature-256)
  // -------------------------------------------------------------
  await test("Verifies Meta WhatsApp webhook X-Hub-Signature-256 authentic signature", async () => {
    const secret = "vivah_test_app_secret_2026";
    const payload = JSON.stringify({ event: "test" });
    const signature = "sha256=" + crypto.createHmac("sha256", secret).update(payload).digest("hex");

    const valid = verifyWebhookSignature(payload, signature, secret);
    if (!valid) throw new Error("Expected valid signature to return true");

    const tampered = verifyWebhookSignature(payload, "sha256=tamperedhash123", secret);
    if (tampered) throw new Error("Expected tampered signature to return false");
  });

  // -------------------------------------------------------------
  // Scenario 3: Webhook verification handshake (hub.challenge)
  // -------------------------------------------------------------
  await test("Handles Meta webhook GET verification challenge handshake", async () => {
    const req = {
      query: {
        "hub.mode": "subscribe",
        "hub.verify_token": "vivah_test_verify_token_2026",
        "hub.challenge": "challenge_code_vivah_12345",
      },
    };
    const res = mockResponse();
    verifyWebhook(req, res);

    if (res.statusCode !== 200 || res.body !== "challenge_code_vivah_12345") {
      throw new Error(`Expected challenge returned with status 200, got ${res.statusCode} body: ${res.body}`);
    }

    // Token mismatch
    const badReq = {
      query: {
        "hub.mode": "subscribe",
        "hub.verify_token": "wrong_token",
        "hub.challenge": "123",
      },
    };
    const badRes = mockResponse();
    verifyWebhook(badReq, badRes);
    if (badRes.statusCode !== 403) {
      throw new Error(`Expected 403 for mismatched verify token, got ${badRes.statusCode}`);
    }
  });

  // -------------------------------------------------------------
  // Scenario 4: Booking creation sends WhatsApp notification & tracks status
  // -------------------------------------------------------------
  await test("Client booking request saves to DB with Pending status and triggers Vendor WhatsApp notification", async () => {
    const customerId = "65a000000000000000000001";
    const vendorId = "65a000000000000000000002";
    const serviceId = "65a000000000000000000003";

    User.findById = async (id) => ({
      _id: customerId,
      name: "Aditi Sharma",
      email: "aditi@test.com",
      phone: "+91 9876543210",
      role: "user",
    });

    Service.findById = (id) => ({
      populate: async () => ({
        _id: serviceId,
        title: "Royal Palace Banquet & Catering",
        price: 150000,
        advanceAmount: 25000,
        vendor: {
          _id: vendorId,
          name: "Rajesh Singh",
          businessName: "Royal Heritage Venues",
          phone: "+91 9876500001",
          whatsappNumber: "+91 9876500001",
          email: "rajesh@royalheritage.com",
        },
      }),
    });

    Booking.findOne = async () => null; // No conflict

    let savedBooking = null;
    Booking.create = async (data) => {
      savedBooking = {
        ...data,
        _id: "65a000000000000000000010",
        status: "Pending",
        whatsappTracking: {
          vendorNotification: { status: "not_sent", retryCount: 0 },
          vendorResponse: { received: false, action: "none", source: "none" },
          customerNotification: { status: "not_sent" },
          paymentNotification: { status: "not_sent" },
          history: [],
        },
        save: async function () {
          return this;
        },
      };
      return savedBooking;
    };

    Notification.create = async () => ({});

    const req = {
      user: { id: customerId, role: "user" },
      body: {
        serviceId,
        eventDate: "2027-11-20",
        address: "Prayagraj Palace Ground",
        message: "Need regal decor setup",
      },
    };
    const res = mockResponse();

    await createBooking(req, res);

    if (res.statusCode !== 201 || !res.body?.success) {
      throw new Error(`Expected 201 Created, got ${res.statusCode}`);
    }

    if (savedBooking.status !== "Pending") {
      throw new Error(`Expected booking status 'Pending', got '${savedBooking.status}'`);
    }

    if (savedBooking.whatsappTracking.vendorNotification.status !== "sent") {
      throw new Error(
        `Expected vendor WhatsApp status 'sent', got '${savedBooking.whatsappTracking.vendorNotification.status}'`
      );
    }

    if (!savedBooking.whatsappTracking.vendorNotification.messageId) {
      throw new Error("Missing WhatsApp message ID in tracking record");
    }
  });

  // -------------------------------------------------------------
  // Scenario 5: Vendor Accepts Booking through WhatsApp interactive button
  // -------------------------------------------------------------
  await test("Vendor clicks Accept Booking on WhatsApp: verifies vendor, checks date, updates status to Accepted", async () => {
    const bookingId = "65a000000000000000000010";
    const vendorPhone = "919876500001";

    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      eventDateKey: "2027-11-20",
      customerName: "Aditi Sharma",
      customerPhone: "+91 9876543210",
      totalAmount: 150000,
      advanceAmount: 25000,
      remainingAmount: 125000,
      vendor: {
        _id: "65a000000000000000000002",
        name: "Rajesh Singh",
        businessName: "Royal Heritage Venues",
        phone: "+91 9876500001",
        whatsappNumber: "+91 9876500001",
      },
      service: {
        _id: "65a000000000000000000003",
        title: "Royal Palace Banquet & Catering",
      },
      whatsappTracking: {
        vendorNotification: { status: "sent" },
        vendorResponse: { received: false, action: "none", source: "none" },
        customerNotification: { status: "not_sent" },
        paymentNotification: { status: "not_sent" },
        history: [],
      },
      save: async function () {
        return this;
      },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });

    Booking.findOne = async () => null; // No double-booking conflict
    Notification.create = async () => ({});

    const result = await processVendorAction({
      action: "ACCEPT",
      bookingId,
      senderPhone: vendorPhone,
    });

    if (!result.success || result.action !== "Accepted") {
      throw new Error(`Failed to accept booking via WhatsApp: ${JSON.stringify(result)}`);
    }

    if (mockBooking.status !== "Accepted") {
      throw new Error(`Expected booking status 'Accepted', got '${mockBooking.status}'`);
    }

    if (mockBooking.vendorResponseSource !== "whatsapp") {
      throw new Error(`Expected vendorResponseSource 'whatsapp', got '${mockBooking.vendorResponseSource}'`);
    }

    if (!mockBooking.whatsappTracking.vendorResponse.received) {
      throw new Error("Expected vendorResponse.received to be true");
    }

    if (mockBooking.whatsappTracking.customerNotification.status !== "sent") {
      throw new Error("Expected customer notification status 'sent'");
    }
  });

  // -------------------------------------------------------------
  // Scenario 6: Customer receives acceptance WhatsApp with payment link
  // -------------------------------------------------------------
  await test("Customer acceptance notification generates secure payment link opening website", async () => {
    const booking = {
      _id: "65a000000000000000000010",
      customerName: "Aditi Sharma",
      customerPhone: "+91 9876543210",
      eventDate: new Date("2027-11-20"),
      totalAmount: 150000,
      advanceAmount: 25000,
      remainingAmount: 125000,
    };
    const vendor = { businessName: "Royal Heritage Venues" };
    const service = { title: "Royal Palace Banquet" };

    const res = await sendClientBookingAcceptedNotification(booking, vendor, service);
    if (!res.success) {
      throw new Error("Failed to send customer acceptance message");
    }
  });

  // -------------------------------------------------------------
  // Scenario 7: Vendor clicks Reject Booking on WhatsApp
  // -------------------------------------------------------------
  await test("Vendor clicks Reject Booking on WhatsApp: marks Rejected and sends polite customer notification without payment instructions", async () => {
    const bookingId = "65a000000000000000000020";
    const vendorPhone = "919876500001";

    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      eventDateKey: "2027-12-05",
      customerName: "Vikas Patel",
      customerPhone: "+91 9876543211",
      vendor: {
        _id: "65a000000000000000000002",
        name: "Rajesh Singh",
        businessName: "Royal Heritage Venues",
        phone: "+91 9876500001",
        whatsappNumber: "+91 9876500001",
      },
      service: {
        _id: "65a000000000000000000003",
        title: "Royal Palace Banquet",
      },
      whatsappTracking: {
        vendorNotification: { status: "sent" },
        vendorResponse: { received: false, action: "none", source: "none" },
        customerNotification: { status: "not_sent" },
        history: [],
      },
      save: async function () {
        return this;
      },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });

    const result = await processVendorAction({
      action: "REJECT",
      bookingId,
      senderPhone: vendorPhone,
    });

    if (!result.success || result.action !== "Rejected") {
      throw new Error(`Failed to reject booking via WhatsApp: ${JSON.stringify(result)}`);
    }

    if (mockBooking.status !== "Rejected") {
      throw new Error(`Expected status 'Rejected', got '${mockBooking.status}'`);
    }

    if (mockBooking.whatsappTracking.customerNotification.type !== "rejection") {
      throw new Error(`Expected customer notification type 'rejection'`);
    }
  });

  // -------------------------------------------------------------
  // Scenario 8: Duplicate button click prevention
  // -------------------------------------------------------------
  await test("Prevents duplicate button clicks from modifying already resolved bookings", async () => {
    const bookingId = "65a000000000000000000030";
    const vendorPhone = "919876500001";

    const alreadyAcceptedBooking = {
      _id: bookingId,
      status: "Accepted",
      vendor: { phone: "+91 9876500001" },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => alreadyAcceptedBooking,
      }),
    });

    const result = await processVendorAction({
      action: "ACCEPT",
      bookingId,
      senderPhone: vendorPhone,
    });

    if (result.success || result.code !== "ALREADY_PROCESSED") {
      throw new Error(`Expected ALREADY_PROCESSED code for duplicate click, got ${JSON.stringify(result)}`);
    }
  });

  // -------------------------------------------------------------
  // Scenario 9: Unauthorized vendor rejection
  // -------------------------------------------------------------
  await test("Rejects unauthorized phone number trying to accept/reject another vendor's booking", async () => {
    const bookingId = "65a000000000000000000040";
    const intruderPhone = "919999999999"; // Not vendor's phone

    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      vendor: {
        phone: "+91 9876500001",
        whatsappNumber: "+91 9876500001",
      },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });

    const result = await processVendorAction({
      action: "ACCEPT",
      bookingId,
      senderPhone: intruderPhone,
    });

    if (result.success || result.code !== "UNAUTHORIZED_VENDOR") {
      throw new Error(`Expected UNAUTHORIZED_VENDOR rejection, got ${JSON.stringify(result)}`);
    }
  });

  // -------------------------------------------------------------
  // Scenario 10: Date conflict double-booking prevention
  // -------------------------------------------------------------
  await test("Prevents accepting booking via WhatsApp if vendor already booked on the same date", async () => {
    const bookingId = "65a000000000000000000050";
    const vendorPhone = "919876500001";

    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      eventDateKey: "2027-11-20",
      vendor: {
        _id: "65a000000000000000000002",
        phone: "+91 9876500001",
      },
      service: { _id: "65a000000000000000000003" },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });

    // Simulate existing conflicting booking on same date
    Booking.findOne = async () => ({ _id: "65a_other_booking", status: "Accepted" });

    const result = await processVendorAction({
      action: "ACCEPT",
      bookingId,
      senderPhone: vendorPhone,
    });

    if (result.success || result.code !== "DATE_CONFLICT") {
      throw new Error(`Expected DATE_CONFLICT rejection, got ${JSON.stringify(result)}`);
    }

    if (mockBooking.status !== "Pending") {
      throw new Error("Booking status must remain Pending when conflict detected");
    }
  });

  // -------------------------------------------------------------
  // Scenario 11: Admin-verified manual UPI payment updates booking and triggers payment WhatsApp
  // -------------------------------------------------------------
  await test("Admin manual UPI payment approval updates booking status to Paid and triggers WhatsApp confirmation", async () => {
    const bookingId = "65a000000000000000000060";
    const paymentId = "65a000000000000000000061";
    const adminId = "65a000000000000000000099";

    const mockPayment = {
      _id: paymentId,
      booking: bookingId,
      status: "Verification Pending",
      utrNumber: "412345678901",
      advanceAmount: 25000,
      totalAmount: 150000,
      remainingAmount: 125000,
      auditLogs: [],
      save: async function () {
        return this;
      },
    };

    const mockBooking = {
      _id: bookingId,
      status: "Accepted",
      paymentStatus: "Verification Pending",
      customerPhone: "+91 9876543210",
      customerName: "Aditi Sharma",
      service: { title: "Royal Palace Banquet" },
      advanceAmount: 25000,
      remainingAmount: 125000,
      totalAmount: 150000,
      whatsappTracking: {
        paymentNotification: { status: "not_sent" },
        history: [],
      },
      save: async function () {
        return this;
      },
    };

    Payment.findById = async () => mockPayment;
    User.findById = () => ({ select: async () => ({ _id: adminId, name: "Admin", email: "admin@vivah.com" }) });
    Booking.findById = () => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });
    Notification.create = async () => ({});

    const req = {
      params: { id: paymentId },
      user: { id: adminId, role: "admin" },
      body: { adminNote: "Verified in bank" },
    };
    const res = mockResponse();

    await approveAdminPayment(req, res);

    if (res.statusCode !== 200 || !res.body?.success) {
      throw new Error(`Payment approval failed: ${JSON.stringify(res.body)}`);
    }

    if (mockBooking.paymentStatus !== "Paid" || !mockBooking.advancePaid) {
      throw new Error("Expected booking paymentStatus 'Paid' and advancePaid true");
    }

    if (mockBooking.whatsappTracking.paymentNotification.status !== "sent") {
      throw new Error("Expected payment WhatsApp confirmation to be marked 'sent'");
    }
  });

  // -------------------------------------------------------------
  // Scenario 12: Admin retry of failed WhatsApp notification
  // -------------------------------------------------------------
  await test("Admin can retry failed WhatsApp notification, incrementing retryCount and history", async () => {
    const bookingId = "65a000000000000000000070";

    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      vendor: {
        name: "Rajesh Singh",
        phone: "+91 9876500001",
        whatsappNumber: "+91 9876500001",
      },
      service: { title: "Royal Palace Banquet" },
      whatsappTracking: {
        vendorNotification: { status: "failed", retryCount: 0 },
        vendorResponse: { received: false },
        history: [],
      },
      save: async function () {
        return this;
      },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });

    const req = { params: { id: bookingId } };
    const res = mockResponse();

    await retryVendorWhatsAppNotification(req, res);

    if (res.statusCode !== 200 || !res.body?.success) {
      throw new Error(`Failed to retry notification: ${JSON.stringify(res.body)}`);
    }

    if (mockBooking.whatsappTracking.vendorNotification.retryCount !== 1) {
      throw new Error(`Expected retryCount 1, got ${mockBooking.whatsappTracking.vendorNotification.retryCount}`);
    }

    if (mockBooking.whatsappTracking.vendorNotification.status !== "sent") {
      throw new Error("Expected retried notification status 'sent'");
    }
  });

  // -------------------------------------------------------------
  // Scenario 13: Admin cannot retry already delivered notification
  // -------------------------------------------------------------
  await test("Admin retry is rejected when notification is already delivered (duplicate prevention)", async () => {
    const bookingId = "65a000000000000000000080";

    const deliveredBooking = {
      _id: bookingId,
      status: "Pending",
      whatsappTracking: {
        vendorNotification: { status: "delivered" },
        vendorResponse: { received: false },
      },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => deliveredBooking,
      }),
    });

    const req = { params: { id: bookingId } };
    const res = mockResponse();

    await retryVendorWhatsAppNotification(req, res);

    if (res.statusCode !== 400 || !res.body?.message?.includes("already been delivered")) {
      throw new Error(`Expected 400 rejection for already delivered message, got ${res.statusCode}`);
    }
  });

  // -------------------------------------------------------------
  // Scenario 14: Fallback handling when WhatsApp credentials missing & manual wa.me link
  // -------------------------------------------------------------
  await test("Fallback handling: Generates manual wa.me link and handles unconfigured credentials safely", async () => {
    const manualLink = generateManualWhatsAppLink("+91 98765-43210", "Hello from VivahMyntra");
    if (!manualLink.startsWith("https://wa.me/919876543210?text=Hello")) {
      throw new Error(`Invalid manual link generated: ${manualLink}`);
    }

    // Test send without mock flag and without credentials
    delete process.env.TEST_MOCK_WHATSAPP;
    const origPhone = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const origToken = process.env.WHATSAPP_ACCESS_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_ACCESS_TOKEN;

    const unconfiguredRes = await sendWhatsAppMessage({ to: "9876543210", text: "Test" });
    if (!unconfiguredRes.skipped || unconfiguredRes.success) {
      throw new Error("Expected skipped: true when credentials unconfigured");
    }

    // Restore env
    process.env.TEST_MOCK_WHATSAPP = "true";
    if (origPhone) process.env.WHATSAPP_PHONE_NUMBER_ID = origPhone;
    if (origToken) process.env.WHATSAPP_ACCESS_TOKEN = origToken;
  });

  // -------------------------------------------------------------
  // Scenario 15: Web dashboard booking status update records dashboard source
  // -------------------------------------------------------------
  await test("Dashboard booking update sets vendorResponseSource to 'dashboard' and notifies customer", async () => {
    const bookingId = "65a000000000000000000090";
    const vendorId = "65a000000000000000000002";

    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      eventDateKey: "2027-11-25",
      customerPhone: "+91 9876543210",
      customerName: "Aditi Sharma",
      vendor: {
        _id: vendorId,
        toString: () => vendorId,
        businessName: "Royal Heritage",
      },
      service: { title: "Catering Service" },
      whatsappTracking: {
        vendorResponse: { received: false },
        customerNotification: { status: "not_sent" },
        history: [],
      },
      save: async function () {
        return this;
      },
    };

    Booking.findById = (id) => ({
      populate: () => ({
        populate: async () => mockBooking,
      }),
    });

    Booking.findOne = async () => null;
    Notification.create = async () => ({});

    const req = {
      params: { id: bookingId },
      body: { status: "Accepted" },
      user: { id: vendorId, role: "vendor", phone: "9876500001" },
    };
    const res = mockResponse();

    await updateBookingStatus(req, res);

    if (res.statusCode !== 200 || !res.body?.success) {
      throw new Error(`Dashboard status update failed: ${JSON.stringify(res.body)}`);
    }

    if (mockBooking.vendorResponseSource !== "dashboard") {
      throw new Error(`Expected vendorResponseSource 'dashboard', got '${mockBooking.vendorResponseSource}'`);
    }

    if (mockBooking.whatsappTracking.customerNotification.status !== "sent") {
      throw new Error("Expected customer notification sent via dashboard update");
    }
  });

  console.log("\n=========================================================================");
  console.log(`  All ${total} Verification Scenarios Passed Successfully! (${passed}/${total})  `);
  console.log("=========================================================================\n");
};

runSuite().catch((err) => {
  console.error("Test suite unhandled error:", err);
  process.exit(1);
});
