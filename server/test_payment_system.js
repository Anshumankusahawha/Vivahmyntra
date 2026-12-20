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

const runPaymentTests = async () => {
  console.log("=== Starting Vivah Payment System Security & Verification Tests ===");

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

    // Test 1: Configurable Advance Calculation
    console.log("\n--- Test 1: Configurable Advance Calculation ---");
    const test1 = calculatePaymentBreakdown(15000);
    console.log("₹15,000 Service Breakdown:", test1);
    if (test1.totalAmount !== 15000 || test1.advanceAmount !== 1000 || test1.remainingAmount !== 14000) {
      throw new Error("Test 1 Failed: Breakdown calculation mismatch for ₹15,000");
    }

    const test2 = calculatePaymentBreakdown(25000);
    console.log("₹25,000 Service Breakdown:", test2);
    if (test2.totalAmount !== 25000 || test2.advanceAmount !== 1000 || test2.remainingAmount !== 24000) {
      throw new Error("Test 1 Failed: Breakdown calculation mismatch for ₹25,000");
    }
    console.log("✓ Test 1 Passed: Server advance payment calculation verified (Advance = ₹1,000).");

    // Test 2: Verify Business UPI ID & Config Variables
    console.log("\n--- Test 2: Business UPI ID & Environment Variables ---");
    const upiId = getBusinessUpiId();
    console.log("Configured Business UPI ID:", upiId);
    if (upiId !== "6307662190@pthdfc") {
      throw new Error("Test 2 Failed: Business UPI ID mismatch");
    }
    console.log("✓ Test 2 Passed: Business UPI ID is configured as 6307662190@pthdfc.");

    // Setup Test DB Documents
    const customerId = new mongoose.Types.ObjectId();
    const vendorId = new mongoose.Types.ObjectId();
    const serviceId = new mongoose.Types.ObjectId();

    const testService = await Service.create({
      _id: serviceId,
      title: "Royal Marriage Catering & DJ",
      price: 15000,
      category: "Catering",
      vendor: vendorId,
      city: "Indore",
    });

    // Test 3: Unaccepted Booking Payment Attempt (Must Be Blocked)
    console.log("\n--- Test 3: Unaccepted Booking Payment Attempt ---");
    const pendingBooking = await Booking.create({
      customer: customerId,
      service: serviceId,
      vendor: vendorId,
      customerName: "Rahul Sharma",
      customerEmail: "rahul@example.com",
      customerPhone: "+919876543210",
      eventDate: new Date("2026-12-25"),
      address: "Hotel Rajwada, Indore",
      status: "Pending",
      paymentStatus: "Pending",
      totalAmount: 15000,
    });

    let req = { body: { bookingId: pendingBooking._id.toString() }, user: { id: customerId.toString() } };
    let res = mockRes();
    await createRazorpayOrder(req, res);
    console.log("Pending Booking Payment Order Response:", res.statusCode, res.body);
    if (res.statusCode !== 400 || res.body.success !== false) {
      throw new Error("Test 3 Failed: Payment allowed on Pending booking!");
    }
    console.log("✓ Test 3 Passed: Payment request blocked for Pending booking.");

    // Test 4: Accepted Booking Order Creation (Server Calculates Advance)
    console.log("\n--- Test 4: Accepted Booking Order Creation ---");
    pendingBooking.status = "Accepted";
    await pendingBooking.save();

    req = { body: { bookingId: pendingBooking._id.toString() }, user: { id: customerId.toString() } };
    res = mockRes();
    await createRazorpayOrder(req, res);
    console.log("Accepted Booking Order Response:", res.body);
    if (!res.body.success || !res.body.order) {
      throw new Error("Test 4 Failed: Could not create order for Accepted booking");
    }
    const orderData = res.body.order;
    if (orderData.totalAmount !== 15000 || orderData.advanceAmount !== 1000 || orderData.remainingAmount !== 14000) {
      throw new Error("Test 4 Failed: Order amount payload mismatch");
    }
    console.log("✓ Test 4 Passed: Server created order with Total ₹15,000, Advance ₹1,000, Remaining ₹14,000.");

    // Test 5: Invalid Signature Verification Attempt (Must Be Blocked)
    console.log("\n--- Test 5: Invalid Signature Verification ---");
    req = {
      body: {
        razorpay_order_id: orderData.id,
        razorpay_payment_id: "pay_invalid_123",
        razorpay_signature: "invalid_fake_signature_hash",
        paymentId: orderData.paymentId,
        bookingId: pendingBooking._id.toString(),
        isDemoMode: false,
      },
    };
    res = mockRes();
    await verifyPayment(req, res);
    console.log("Invalid Signature Verification Response:", res.statusCode, res.body);
    if (res.statusCode !== 400 || res.body.success !== false) {
      throw new Error("Test 5 Failed: Invalid signature was accepted!");
    }
    console.log("✓ Test 5 Passed: Invalid signature rejected with 400 Bad Request.");

    // Test 6: Valid Payment Verification
    console.log("\n--- Test 6: Valid Payment Verification ---");
    const secret = process.env.RAZORPAY_KEY_SECRET || "vivah_demo_secret_2026";
    const validPaymentId = `pay_test_${Date.now()}`;
    const signatureBody = orderData.id + "|" + validPaymentId;
    const validSignature = crypto.createHmac("sha256", secret.trim()).update(signatureBody).digest("hex");

    req = {
      body: {
        razorpay_order_id: orderData.id,
        razorpay_payment_id: validPaymentId,
        razorpay_signature: validSignature,
        paymentId: orderData.paymentId,
        bookingId: pendingBooking._id.toString(),
        isDemoMode: false,
      },
    };
    res = mockRes();
    await verifyPayment(req, res);
    console.log("Valid Verification Response:", res.body);
    if (!res.body.success || res.body.payment.status !== "Paid") {
      throw new Error("Test 6 Failed: Valid payment verification failed");
    }

    const updatedBooking = await Booking.findById(pendingBooking._id);
    if (updatedBooking.paymentStatus !== "Paid" || !updatedBooking.advancePaid || updatedBooking.advanceAmount !== 1000) {
      throw new Error("Test 6 Failed: Booking record was not updated correctly after payment verification");
    }
    console.log("✓ Test 6 Passed: Valid payment verified and recorded. Booking paymentStatus='Paid', Advance Paid=₹1,000, Remaining=₹14,000.");

    // Test 7: Duplicate Payment Verification (Idempotent Handling)
    console.log("\n--- Test 7: Duplicate Payment Verification (Idempotence) ---");
    res = mockRes();
    await verifyPayment(req, res);
    console.log("Duplicate Verification Response:", res.body);
    if (!res.body.success) {
      throw new Error("Test 7 Failed: Idempotent duplicate verification failed");
    }
    console.log("✓ Test 7 Passed: Duplicate payment verification handled idempotently.");

    // Test 8: Get Booking Payment & Receipt Access
    console.log("\n--- Test 8: Get Payment & Receipt Access Control ---");
    req = { params: { bookingId: pendingBooking._id.toString() }, user: { id: customerId.toString(), role: "user" } };
    res = mockRes();
    await getBookingPayment(req, res);
    console.log("Receipt & Payment Payload:", res.body);
    if (!res.body.success || !res.body.payment || res.body.booking.paymentStatus !== "Paid") {
      throw new Error("Test 8 Failed: Receipt payload access failed");
    }
    console.log("✓ Test 8 Passed: Receipt payload unlocked and verified.");

    // Clean up test documents
    await Booking.findByIdAndDelete(pendingBooking._id);
    await Service.findByIdAndDelete(serviceId);
    await Payment.deleteMany({ booking: pendingBooking._id });

    console.log("\n=======================================================");
    console.log("🎉 ALL 8 PAYMENT SECURITY & VERIFICATION TESTS PASSED!");
    console.log("=======================================================\n");

  } catch (err) {
    console.error("❌ Payment Test Suite Error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

runPaymentTests();
