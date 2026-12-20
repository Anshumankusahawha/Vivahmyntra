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
import Coupon from "./models/Coupon.js";
import CouponRedemption from "./models/CouponRedemption.js";
import couponRoutes from "./routes/couponRoutes.js";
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

const ACTIVE_STATUSES = new Set(["RESERVED", "VERIFICATION_PENDING", "REDEEMED"]);

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || "vivah_secret_key_fallback";
  return jwt.sign({ id: user._id.toString(), role: user.role }, secret, { expiresIn: "1h" });
};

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

const matchesFilter = (doc, filter = {}) => {
  if (!doc) return false;
  for (const [key, val] of Object.entries(filter)) {
    if (key === "$or") {
      if (!val.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === "$and") {
      if (!val.every((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    const docVal = doc[key];
    const docStr = docVal?._id ? String(docVal._id) : docVal !== undefined && docVal !== null ? String(docVal) : null;

    if (val && typeof val === "object" && !(val instanceof Date) && !Array.isArray(val) && !(val instanceof mongoose.Types.ObjectId)) {
      if ("$in" in val) {
        const list = val.$in.map((x) => String(x));
        if (docStr === null || !list.includes(docStr)) return false;
        continue;
      }
      if ("$nin" in val) {
        const list = val.$nin.map((x) => String(x));
        if (docStr !== null && list.includes(docStr)) return false;
        continue;
      }
      if ("$ne" in val) {
        if (val.$ne === true && docVal === true) return false;
        if (val.$ne !== true && docStr === String(val.$ne)) return false;
        continue;
      }
      if ("$lte" in val) {
        if (!docVal || new Date(docVal).getTime() > new Date(val.$lte).getTime()) return false;
        continue;
      }
    }
    if (docStr !== String(val)) return false;
  }
  return true;
};

const applyUpdate = (doc, update = {}) => {
  if (update.$set) {
    Object.assign(doc, update.$set);
  }
  if (update.$push) {
    for (const [k, v] of Object.entries(update.$push)) {
      if (!Array.isArray(doc[k])) doc[k] = [];
      doc[k].push(v);
    }
  }
  doc.updatedAt = new Date();
  return doc;
};

const runCouponTestSuite = async () => {
  // Ensure test environment uses deterministic default advance >= 1000
  process.env.ADVANCE_PAYMENT_AMOUNT = "1000";

  const createdFiles = [];
  const store = {
    users: new Map(),
    services: new Map(),
    bookings: new Map(),
    payments: new Map(),
    coupons: new Map(),
    redemptions: new Map(),
    notifications: [],
  };

  const attachSave = (collection, doc) => {
    doc.save = async () => {
      doc.updatedAt = new Date();
      collection.set(String(doc._id), doc);
      return doc;
    };
    doc.populate = async () => hydrateBooking(doc);
    doc.toObject = () => {
      const clone = { ...doc };
      delete clone.save;
      delete clone.toObject;
      delete clone.populate;
      return clone;
    };
    return doc;
  };

  const hydrateBooking = (b) => {
    if (!b) return null;
    const svc = store.services.get(String(b.service?._id || b.service));
    const vnd = store.users.get(String(b.vendor?._id || b.vendor));
    const cst = store.users.get(String(b.customer?._id || b.customer));
    const copy = Object.assign(Object.create(Object.getPrototypeOf(b)), b);
    copy.service = svc ? { ...svc } : b.service;
    copy.vendor = vnd ? { _id: vnd._id, name: vnd.name, businessName: vnd.businessName, email: vnd.email, phone: vnd.phone } : b.vendor;
    copy.customer = cst ? { _id: cst._id, name: cst.name, email: cst.email, phone: cst.phone } : b.customer;
    copy.save = async () => {
      b.status = copy.status;
      b.paymentStatus = copy.paymentStatus;
      b.advancePaid = copy.advancePaid;
      b.totalAmount = copy.totalAmount;
      b.originalAdvanceAmount = copy.originalAdvanceAmount;
      b.advanceAmount = copy.advanceAmount;
      b.remainingAmount = copy.remainingAmount;
      b.couponCode = copy.couponCode;
      b.couponDiscount = copy.couponDiscount;
      b.couponStatus = copy.couponStatus;
      b.couponRedemption = copy.couponRedemption;
      b.couponExpiresAt = copy.couponExpiresAt;
      b.paymentId = copy.paymentId;
      b.paymentVerifiedAt = copy.paymentVerifiedAt;
      b.paymentRejectionReason = copy.paymentRejectionReason;
      b.receiptNumber = copy.receiptNumber;
      b.whatsappTracking = copy.whatsappTracking;
      b.updatedAt = new Date();
      store.bookings.set(String(b._id), b);
      return b;
    };
    copy.populate = async () => copy;
    return copy;
  };

  // Seed users
  const admin = { _id: new mongoose.Types.ObjectId(), name: "Super Admin", email: "admin@vivah.test", phone: "9000000000", role: "admin" };
  const vendor = { _id: new mongoose.Types.ObjectId(), name: "Royal Vendor", businessName: "Royal Events", email: "vendor@vivah.test", phone: "9000000001", role: "vendor" };
  const custNew1 = { _id: new mongoose.Types.ObjectId(), name: "New Customer 1", email: "new1@vivah.test", phone: "9000000011", role: "user" };
  const custNew2 = { _id: new mongoose.Types.ObjectId(), name: "New Customer 2", email: "new2@vivah.test", phone: "9000000012", role: "user" };
  const custNew3 = { _id: new mongoose.Types.ObjectId(), name: "New Customer 3", email: "new3@vivah.test", phone: "9000000013", role: "user" };
  const custExisting = { _id: new mongoose.Types.ObjectId(), name: "Existing Customer", email: "old@vivah.test", phone: "9000000014", role: "user" };
  const custRace = { _id: new mongoose.Types.ObjectId(), name: "Race Customer", email: "race@vivah.test", phone: "9000000015", role: "user" };
  const custNoCoupon = { _id: new mongoose.Types.ObjectId(), name: "Regular Customer", email: "reg@vivah.test", phone: "9000000016", role: "user" };
  const custIndep = { _id: new mongoose.Types.ObjectId(), name: "Independent Customer", email: "indep@vivah.test", phone: "9000000017", role: "user" };

  for (const u of [admin, vendor, custNew1, custNew2, custNew3, custExisting, custRace, custNoCoupon, custIndep]) {
    store.users.set(String(u._id), u);
  }

  // Seed coupon VIVAH2027
  const vivahCoupon = {
    _id: new mongoose.Types.ObjectId(),
    code: "VIVAH2027",
    description: "First-time customer ₹100 off advance > ₹200",
    discountType: "FIXED",
    discountAmount: 100,
    minAdvanceAmount: 200,
    minAdvanceExclusive: true,
    firstTimeOnly: true,
    usageLimitPerCustomer: 1,
    reservationTtlMinutes: 30,
    appliesTo: "ADVANCE_ONLY",
    isActive: true,
    validFrom: null,
    validUntil: null,
  };
  store.coupons.set("VIVAH2027", vivahCoupon);

  // Helper to seed service & accepted booking
  const makeBooking = ({ customer, price, totalAmount = null, status = "Accepted", paymentStatus = "Awaiting Payment", advancePaid = false }) => {
    const svc = { _id: new mongoose.Types.ObjectId(), title: `Service ₹${price}`, category: "Decor", price, city: "Lucknow", vendor: vendor._id };
    store.services.set(String(svc._id), svc);
    const total = totalAmount ?? price;
    const origAdv = Math.min(total, 1000);
    const b = attachSave(store.bookings, {
      _id: new mongoose.Types.ObjectId(),
      customer: customer._id,
      vendor: vendor._id,
      service: svc._id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      eventDate: new Date("2027-03-10"),
      eventDateKey: "2027-03-10",
      address: "Lucknow Venue",
      status,
      bookingType: "Online",
      paymentStatus,
      advancePaid,
      basePrice: total,
      totalAmount: total,
      originalAdvanceAmount: origAdv,
      advanceAmount: origAdv,
      remainingAmount: Math.max(0, total - origAdv),
      couponCode: "",
      couponDiscount: 0,
      couponStatus: "None",
      couponRedemption: null,
      couponExpiresAt: null,
      paymentId: "",
      receiptNumber: "",
      createdAt: new Date(),
    });
    store.bookings.set(String(b._id), b);
    return b;
  };

  // Seed mock Mongoose methods
  User.findById = (id) => makeQuery(() => store.users.get(String(id)) || null);
  User.find = (filter = {}) => makeQuery(() => [...store.users.values()].filter((u) => matchesFilter(u, filter)));
  Service.findById = (id) => makeQuery(() => store.services.get(String(id)) || null);
  Notification.create = async (data) => {
    store.notifications.push(data);
    return data;
  };
  Notification.insertMany = async (arr) => {
    store.notifications.push(...arr);
    return arr;
  };

  Booking.findById = (id) => makeQuery(() => hydrateBooking(store.bookings.get(String(id))));
  Booking.findOne = (filter = {}) =>
    makeQuery(() => {
      const found = [...store.bookings.values()].find((b) => matchesFilter(b, filter));
      return hydrateBooking(found);
    });
  Booking.findOneAndUpdate = (filter = {}, update = {}) =>
    makeQuery(() => {
      const found = [...store.bookings.values()].find((b) => matchesFilter(b, filter));
      if (!found) return null;
      applyUpdate(found, update);
      return hydrateBooking(found);
    });

  Payment.create = async (data) => {
    // Enforce partial unique UTR index
    if (
      data.utrNumber &&
      ["Verification Pending", "Paid", "Refund Pending", "Refunded"].includes(data.status)
    ) {
      const dup = [...store.payments.values()].find(
        (p) =>
          p.utrNumber === data.utrNumber &&
          ["Verification Pending", "Paid", "Refund Pending", "Refunded"].includes(p.status)
      );
      if (dup) {
        const err = new Error("Duplicate UTR");
        err.code = 11000;
        throw err;
      }
    }
    const p = attachSave(store.payments, {
      ...data,
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    if (p.screenshotFilename) {
      createdFiles.push(path.join(PAYMENT_PROOFS_DIR, p.screenshotFilename));
    }
    store.payments.set(String(p._id), p);
    return p;
  };
  Payment.findById = (id) => makeQuery(() => store.payments.get(String(id)) || null);
  Payment.findOne = (filter = {}) =>
    makeQuery(() => [...store.payments.values()].find((p) => matchesFilter(p, filter)) || null);
  Payment.find = (filter = {}) =>
    makeQuery(() => [...store.payments.values()].filter((p) => matchesFilter(p, filter)));
  Payment.findOneAndUpdate = (filter = {}, update = {}) =>
    makeQuery(() => {
      const found = [...store.payments.values()].find((p) => matchesFilter(p, filter));
      if (!found) return null;
      applyUpdate(found, update);
      return found;
    });

  Coupon.findOne = (filter = {}) =>
    makeQuery(() => {
      if (filter.code) return store.coupons.get(String(filter.code).toUpperCase()) || null;
      return [...store.coupons.values()].find((c) => matchesFilter(c, filter)) || null;
    });
  Coupon.find = (filter = {}) =>
    makeQuery(() => [...store.coupons.values()].filter((c) => matchesFilter(c, filter)));

  CouponRedemption.create = async (data) => {
    // Enforce DB-level partial unique indexes:
    // 1. (couponCode, customer) active uniqueness
    // 2. (booking, couponCode) active uniqueness
    if (ACTIVE_STATUSES.has(data.status)) {
      const dupCustomer = [...store.redemptions.values()].find(
        (r) =>
          ACTIVE_STATUSES.has(r.status) &&
          r.couponCode === data.couponCode &&
          String(r.customer) === String(data.customer)
      );
      if (dupCustomer) {
        const err = new Error("E11000 duplicate key unique_active_coupon_per_customer");
        err.code = 11000;
        throw err;
      }
      const dupBooking = [...store.redemptions.values()].find(
        (r) =>
          ACTIVE_STATUSES.has(r.status) &&
          r.couponCode === data.couponCode &&
          String(r.booking) === String(data.booking)
      );
      if (dupBooking) {
        const err = new Error("E11000 duplicate key unique_active_coupon_per_booking");
        err.code = 11000;
        throw err;
      }
    }

    const rec = attachSave(store.redemptions, {
      ...data,
      _id: new mongoose.Types.ObjectId(),
      auditLogs: Array.isArray(data.auditLogs) ? [...data.auditLogs] : [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    store.redemptions.set(String(rec._id), rec);
    return rec;
  };
  CouponRedemption.findById = (id) => makeQuery(() => store.redemptions.get(String(id)) || null);
  CouponRedemption.findOne = (filter = {}) =>
    makeQuery(() => [...store.redemptions.values()].find((r) => matchesFilter(r, filter)) || null);
  CouponRedemption.find = (filter = {}) =>
    makeQuery(() =>
      [...store.redemptions.values()]
        .filter((r) => matchesFilter(r, filter))
        .map((r) => ({
          ...r,
          customer: store.users.get(String(r.customer)) || r.customer,
          booking: store.bookings.get(String(r.booking)) || r.booking,
          payment: r.payment ? store.payments.get(String(r.payment)) || r.payment : null,
        }))
    );
  CouponRedemption.findOneAndUpdate = (filter = {}, update = {}) =>
    makeQuery(() => {
      const found = [...store.redemptions.values()].find((r) => matchesFilter(r, filter));
      if (!found) return null;
      applyUpdate(found, update);
      return found;
    });

  // Boot Express app with real routes & middleware
  const app = express();
  app.use(express.json());
  app.use("/api/coupons", couponRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const postJson = async (url, token, body) => {
    const res = await fetch(`${baseUrl}${url}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  };

  const getJson = async (url, token) => {
    const res = await fetch(`${baseUrl}${url}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return { status: res.status, data: await res.json() };
  };

  const putJson = async (url, token, body) => {
    const res = await fetch(`${baseUrl}${url}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  };

  const submitProof = async (token, bookingId, utrNumber, extraFields = {}) => {
    const fd = new FormData();
    fd.append("bookingId", String(bookingId));
    fd.append("utrNumber", utrNumber);
    fd.append("screenshot", new Blob([VALID_PNG_BUFFER], { type: "image/png" }), "proof.png");
    for (const [k, v] of Object.entries(extraFields)) {
      fd.append(k, String(v));
    }
    const res = await fetch(`${baseUrl}/api/payments/manual/submit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    return { status: res.status, data: await res.json() };
  };

  let passed = 0;
  let failed = 0;
  const runCase = async (label, fn) => {
    try {
      await fn();
      passed += 1;
      console.log(`PASS ${passed}: ${label}`);
    } catch (err) {
      failed += 1;
      console.error(`FAIL (${label}):`, err.message);
    }
  };

  const adminToken = signToken(admin);

  try {
    // SCENARIO 1: New customer, advance ₹500 -> accepted, ₹400 payable
    await runCase("Scenario 1: New customer, advance ₹500 -> VIVAH2027 accepted, ₹400 payable", async () => {
      const b = makeBooking({ customer: custNew1, price: 500 });
      const { status, data } = await postJson("/api/coupons/apply", signToken(custNew1), {
        code: "VIVAH2027",
        bookingId: String(b._id),
      });
      assert.equal(status, 200);
      assert.equal(data.success, true);
      assert.equal(data.amounts.originalAdvanceAmount, 500);
      assert.equal(data.amounts.discountAmount, 100);
      assert.equal(data.amounts.finalAdvanceAmount, 400);
      assert.equal(data.amounts.remainingAmount, 0);
      assert.equal(data.booking.couponStatus, "Reserved");
      // Verify remove works before payment
      const rm = await postJson("/api/coupons/remove", signToken(custNew1), { bookingId: String(b._id) });
      assert.equal(rm.status, 200);
      assert.equal(rm.data.amounts.finalAdvanceAmount, 500);
      assert.equal(rm.data.booking.couponCode, "");
    });

    // SCENARIO 2: New customer, advance ₹201 -> accepted, ₹101 payable
    await runCase("Scenario 2: New customer, advance ₹201 -> VIVAH2027 accepted, ₹101 payable", async () => {
      const b = makeBooking({ customer: custNew2, price: 201 });
      const { status, data } = await postJson("/api/coupons/apply", signToken(custNew2), {
        code: "VIVAH2027",
        bookingId: String(b._id),
      });
      assert.equal(status, 200);
      assert.equal(data.amounts.originalAdvanceAmount, 201);
      assert.equal(data.amounts.discountAmount, 100);
      assert.equal(data.amounts.finalAdvanceAmount, 101);
    });

    // SCENARIO 3: New customer, advance ₹200 -> rejected
    await runCase("Scenario 3: New customer, advance ₹200 -> rejected", async () => {
      const b = makeBooking({ customer: custNew3, price: 200 });
      const { status, data } = await postJson("/api/coupons/apply", signToken(custNew3), {
        code: "VIVAH2027",
        bookingId: String(b._id),
      });
      assert.equal(status, 400);
      assert.equal(data.code, "MIN_ADVANCE_NOT_MET");
      assert.match(data.message, /more than.*200/i);
    });

    // SCENARIO 4: Existing customer with previous paid service booking -> rejected
    await runCase("Scenario 4: Existing customer with prior paid booking -> rejected", async () => {
      makeBooking({ customer: custExisting, price: 5000, status: "Completed", paymentStatus: "Paid", advancePaid: true });
      const bNew = makeBooking({ customer: custExisting, price: 5000 });
      const { status, data } = await postJson("/api/coupons/apply", signToken(custExisting), {
        code: "VIVAH2027",
        bookingId: String(bNew._id),
      });
      assert.equal(status, 403);
      assert.equal(data.code, "NOT_FIRST_TIME_CUSTOMER");
    });

    // SCENARIO 5: Invalid coupon -> rejected
    await runCase("Scenario 5: Invalid coupon code -> rejected", async () => {
      const b = makeBooking({ customer: custNew3, price: 500 });
      const { status, data } = await postJson("/api/coupons/apply", signToken(custNew3), {
        code: "FAKECODE999",
        bookingId: String(b._id),
      });
      assert.equal(status, 404);
      assert.equal(data.code, "INVALID_COUPON");
    });

    // SCENARIO 6: Lowercase vivah2027 -> accepted & normalized
    let lcBooking;
    await runCase("Scenario 6: Lowercase 'vivah2027' accepted and normalized to VIVAH2027", async () => {
      lcBooking = makeBooking({ customer: custNew3, price: 10000 });
      const { status, data } = await postJson("/api/coupons/apply", signToken(custNew3), {
        code: "  vivah2027  ",
        bookingId: String(lcBooking._id),
      });
      assert.equal(status, 200);
      assert.equal(data.coupon.code, "VIVAH2027");
      assert.equal(data.amounts.totalAmount, 10000);
      assert.equal(data.amounts.originalAdvanceAmount, 1000);
      assert.equal(data.amounts.discountAmount, 100);
      assert.equal(data.amounts.finalAdvanceAmount, 900);
      // Remaining balance must stay ₹9,000 (10000 - 1000), NOT ₹9,100!
      assert.equal(data.amounts.remainingAmount, 9000);
    });

    // SCENARIO 8: Abandoned reservation expires & is released
    await runCase("Scenario 8: Abandoned coupon reservation expires and restores original advance", async () => {
      const b = makeBooking({ customer: custNew1, price: 500 });
      const ap = await postJson("/api/coupons/apply", signToken(custNew1), { code: "VIVAH2027", bookingId: String(b._id) });
      assert.equal(ap.status, 200);
      // Force expiresAt into the past
      const redId = ap.data.redemption.id;
      store.redemptions.get(redId).expiresAt = new Date(Date.now() - 60_000);

      // Submit proof right after expiry -> must reject 409 and restore booking amounts
      const sub = await submitProof(signToken(custNew1), b._id, "411122223333");
      assert.equal(sub.status, 409);
      assert.equal(sub.data.code, "COUPON_RESERVATION_EXPIRED");
      assert.equal(store.redemptions.get(redId).status, "EXPIRED");
      assert.equal(store.bookings.get(String(b._id)).advanceAmount, 500);
      assert.equal(store.bookings.get(String(b._id)).couponCode, "");
    });

    // SCENARIO 9: Proof submitted (not approved) -> coupon is NOT permanently redeemed
    let pendingPaymentId;
    await runCase("Scenario 9: Proof submitted -> coupon locked as VERIFICATION_PENDING (not redeemed)", async () => {
      const sub = await submitProof(signToken(custNew3), lcBooking._id, "422233334444");
      assert.equal(sub.status, 201);
      pendingPaymentId = sub.data.payment._id;
      assert.equal(sub.data.payment.originalAdvanceAmount, 1000);
      assert.equal(sub.data.payment.couponDiscount, 100);
      assert.equal(sub.data.payment.advanceAmount, 900);
      assert.equal(sub.data.payment.amount, 900);
      assert.equal(sub.data.payment.remainingAmount, 9000);
      assert.equal(sub.data.payment.couponStatus, "Verification Pending");
      const red = store.redemptions.get(String(store.bookings.get(String(lcBooking._id)).couponRedemption));
      assert.equal(red.status, "VERIFICATION_PENDING");
      assert.equal(red.expiresAt, null);
    });

    // SCENARIO 10: Payment rejected by admin -> coupon reservation released
    await runCase("Scenario 10: Admin rejects payment -> coupon reservation released", async () => {
      const rej = await putJson(`/api/admin/payments/${pendingPaymentId}/reject`, adminToken, {
        reason: "Screenshot blurry and UTR unreadable",
      });
      assert.equal(rej.status, 200);
      assert.equal(rej.data.payment.status, "Rejected");
      assert.equal(rej.data.payment.couponStatus, "Released");
      assert.equal(rej.data.booking.advanceAmount, 1000);
      assert.equal(rej.data.booking.couponCode, "");
      const releasedRecs = [...store.redemptions.values()].filter(
        (r) => String(r.customer) === String(custNew3._id) && r.status === "RELEASED"
      );
      assert.equal(releasedRecs.length, 1);
    });

    // SCENARIO 11 + 7: Re-apply after rejection, submit proof, admin approves -> permanently redeemed; second attempt rejected
    await runCase("Scenario 11 & 7: Admin approval permanently redeems; second attempt rejected", async () => {
      // Re-apply VIVAH2027 on same booking
      const ap2 = await postJson("/api/coupons/apply", signToken(custNew3), {
        code: "VIVAH2027",
        bookingId: String(lcBooking._id),
      });
      assert.equal(ap2.status, 200);

      // Submit valid proof
      const sub2 = await submitProof(signToken(custNew3), lcBooking._id, "433344445555");
      assert.equal(sub2.status, 201);
      const payId2 = sub2.data.payment._id;

      // Admin approves
      const appRes = await putJson(`/api/admin/payments/${payId2}/approve`, adminToken, {
        adminNote: "Verified ₹900 received",
      });
      assert.equal(appRes.status, 200);
      assert.equal(appRes.data.payment.status, "Paid");
      assert.equal(appRes.data.payment.couponStatus, "Redeemed");
      assert.equal(appRes.data.booking.couponStatus, "Redeemed");
      assert.equal(appRes.data.booking.originalAdvanceAmount, 1000);
      assert.equal(appRes.data.booking.advanceAmount, 900);
      assert.equal(appRes.data.booking.remainingAmount, 9000);

      // Second attempt on a brand new booking must be rejected (COUPON_ALREADY_USED)
      const secondBooking = makeBooking({ customer: custNew3, price: 2000 });
      const secondAttempt = await postJson("/api/coupons/apply", signToken(custNew3), {
        code: "VIVAH2027",
        bookingId: String(secondBooking._id),
      });
      assert.equal(secondAttempt.status, 409);
      assert.equal(secondAttempt.data.code, "COUPON_ALREADY_USED");
    });

    // SCENARIO 12: Two simultaneous requests from same customer on different bookings -> only one reservation succeeds
    await runCase("Scenario 12: Two simultaneous requests from same customer -> only 1 succeeds", async () => {
      const b1 = makeBooking({ customer: custRace, price: 1000 });
      const b2 = makeBooking({ customer: custRace, price: 1000 });
      const [r1, r2] = await Promise.all([
        postJson("/api/coupons/apply", signToken(custRace), { code: "VIVAH2027", bookingId: String(b1._id) }),
        postJson("/api/coupons/apply", signToken(custRace), { code: "VIVAH2027", bookingId: String(b2._id) }),
      ]);
      const successes = [r1, r2].filter((r) => r.status === 200);
      const conflicts = [r1, r2].filter((r) => r.status === 409);
      assert.equal(successes.length, 1);
      assert.equal(conflicts.length, 1);
    });

    // SCENARIO 13: Different eligible customer can independently use VIVAH2027
    await runCase("Scenario 13: Different eligible customer independently uses VIVAH2027", async () => {
      const b = makeBooking({ customer: custIndep, price: 800 });
      const res = await postJson("/api/coupons/apply", signToken(custIndep), {
        code: "VIVAH2027",
        bookingId: String(b._id),
      });
      assert.equal(res.status, 200);
      assert.equal(res.data.amounts.finalAdvanceAmount, 700);
    });

    // SCENARIO 14: Tampered frontend discount amount rejected on both apply & submit
    await runCase("Scenario 14: Tampered frontend discount/advance amount rejected (400)", async () => {
      const b = makeBooking({ customer: custNew1, price: 500 });
      const rApply = await postJson("/api/coupons/apply", signToken(custNew1), {
        code: "VIVAH2027",
        bookingId: String(b._id),
        discountAmount: 500,
      });
      assert.equal(rApply.status, 400);
      assert.equal(rApply.data.code, "TAMPERED_FIELDS_REJECTED");

      const rSubmit = await submitProof(signToken(custNew1), b._id, "444455556666", {
        couponDiscount: 400,
        advanceAmount: 1,
      });
      assert.equal(rSubmit.status, 400);
      assert.equal(rSubmit.data.code, "TAMPERED_FIELDS_REJECTED");
    });

    // SCENARIO 15: Existing booking without coupon continues working normally
    await runCase("Scenario 15: Booking without coupon works normally", async () => {
      const b = makeBooking({ customer: custNoCoupon, price: 15000 });
      const getRes = await getJson(`/api/payments/booking/${b._id}`, signToken(custNoCoupon));
      assert.equal(getRes.status, 200);
      assert.equal(getRes.data.booking.advanceAmount, 1000);
      assert.equal(getRes.data.booking.remainingAmount, 14000);

      const sub = await submitProof(signToken(custNoCoupon), b._id, "455566667777");
      assert.equal(sub.status, 201);
      assert.equal(sub.data.payment.advanceAmount, 1000);
      assert.equal(sub.data.payment.couponDiscount, 0);

      const appRes = await putJson(`/api/admin/payments/${sub.data.payment._id}/approve`, adminToken, {});
      assert.equal(appRes.status, 200);
      assert.equal(appRes.data.booking.advancePaid, true);
      assert.equal(appRes.data.booking.advanceAmount, 1000);
      assert.equal(appRes.data.booking.remainingAmount, 14000);
    });

    // BONUS: Ownership & Admin Visibility Privacy Checks
    await runCase("Security: Ownership enforced (403) & admin coupon endpoint omits sensitive proof fields", async () => {
      const b = makeBooking({ customer: custNew1, price: 500 });
      const wrongUser = await postJson("/api/coupons/apply", signToken(custIndep), {
        code: "VIVAH2027",
        bookingId: String(b._id),
      });
      assert.equal(wrongUser.status, 403);

      const nonAdmin = await getJson("/api/admin/coupons/redemptions", signToken(custNew1));
      assert.equal(nonAdmin.status, 403);

      const adminRes = await getJson("/api/admin/coupons/redemptions", adminToken);
      assert.equal(adminRes.status, 200);
      assert.ok(adminRes.data.redemptions.length >= 1);
      for (const rec of adminRes.data.redemptions) {
        assert.equal("screenshotFilename" in rec, false);
        assert.equal("screenshotUrl" in rec, false);
        assert.equal("screenshotOriginalName" in rec, false);
        assert.equal("utrNumber" in rec, false);
        assert.ok("customerName" in rec && "customerId" in rec && "bookingId" in rec);
        assert.ok("originalAdvanceAmount" in rec && "discountAmount" in rec && "finalAdvanceAmount" in rec);
      }
    });
  } finally {
    server.close();
    for (const f of createdFiles) {
      await fs.promises.unlink(f).catch(() => {});
    }
  }

  console.log(`\nCOUPON TEST SUMMARY: ${passed} passed, ${failed} failed (total ${passed + failed})`);
  if (failed > 0) process.exit(1);
};

runCouponTestSuite().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
