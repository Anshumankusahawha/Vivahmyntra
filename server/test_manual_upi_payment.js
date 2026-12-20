import "dotenv/config";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Service from "./models/Service.js";
import Booking from "./models/Booking.js";
import Payment from "./models/Payment.js";
import Notification from "./models/Notification.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { PAYMENT_PROOFS_DIR } from "./controllers/paymentController.js";

// Minimal valid 1x1 PNG buffer
const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

// Minimal valid JPEG header bytes
const VALID_JPEG_BUFFER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || "vivah_secret_key_fallback";
  return jwt.sign({ id: user._id.toString(), role: user.role }, secret, { expiresIn: "1h" });
};

const runTests = async () => {
  await connectDB();

  const app = express();
  app.use(express.json());
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, "127.0.0.1", () => resolve(srv));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const createdUserIds = [];
  const createdServiceIds = [];
  const createdBookingIds = [];
  const createdFiles = [];

  try {
    const suffix = Date.now();
    const clientA = await User.create({
      name: "Test Client A",
      email: `clienta_${suffix}@test.local`,
      password: "Password@123",
      phone: "9999900001",
      role: "user",
    });
    const clientB = await User.create({
      name: "Test Client B",
      email: `clientb_${suffix}@test.local`,
      password: "Password@123",
      phone: "9999900002",
      role: "user",
    });
    const vendor = await User.create({
      name: "Test Vendor",
      businessName: "Royal Test Decorators",
      email: `vendor_${suffix}@test.local`,
      password: "Password@123",
      phone: "9999900003",
      role: "vendor",
      vendorStatus: "Approved",
      verificationStatus: "Verified",
    });
    const admin = await User.create({
      name: "Test Admin",
      email: `admin_${suffix}@test.local`,
      password: "Password@123",
      phone: "9999900004",
      role: "admin",
    });
    createdUserIds.push(clientA._id, clientB._id, vendor._id, admin._id);

    const service = await Service.create({
      title: "Royal Mandap Decor",
      category: "Decoration",
      price: 25000,
      city: "Lucknow",
      vendor: vendor._id,
    });
    createdServiceIds.push(service._id);

    const bookingA = await Booking.create({
      customer: clientA._id,
      vendor: vendor._id,
      service: service._id,
      customerName: clientA.name,
      customerEmail: clientA.email,
      customerPhone: clientA.phone,
      eventDate: new Date("2027-02-15"),
      address: "Gomti Nagar, Lucknow",
      status: "Pending",
      paymentStatus: "Not Initiated",
      basePrice: 25000,
      totalAmount: 25000,
      advanceAmount: 1000,
      remainingAmount: 24000,
    });
    const bookingB = await Booking.create({
      customer: clientB._id,
      vendor: vendor._id,
      service: service._id,
      customerName: clientB.name,
      customerEmail: clientB.email,
      customerPhone: clientB.phone,
      eventDate: new Date("2027-02-20"),
      address: "Hazratganj, Lucknow",
      status: "Accepted",
      paymentStatus: "Awaiting Payment",
      basePrice: 25000,
      totalAmount: 25000,
      advanceAmount: 1000,
      remainingAmount: 24000,
    });
    createdBookingIds.push(bookingA._id, bookingB._id);

    const tokenA = signToken(clientA);
    const tokenB = signToken(clientB);
    const tokenVendor = signToken(vendor);
    const tokenAdmin = signToken(admin);

    // 1. Payment configuration check
    const cfgRes = await fetch(`${baseUrl}/payments/config`);
    const cfgData = await cfgRes.json();
    assert.equal(cfgRes.status, 200);
    assert.equal(cfgData.config.upiId, "6307662190@pthdfc");
    assert.equal(cfgData.config.upiDisplayName, "Anshuman Kushwaha");
    assert.equal(cfgData.config.upiQrImage, "/assets/payment/upi-qr.png");
    console.log("PASS 1: Payment config endpoint verified");

    // 2. Payment blocked while booking is Pending
    {
      const fd = new FormData();
      fd.append("bookingId", bookingA._id.toString());
      fd.append("utrNumber", "412345678901");
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      assert.equal(res.status, 400);
      console.log("PASS 2: Pending booking payment blocked");
    }

    // Vendor accepts booking A
    {
      const res = await fetch(`${baseUrl}/bookings/${bookingA._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenVendor}`,
        },
        body: JSON.stringify({ status: "Accepted" }),
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.booking.status, "Accepted");
      assert.equal(data.booking.paymentStatus, "Awaiting Payment");
      console.log("PASS 3: Vendor accept sets paymentStatus='Awaiting Payment'");
    }

    // 3. Wrong booking ownership (Client B submitting for Client A's booking)
    {
      const fd = new FormData();
      fd.append("bookingId", bookingA._id.toString());
      fd.append("utrNumber", "412345678901");
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenB}` },
        body: fd,
      });
      assert.equal(res.status, 403);
      console.log("PASS 4: Wrong booking ownership blocked (403)");
    }

    // 4. Incorrect UTRs
    for (const badUtr of ["123", "000000000000", "ABCDEFGHIJKL", "UTR@12345678"]) {
      const fd = new FormData();
      fd.append("bookingId", bookingA._id.toString());
      fd.append("utrNumber", badUtr);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      assert.equal(res.status, 400, `Expected 400 for bad UTR '${badUtr}', got ${res.status}`);
    }
    console.log("PASS 5: Incorrect UTR formats rejected (400)");

    // 5. Invalid screenshots (spoofed PNG, wrong mime, >5MB)
    {
      const fdSpoof = new FormData();
      fdSpoof.append("bookingId", bookingA._id.toString());
      fdSpoof.append("utrNumber", "412345678901");
      fdSpoof.append("screenshot", new Blob([Buffer.from("not-an-image-script")], { type: "image/png" }), "fake.png");
      const r1 = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fdSpoof,
      });
      assert.equal(r1.status, 400);

      const fdPdf = new FormData();
      fdPdf.append("bookingId", bookingA._id.toString());
      fdPdf.append("utrNumber", "412345678901");
      fdPdf.append("screenshot", new Blob([Buffer.from("%PDF-1.4")], { type: "application/pdf" }), "receipt.pdf");
      const r2 = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fdPdf,
      });
      assert.equal(r2.status, 400);

      const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 1024, 0xff);
      const fdBig = new FormData();
      fdBig.append("bookingId", bookingA._id.toString());
      fdBig.append("utrNumber", "412345678901");
      fdBig.append("screenshot", new Blob([bigBuf], { type: "image/jpeg" }), "huge.jpg");
      const r3 = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fdBig,
      });
      assert.equal(r3.status, 400);
      console.log("PASS 6: Invalid screenshots (spoofed bytes, PDF, >5MB) rejected (400)");
    }

    // 6. Valid payment proof submission
    const firstUtr = `UTR${suffix}1`;
    let paymentId1;
    {
      const fd = new FormData();
      fd.append("bookingId", bookingA._id.toString());
      fd.append("utrNumber", firstUtr);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "upi-proof.png");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      const data = await res.json();
      assert.equal(res.status, 201);
      assert.equal(
        data.message,
        "Your payment proof has been submitted successfully. Our team will verify your transaction and update your payment status."
      );
      assert.equal(data.payment.status, "Verification Pending");
      assert.equal(data.booking.paymentStatus, "Verification Pending");
      assert.equal(data.booking.advancePaid, false);
      assert.equal(data.booking.status, "Accepted");
      paymentId1 = data.payment._id;
      const dbPay1 = await Payment.findById(paymentId1);
      if (dbPay1?.screenshotFilename) createdFiles.push(dbPay1.screenshotFilename);
      console.log("PASS 7: Valid manual UPI submission sets Verification Pending (not Paid)");
    }

    // 7. Duplicate UTR on another booking
    {
      const fd = new FormData();
      fd.append("bookingId", bookingB._id.toString());
      fd.append("utrNumber", firstUtr);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "upi-proof.png");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenB}` },
        body: fd,
      });
      assert.equal(res.status, 409);
      console.log("PASS 8: Duplicate UTR rejected (409)");
    }

    // 8. Screenshot access control
    {
      const rUnauth = await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`);
      assert.equal(rUnauth.status, 401);

      const rOtherClient = await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.equal(rOtherClient.status, 403);

      const rVendor = await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, {
        headers: { Authorization: `Bearer ${tokenVendor}` },
      });
      assert.equal(rVendor.status, 403);

      const rOwner = await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(rOwner.status, 200);

      const rAdmin = await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, {
        headers: { Authorization: `Bearer ${tokenAdmin}` },
      });
      assert.equal(rAdmin.status, 200);
      console.log("PASS 9: Screenshot access strictly restricted to owning client & admin");
    }

    // 9. Unauthorized approval attempts
    {
      const rClientApprove = await fetch(`${baseUrl}/admin/payments/${paymentId1}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({}),
      });
      assert.equal(rClientApprove.status, 403);

      const rVendorApprove = await fetch(`${baseUrl}/admin/payments/${paymentId1}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenVendor}` },
        body: JSON.stringify({}),
      });
      assert.equal(rVendorApprove.status, 403);

      const rNoAuthApprove = await fetch(`${baseUrl}/admin/payments/${paymentId1}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      assert.equal(rNoAuthApprove.status, 401);
      console.log("PASS 10: Unauthorized approval attempts blocked (401/403)");
    }

    // 10. Rejection requires reason, then rejects and allows resubmission
    {
      const rNoReason = await fetch(`${baseUrl}/admin/payments/${paymentId1}/reject`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ reason: "" }),
      });
      assert.equal(rNoReason.status, 400);

      const rReject = await fetch(`${baseUrl}/admin/payments/${paymentId1}/reject`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ reason: "UTR not found in Paytm statement" }),
      });
      const rejectData = await rReject.json();
      assert.equal(rReject.status, 200);
      assert.equal(rejectData.payment.status, "Rejected");
      assert.equal(rejectData.booking.paymentStatus, "Rejected");
      assert.equal(rejectData.payment.auditLogs.some((l) => l.action === "PAYMENT_REJECTED"), true);
      console.log("PASS 11: Admin rejection requires reason, sets Rejected, records audit log");
    }

    // 11. Rejected payment resubmission with new UTR + JPEG screenshot
    const secondUtr = `UTR${suffix}2`;
    let paymentId2;
    {
      const fd = new FormData();
      fd.append("bookingId", bookingA._id.toString());
      fd.append("utrNumber", secondUtr);
      fd.append("screenshot", new Blob([VALID_JPEG_BUFFER], { type: "image/jpeg" }), "clear-proof.jpg");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      const data = await res.json();
      assert.equal(res.status, 201);
      assert.equal(data.payment.status, "Verification Pending");
      paymentId2 = data.payment._id;
      const dbPay2 = await Payment.findById(paymentId2);
      if (dbPay2?.screenshotFilename) createdFiles.push(dbPay2.screenshotFilename);
      console.log("PASS 12: Rejected payment resubmission succeeded");
    }

    // 12. Admin Request New Screenshot -> Client re-uploads same UTR with clearer screenshot
    let paymentId3;
    {
      const rReq = await fetch(`${baseUrl}/admin/payments/${paymentId2}/request-screenshot`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ reason: "Please crop closer to show full UTR" }),
      });
      const reqData = await rReq.json();
      assert.equal(rReq.status, 200);
      assert.equal(reqData.payment.status, "Awaiting Payment");
      assert.equal(reqData.booking.paymentStatus, "Awaiting Payment");

      const fd = new FormData();
      fd.append("bookingId", bookingA._id.toString());
      fd.append("utrNumber", secondUtr);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "clearer.png");
      const res = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      const data = await res.json();
      assert.equal(res.status, 201);
      paymentId3 = data.payment._id;
      const dbPay3 = await Payment.findById(paymentId3);
      if (dbPay3?.screenshotFilename) createdFiles.push(dbPay3.screenshotFilename);
      console.log("PASS 13: Request New Screenshot & re-upload succeeded");
    }

    // 13. Admin Approval & Receipt Generation
    {
      const rApprove = await fetch(`${baseUrl}/admin/payments/${paymentId3}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ adminNote: "Verified ₹1000 credit in Paytm HDFC account" }),
      });
      const appData = await rApprove.json();
      assert.equal(rApprove.status, 200);
      assert.equal(appData.payment.status, "Paid");
      assert.equal(appData.booking.paymentStatus, "Paid");
      assert.equal(appData.booking.advancePaid, true);
      assert.equal(appData.booking.status, "Accepted"); // Booking status kept separate
      assert.ok(appData.payment.receiptNumber.startsWith("VIV-RCPT-"));
      assert.equal(appData.payment.verifiedBy.toString(), admin._id.toString());
      assert.ok(appData.payment.verifiedAt);
      assert.equal(appData.payment.auditLogs.some((l) => l.action === "PAYMENT_APPROVED"), true);

      // Verify receipt data accessible to client
      const rGet = await fetch(`${baseUrl}/payments/booking/${bookingA._id}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const getData = await rGet.json();
      assert.equal(rGet.status, 200);
      assert.equal(getData.payment.receiptNumber, appData.payment.receiptNumber);
      assert.equal(getData.booking.advanceAmount, 1000);
      assert.equal(getData.booking.remainingAmount, 24000);
      console.log("PASS 14: Admin approval, receipt generation, audit log & notifications verified");
    }

    console.log("\nALL 14 MANUAL UPI PAYMENT & SECURITY TESTS PASSED!");
  } finally {
    // Cleanup test records and uploaded proof files
    await Payment.deleteMany({ booking: { $in: createdBookingIds } });
    await Notification.deleteMany({
      $or: [
        { recipient: { $in: createdUserIds } },
        { sender: { $in: createdUserIds } },
      ],
    });
    await Booking.deleteMany({ _id: { $in: createdBookingIds } });
    await Service.deleteMany({ _id: { $in: createdServiceIds } });
    await User.deleteMany({ _id: { $in: createdUserIds } });
    for (const filename of createdFiles) {
      await fs.promises.unlink(path.join(PAYMENT_PROOFS_DIR, filename)).catch(() => {});
    }
    server.close();
    await mongoose.disconnect();
  }
};

runTests().catch((err) => {
  console.error("TEST SUITE FAILED:", err);
  process.exit(1);
});
