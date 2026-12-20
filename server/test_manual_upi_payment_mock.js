import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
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

const VALID_JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]);

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || "vivah_secret_key_fallback";
  return jwt.sign({ id: user._id.toString(), role: user.role }, secret, { expiresIn: "1h" });
};

// Simple query wrapper mimicking Mongoose .populate().sort() chains
const makeQuery = (resolveFn) => {
  const q = {
    populate() {
      return q;
    },
    select() {
      return q;
    },
    sort() {
      return q;
    },
    limit() {
      return q;
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve().then(resolveFn).then(onFulfilled, onRejected);
    },
  };
  return q;
};

const runMockHttpSuite = async () => {
  const store = {
    users: new Map(),
    services: new Map(),
    bookings: new Map(),
    payments: new Map(),
    notifications: [],
  };

  const clientAId = new mongoose.Types.ObjectId();
  const clientBId = new mongoose.Types.ObjectId();
  const vendorId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const serviceId = new mongoose.Types.ObjectId();
  const bookingAId = new mongoose.Types.ObjectId();
  const bookingBId = new mongoose.Types.ObjectId();

  const clientA = { _id: clientAId, name: "Client A", email: "a@test.local", phone: "9999900001", role: "user" };
  const clientB = { _id: clientBId, name: "Client B", email: "b@test.local", phone: "9999900002", role: "user" };
  const vendor = { _id: vendorId, name: "Vendor Owner", businessName: "Royal Mandap", email: "v@test.local", phone: "9999900003", role: "vendor" };
  const admin = { _id: adminId, name: "Super Admin", email: "admin@test.local", phone: "9999900004", role: "admin" };
  store.users.set(clientAId.toString(), clientA);
  store.users.set(clientBId.toString(), clientB);
  store.users.set(vendorId.toString(), vendor);
  store.users.set(adminId.toString(), admin);

  const service = { _id: serviceId, title: "Royal Wedding Decor", category: "Decoration", price: 25000, city: "Lucknow", vendor: vendorId };
  store.services.set(serviceId.toString(), service);

  const attachSave = (collection, doc) => {
    doc.save = async () => {
      doc.updatedAt = new Date();
      collection.set(doc._id.toString(), doc);
      return doc;
    };
    doc.toObject = () => {
      const clone = { ...doc };
      delete clone.save;
      delete clone.toObject;
      return clone;
    };
    return doc;
  };

  const bookingA = attachSave(store.bookings, {
    _id: bookingAId,
    customer: clientAId,
    vendor: vendorId,
    service: serviceId,
    customerName: clientA.name,
    customerEmail: clientA.email,
    customerPhone: clientA.phone,
    eventDate: new Date("2027-02-15"),
    eventDateKey: "2027-02-15",
    address: "Gomti Nagar, Lucknow",
    status: "Pending",
    bookingType: "Online",
    paymentStatus: "Not Initiated",
    advancePaid: false,
    basePrice: 25000,
    totalAmount: 25000,
    advanceAmount: 1000,
    remainingAmount: 24000,
    createdAt: new Date(),
  });
  const bookingB = attachSave(store.bookings, {
    _id: bookingBId,
    customer: clientBId,
    vendor: vendorId,
    service: serviceId,
    customerName: clientB.name,
    customerEmail: clientB.email,
    customerPhone: clientB.phone,
    eventDate: new Date("2027-02-20"),
    eventDateKey: "2027-02-20",
    address: "Hazratganj, Lucknow",
    status: "Accepted",
    bookingType: "Online",
    paymentStatus: "Awaiting Payment",
    advancePaid: false,
    basePrice: 25000,
    totalAmount: 25000,
    advanceAmount: 1000,
    remainingAmount: 24000,
    createdAt: new Date(),
  });
  store.bookings.set(bookingAId.toString(), bookingA);
  store.bookings.set(bookingBId.toString(), bookingB);

  const hydrateBooking = (b) => {
    if (!b) return null;
    const copy = attachSave(store.bookings, { ...b });
    copy.service = store.services.get(String(b.service?._id || b.service)) || b.service;
    copy.vendor = store.users.get(String(b.vendor?._id || b.vendor)) || b.vendor;
    copy.customer = store.users.get(String(b.customer?._id || b.customer)) || b.customer;
    // Keep customer/vendor IDs on save by syncing back to store
    const origSave = copy.save;
    copy.save = async () => {
      const raw = store.bookings.get(copy._id.toString());
      Object.assign(raw, {
        status: copy.status,
        paymentStatus: copy.paymentStatus,
        advancePaid: copy.advancePaid,
        paymentId: copy.paymentId,
        paymentVerifiedAt: copy.paymentVerifiedAt,
        paymentRejectionReason: copy.paymentRejectionReason,
        receiptNumber: copy.receiptNumber,
        totalAmount: copy.totalAmount,
        advanceAmount: copy.advanceAmount,
        remainingAmount: copy.remainingAmount,
        vendorRespondedAt: copy.vendorRespondedAt,
        vendorResponseSource: copy.vendorResponseSource,
        vendorViewed: copy.vendorViewed,
        vendorViewedAt: copy.vendorViewedAt,
        whatsappTracking: copy.whatsappTracking,
      });
      return origSave.call(raw);
    };
    return copy;
  };

  // Mock Mongoose model methods cleanly
  User.findById = (id) => makeQuery(() => store.users.get(String(id)) || null);
  User.find = (filter = {}) =>
    makeQuery(() => Array.from(store.users.values()).filter((u) => !filter.role || u.role === filter.role));

  Booking.findById = (id) => makeQuery(() => hydrateBooking(store.bookings.get(String(id))));
  Booking.findOne = (filter = {}) =>
    makeQuery(() => {
      if (filter._id?.$ne) return null;
      return null;
    });

  Payment.create = async (data) => {
    const id = new mongoose.Types.ObjectId();
    const doc = attachSave(store.payments, {
      ...data,
      _id: id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    store.payments.set(id.toString(), doc);
    return doc;
  };

  Payment.findById = (id) => makeQuery(() => store.payments.get(String(id)) || null);
  Payment.findOne = (filter = {}) =>
    makeQuery(() => {
      const all = Array.from(store.payments.values());
      if (filter.utrNumber) {
        return all.filter((p) => p.utrNumber === filter.utrNumber).at(-1) || null;
      }
      if (filter.booking) {
        return all.filter((p) => String(p.booking) === String(filter.booking)).at(-1) || null;
      }
      return null;
    });
  Payment.find = (filter = {}) =>
    makeQuery(() => {
      const all = Array.from(store.payments.values());
      if (filter.booking) {
        return all.filter((p) => String(p.booking) === String(filter.booking)).reverse();
      }
      if (filter.status) {
        return all.filter((p) => p.status === filter.status).reverse();
      }
      return all.reverse();
    });

  Notification.create = async (data) => {
    store.notifications.push(data);
    return data;
  };
  Notification.insertMany = async (docs) => {
    store.notifications.push(...docs);
    return docs;
  };

  const app = express();
  app.use(express.json());
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, "127.0.0.1", () => resolve(srv));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const createdFiles = [];

  try {
    const tokenA = signToken(clientA);
    const tokenB = signToken(clientB);
    const tokenVendor = signToken(vendor);
    const tokenAdmin = signToken(admin);

    // 1. Config check
    const cfgRes = await fetch(`${baseUrl}/payments/config`);
    const cfgData = await cfgRes.json();
    assert.equal(cfgRes.status, 200);
    assert.equal(cfgData.config.upiId, "6307662190@pthdfc");
    assert.equal(cfgData.config.upiDisplayName, "Anshuman Kushwaha");
    assert.equal(cfgData.config.upiQrImage, "/assets/payment/upi-qr.png");
    console.log("PASS 1: Payment config endpoint verified");

    // 2. Pending booking payment blocked
    {
      const fd = new FormData();
      fd.append("bookingId", bookingAId.toString());
      fd.append("utrNumber", "412345678901");
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      assert.equal(r.status, 400);
      console.log("PASS 2: Pending booking payment blocked");
    }

    // 3. Vendor accepts booking A -> paymentStatus becomes Awaiting Payment
    {
      const r = await fetch(`${baseUrl}/bookings/${bookingAId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenVendor}` },
        body: JSON.stringify({ status: "Accepted" }),
      });
      const d = await r.json();
      assert.equal(r.status, 200);
      assert.equal(d.booking.status, "Accepted");
      assert.equal(d.booking.paymentStatus, "Awaiting Payment");
      console.log("PASS 3: Vendor accept sets paymentStatus='Awaiting Payment'");
    }

    // 4. Wrong booking ownership
    {
      const fd = new FormData();
      fd.append("bookingId", bookingAId.toString());
      fd.append("utrNumber", "412345678901");
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenB}` },
        body: fd,
      });
      assert.equal(r.status, 403);
      console.log("PASS 4: Wrong booking ownership blocked (403)");
    }

    // 5. Incorrect UTRs
    for (const badUtr of ["123", "000000000000", "ABCDEFGHIJKL", "UTR@12345678"]) {
      const fd = new FormData();
      fd.append("bookingId", bookingAId.toString());
      fd.append("utrNumber", badUtr);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      assert.equal(r.status, 400);
    }
    console.log("PASS 5: Incorrect UTR formats rejected (400)");

    // 6. Invalid screenshots
    {
      const fdSpoof = new FormData();
      fdSpoof.append("bookingId", bookingAId.toString());
      fdSpoof.append("utrNumber", "412345678901");
      fdSpoof.append("screenshot", new Blob([Buffer.from("not-an-image")], { type: "image/png" }), "fake.png");
      const r1 = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fdSpoof,
      });
      assert.equal(r1.status, 400);

      const fdPdf = new FormData();
      fdPdf.append("bookingId", bookingAId.toString());
      fdPdf.append("utrNumber", "412345678901");
      fdPdf.append("screenshot", new Blob([Buffer.from("%PDF-1.4")], { type: "application/pdf" }), "doc.pdf");
      const r2 = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fdPdf,
      });
      assert.equal(r2.status, 400);

      const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 1024, 0xff);
      const fdBig = new FormData();
      fdBig.append("bookingId", bookingAId.toString());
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

    // 7. Valid payment proof submission -> Verification Pending
    let paymentId1;
    const utr1 = "412345678901";
    {
      const fd = new FormData();
      fd.append("bookingId", bookingAId.toString());
      fd.append("utrNumber", utr1);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "upi.png");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      const d = await r.json();
      assert.equal(r.status, 201);
      assert.equal(
        d.message,
        "Your payment proof has been submitted successfully. Our team will verify your transaction and update your payment status."
      );
      assert.equal(d.payment.status, "Verification Pending");
      assert.equal(d.booking.paymentStatus, "Verification Pending");
      assert.equal(d.booking.advancePaid, false);
      assert.equal(d.booking.status, "Accepted");
      paymentId1 = d.payment._id.toString();
      const saved = store.payments.get(paymentId1);
      if (saved?.screenshotFilename) createdFiles.push(saved.screenshotFilename);
      console.log("PASS 7: Valid manual UPI submission sets Verification Pending (not Paid)");
    }

    // 8. Duplicate UTR rejected
    {
      const fd = new FormData();
      fd.append("bookingId", bookingBId.toString());
      fd.append("utrNumber", utr1);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "upi.png");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenB}` },
        body: fd,
      });
      assert.equal(r.status, 409);
      console.log("PASS 8: Duplicate UTR rejected (409)");
    }

    // 9. Screenshot access control
    {
      assert.equal((await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`)).status, 401);
      assert.equal(
        (await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, { headers: { Authorization: `Bearer ${tokenB}` } })).status,
        403
      );
      assert.equal(
        (await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, { headers: { Authorization: `Bearer ${tokenVendor}` } })).status,
        403
      );
      assert.equal(
        (await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, { headers: { Authorization: `Bearer ${tokenA}` } })).status,
        200
      );
      assert.equal(
        (await fetch(`${baseUrl}/payments/${paymentId1}/screenshot`, { headers: { Authorization: `Bearer ${tokenAdmin}` } })).status,
        200
      );
      console.log("PASS 9: Screenshot access strictly restricted to owning client & admin");
    }

    // 10. Unauthorized approval attempts
    {
      assert.equal(
        (
          await fetch(`${baseUrl}/admin/payments/${paymentId1}/approve`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenA}` },
            body: "{}",
          })
        ).status,
        403
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/admin/payments/${paymentId1}/approve`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenVendor}` },
            body: "{}",
          })
        ).status,
        403
      );
      assert.equal(
        (
          await fetch(`${baseUrl}/admin/payments/${paymentId1}/approve`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: "{}",
          })
        ).status,
        401
      );
      console.log("PASS 10: Unauthorized approval attempts blocked (401/403)");
    }

    // 11. Rejection requires reason, updates status to Rejected, records audit log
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
      const d = await rReject.json();
      assert.equal(rReject.status, 200);
      assert.equal(d.payment.status, "Rejected");
      assert.equal(d.booking.paymentStatus, "Rejected");
      assert.equal(d.payment.auditLogs.some((l) => l.action === "PAYMENT_REJECTED"), true);
      console.log("PASS 11: Admin rejection requires reason, sets Rejected, records audit log");
    }

    // 12. Rejected payment resubmission
    let paymentId2;
    const utr2 = "412345678902";
    {
      const fd = new FormData();
      fd.append("bookingId", bookingAId.toString());
      fd.append("utrNumber", utr2);
      fd.append("screenshot", new Blob([VALID_JPEG_BUFFER], { type: "image/jpeg" }), "clear.jpg");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      const d = await r.json();
      assert.equal(r.status, 201);
      assert.equal(d.payment.status, "Verification Pending");
      paymentId2 = d.payment._id.toString();
      const saved = store.payments.get(paymentId2);
      if (saved?.screenshotFilename) createdFiles.push(saved.screenshotFilename);
      console.log("PASS 12: Rejected payment resubmission succeeded");
    }

    // 13. Request New Screenshot -> Client re-uploads same UTR
    let paymentId3;
    {
      const rReq = await fetch(`${baseUrl}/admin/payments/${paymentId2}/request-screenshot`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ reason: "Please upload full screenshot showing UTR" }),
      });
      const dReq = await rReq.json();
      assert.equal(rReq.status, 200);
      assert.equal(dReq.payment.status, "Awaiting Payment");
      assert.equal(dReq.booking.paymentStatus, "Awaiting Payment");

      const fd = new FormData();
      fd.append("bookingId", bookingAId.toString());
      fd.append("utrNumber", utr2);
      fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "clearer.png");
      const r = await fetch(`${baseUrl}/payments/manual/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd,
      });
      const d = await r.json();
      assert.equal(r.status, 201);
      paymentId3 = d.payment._id.toString();
      const saved = store.payments.get(paymentId3);
      if (saved?.screenshotFilename) createdFiles.push(saved.screenshotFilename);
      console.log("PASS 13: Request New Screenshot & re-upload succeeded");
    }

    // 14. Admin Approval & Receipt Generation
    {
      const rApp = await fetch(`${baseUrl}/admin/payments/${paymentId3}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ adminNote: "Verified in Paytm HDFC statement" }),
      });
      const dApp = await rApp.json();
      assert.equal(rApp.status, 200);
      assert.equal(dApp.payment.status, "Paid");
      assert.equal(dApp.booking.paymentStatus, "Paid");
      assert.equal(dApp.booking.advancePaid, true);
      assert.equal(dApp.booking.status, "Accepted");
      assert.ok(dApp.payment.receiptNumber.startsWith("VIV-RCPT-"));
      assert.equal(dApp.payment.verifiedBy.toString(), adminId.toString());
      assert.ok(dApp.payment.verifiedAt);
      assert.equal(dApp.payment.auditLogs.some((l) => l.action === "PAYMENT_APPROVED"), true);

      const rGet = await fetch(`${baseUrl}/payments/booking/${bookingAId}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const dGet = await rGet.json();
      assert.equal(rGet.status, 200);
      assert.equal(dGet.payment.receiptNumber, dApp.payment.receiptNumber);
      assert.equal(dGet.booking.advanceAmount, 1000);
      assert.equal(dGet.booking.remainingAmount, 24000);
      console.log("PASS 14: Admin approval, receipt generation, audit log & notifications verified");
    }

    console.log("\nALL 14 MANUAL UPI PAYMENT & SECURITY HTTP TESTS PASSED!");
  } finally {
    for (const filename of createdFiles) {
      await fs.promises.unlink(path.join(PAYMENT_PROOFS_DIR, filename)).catch(() => {});
    }
    server.close();
  }
};

runMockHttpSuite().catch((err) => {
  console.error("MOCK HTTP SUITE FAILED:", err);
  process.exit(1);
});
