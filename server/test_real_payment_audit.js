import mongoose from "mongoose";
import dotenv from "dotenv";
import crypto from "crypto";
import Booking from "./models/Booking.js";
import Payment from "./models/Payment.js";
import User from "./models/User.js";
import Service from "./models/Service.js";
import { calculatePaymentBreakdown, getAdvancePaymentAmount, getBusinessUpiId } from "./config/paymentConfig.js";
import { createRazorpayOrder, verifyPayment, getBookingPayment } from "./controllers/paymentController.js";

dotenv.config();

const runRealPaymentAudit = async () => {
  console.log("\n=======================================================");
  console.log("🔥 STARTING REAL END-TO-END VIVAH PAYMENT SYSTEM AUDIT");
  console.log("=======================================================\n");

  const auditResults = [];
  const logAuditStep = (stepNo, name, status, details) => {
    auditResults.push({ stepNo, name, status, details });
    const icon = status === "PASS" ? "✓" : status === "WARN" ? "⚠️" : "❌";
    console.log(`${icon} Step ${stepNo}: [${name}] - ${status}`);
    if (details) console.log(`   └─ ${details}`);
  };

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

    // AUDIT SECTION 1: Environment Variables & Security Configuration
    console.log("\n--- AUDIT SECTION 1: Environment Variables & Security ---");
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const advanceAmountEnv = process.env.ADVANCE_PAYMENT_AMOUNT;
    const businessUpiIdEnv = process.env.BUSINESS_UPI_ID;

    if (keyId && keySecret) {
      logAuditStep(1, "Razorpay Credentials Loaded", "PASS", `Key ID: ${keyId}`);
    } else {
      logAuditStep(1, "Razorpay Credentials Loaded", "WARN", "Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET in .env");
    }

    if (webhookSecret) {
      logAuditStep(2, "Razorpay Webhook Secret Loaded", "PASS", `Webhook Secret configured`);
    } else {
      logAuditStep(2, "Razorpay Webhook Secret Loaded", "WARN", "Missing RAZORPAY_WEBHOOK_SECRET in .env");
    }

    if (Number(advanceAmountEnv) === 1000) {
      logAuditStep(3, "Configurable Advance Payment Amount", "PASS", `ADVANCE_PAYMENT_AMOUNT=${advanceAmountEnv}`);
    } else {
      logAuditStep(3, "Configurable Advance Payment Amount", "WARN", `ADVANCE_PAYMENT_AMOUNT=${advanceAmountEnv || "defaulting to 1000"}`);
    }

    if (businessUpiIdEnv === "6307662190@pthdfc") {
      logAuditStep(4, "Business UPI ID Configuration", "PASS", `BUSINESS_UPI_ID=${businessUpiIdEnv}`);
    } else {
      logAuditStep(4, "Business UPI ID Configuration", "WARN", `BUSINESS_UPI_ID=${businessUpiIdEnv}`);
    }

    // AUDIT SECTION 2: Create Test Database Pipeline
    console.log("\n--- AUDIT SECTION 2: End-to-End Booking & Payment Lifecycle ---");
    const testCustomerId = new mongoose.Types.ObjectId();
    const testVendorId = new mongoose.Types.ObjectId();
    const testServiceId = new mongoose.Types.ObjectId();

    const testService = await Service.create({
      _id: testServiceId,
      title: "Royal Grand Wedding Palace",
      price: 15000,
      category: "Venue",
      vendor: testVendorId,
      city: "Indore",
    });

    // Step A: Customer Creates Booking
    const booking = await Booking.create({
      customer: testCustomerId,
      service: testServiceId,
      vendor: testVendorId,
      customerName: "Auditor Customer",
      customerEmail: "auditor@vivah.com",
      customerPhone: "+919876543210",
      eventDate: new Date("2026-12-25"),
      address: "Grand Palace Indore",
      status: "Pending",
      paymentStatus: "Pending",
      totalAmount: 15000,
    });
    logAuditStep(5, "Customer Booking Created", "PASS", `Booking ID: ${booking._id}, Status: Pending`);

    // Step B: Unaccepted Booking Payment Block
    let req = { body: { bookingId: booking._id.toString() }, user: { id: testCustomerId.toString() } };
    let res = mockRes();
    await createRazorpayOrder(req, res);
    if (res.statusCode === 400 && res.body.success === false) {
      logAuditStep(6, "Unaccepted Booking Payment Block", "PASS", "Pending booking blocked from paying advance");
    } else {
      logAuditStep(6, "Unaccepted Booking Payment Block", "FAIL", "Pending booking allowed payment order creation!");
    }

    // Step C: Vendor Accepts Booking
    booking.status = "Accepted";
    await booking.save();
    logAuditStep(7, "Vendor Accepts Booking", "PASS", `Booking Status: Accepted`);

    // Step D: Order Creation & Server Advance Calculation
    req = { body: { bookingId: booking._id.toString() }, user: { id: testCustomerId.toString() } };
    res = mockRes();
    await createRazorpayOrder(req, res);
    const orderData = res.body.order;

    if (res.body.success && orderData.advanceAmount === 1000 && orderData.remainingAmount === 14000) {
      logAuditStep(8, "Server Advance Calculation", "PASS", `Total: ₹15,000 | Advance: ₹1,000 | Remaining: ₹14,000`);
    } else {
      logAuditStep(8, "Server Advance Calculation", "FAIL", `Amounts calculated incorrectly: ${JSON.stringify(orderData)}`);
    }

    // AUDIT SECTION 3: Security & Verification
    console.log("\n--- AUDIT SECTION 3: Signature Verification & Security ---");

    // Step E: Invalid Signature Verification Test
    req = {
      body: {
        razorpay_order_id: orderData.id,
        razorpay_payment_id: "pay_fake_99999",
        razorpay_signature: "tampered_fake_signature_hash",
        paymentId: orderData.paymentId,
        bookingId: booking._id.toString(),
        isDemoMode: false,
      },
    };
    res = mockRes();
    await verifyPayment(req, res);
    if (res.statusCode === 400 && res.body.success === false) {
      logAuditStep(9, "Invalid Signature Rejection", "PASS", "Signature verification failed -> Status set to Failed");
    } else {
      logAuditStep(9, "Invalid Signature Rejection", "FAIL", "Invalid signature was accepted!");
    }

    // Step F: Valid Signature Verification Test
    const secret = process.env.RAZORPAY_KEY_SECRET || "vivah_demo_secret_2026";
    const realPaymentId = `pay_audit_${Date.now()}`;
    const sigBody = orderData.id + "|" + realPaymentId;
    const realSignature = crypto.createHmac("sha256", secret.trim()).update(sigBody).digest("hex");

    req = {
      body: {
        razorpay_order_id: orderData.id,
        razorpay_payment_id: realPaymentId,
        razorpay_signature: realSignature,
        paymentId: orderData.paymentId,
        bookingId: booking._id.toString(),
        isDemoMode: false,
      },
    };
    res = mockRes();
    await verifyPayment(req, res);

    const verifiedBooking = await Booking.findById(booking._id);
    const verifiedPayment = await Payment.findOne({ booking: booking._id, status: "Paid" });

    if (res.body.success && verifiedBooking.paymentStatus === "Paid" && verifiedBooking.advancePaid === true && verifiedPayment) {
      logAuditStep(10, "HMAC Signature Verification & MongoDB Storage", "PASS", `Payment ID: ${realPaymentId}, Status: Paid`);
    } else {
      logAuditStep(10, "HMAC Signature Verification & MongoDB Storage", "FAIL", "Payment verification or record creation failed");
    }

    // Step G: Refresh Persistence Audit
    req = { params: { bookingId: booking._id.toString() }, user: { id: testCustomerId.toString(), role: "user" } };
    res = mockRes();
    await getBookingPayment(req, res);
    if (res.body.success && res.body.booking.paymentStatus === "Paid" && res.body.payment.razorpayPaymentId === realPaymentId) {
      logAuditStep(11, "Page Refresh & Persistence", "PASS", "Payment status and transaction ID persist accurately");
    } else {
      logAuditStep(11, "Page Refresh & Persistence", "FAIL", "Payment persistence check failed");
    }

    // Step H: Duplicate Payment Block
    req = { body: { bookingId: booking._id.toString() }, user: { id: testCustomerId.toString() } };
    res = mockRes();
    await createRazorpayOrder(req, res);
    if (res.statusCode === 400 && res.body.success === false) {
      logAuditStep(12, "Already-Paid Duplicate Payment Block", "PASS", "Blocked duplicate payment attempt on already paid booking");
    } else {
      logAuditStep(12, "Already-Paid Duplicate Payment Block", "FAIL", "Allowed duplicate order creation on paid booking!");
    }

    // Step I: Receipt Payload Verification
    req = { params: { bookingId: booking._id.toString() }, user: { id: testCustomerId.toString(), role: "user" } };
    res = mockRes();
    await getBookingPayment(req, res);
    const receiptData = res.body;
    if (
      receiptData.success &&
      receiptData.booking.totalAmount === 15000 &&
      receiptData.booking.advanceAmount === 1000 &&
      receiptData.booking.remainingAmount === 14000 &&
      receiptData.businessUpiId === "6307662190@pthdfc"
    ) {
      logAuditStep(13, "Receipt Payload Integrity", "PASS", "Receipt contains Total ₹15,000, Advance ₹1,000, Remaining ₹14,000, UPI ID");
    } else {
      logAuditStep(13, "Receipt Payload Integrity", "FAIL", `Receipt payload mismatch: ${JSON.stringify(receiptData)}`);
    }

    // Step J: Unauthorized Access Block (User B trying to access User A's payment)
    const attackerCustomerId = new mongoose.Types.ObjectId();
    req = { params: { bookingId: booking._id.toString() }, user: { id: attackerCustomerId.toString(), role: "user" } };
    res = mockRes();
    await getBookingPayment(req, res);
    if (res.statusCode === 403 && res.body.success === false) {
      logAuditStep(14, "Unauthorized Receipt Access Protection", "PASS", "Blocked unauthorized user from viewing payment details");
    } else {
      logAuditStep(14, "Unauthorized Receipt Access Protection", "FAIL", "Unauthorized user accessed payment receipt!");
    }

    // AUDIT SECTION 4: Vendor Accounting Audit
    console.log("\n--- AUDIT SECTION 4: Vendor Accounting View ---");
    req = { params: { bookingId: booking._id.toString() }, user: { id: testVendorId.toString(), role: "vendor" } };
    res = mockRes();
    await getBookingPayment(req, res);
    const vendorView = res.body;
    if (
      vendorView.success &&
      vendorView.booking.totalAmount === 15000 &&
      vendorView.booking.advanceAmount === 1000 &&
      vendorView.booking.remainingAmount === 14000
    ) {
      logAuditStep(15, "Vendor Accounting View", "PASS", "Vendor sees Online Advance ₹1,000 and Offline Remaining ₹14,000");
    } else {
      logAuditStep(15, "Vendor Accounting View", "FAIL", "Vendor accounting view mismatch");
    }

    // Clean up test documents
    await Booking.findByIdAndDelete(booking._id);
    await Service.findByIdAndDelete(testServiceId);
    await Payment.deleteMany({ booking: booking._id });

    console.log("\n=======================================================");
    console.log("SUMMARY REPORT OF PAYMENT INTEGRATION AUDIT:");
    console.log("=======================================================");
    auditResults.forEach((r) => {
      console.log(`[${r.status === "PASS" ? "✓" : r.status === "WARN" ? "⚠️" : "❌"}] Step ${r.stepNo}: ${r.name} -> ${r.status}`);
    });
    console.log("=======================================================\n");

  } catch (err) {
    console.error("❌ Real Payment Audit Execution Error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

runRealPaymentAudit();
