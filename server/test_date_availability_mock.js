import { checkVendorAvailability, getVendorUnavailableDates, updateBookingStatus } from "./controllers/bookingController.js";
import Booking from "./models/Booking.js";

const runMockTests = async () => {
  console.log("=== Running In-Memory Controller Unit Tests for Date Availability & Double Booking ===");

  const mockDb = [];

  // Stub Booking.findOne
  Booking.findOne = async (query) => {
    return (
      mockDb.find((item) => {
        if (query.vendor && String(item.vendor) !== String(query.vendor)) return false;
        if (query.status && query.status.$in) {
          if (!query.status.$in.includes(item.status)) return false;
        }
        if (query._id && query._id.$ne && String(item._id) === String(query._id.$ne)) return false;
        if (query.$or) {
          const matchesKey = query.$or.some((cond) => cond.eventDateKey && cond.eventDateKey === item.eventDateKey);
          if (!matchesKey) return false;
        }
        return true;
      }) || null
    );
  };

  // Stub Booking.find
  Booking.find = (query) => {
    const results = mockDb.filter((item) => {
      if (query.vendor && String(item.vendor) !== String(query.vendor)) return false;
      if (query.status && query.status.$in) {
        if (!query.status.$in.includes(item.status)) return false;
      }
      return true;
    });

    return {
      select: () => results,
      distinct: (field) => [...new Set(results.map((r) => r[field]))],
    };
  };

  // Stub Booking.findById
  Booking.findById = (id) => {
    const doc = mockDb.find((m) => String(m._id) === String(id));
    if (!doc) return { populate: () => null };
    return {
      populate: () => doc,
    };
  };

  const mockRes = () => {
    const res = { statusCode: 200 };
    res.status = (c) => {
      res.statusCode = c;
      return res;
    };
    res.json = (data) => {
      res.body = data;
      return res;
    };
    return res;
  };

  // Test 1: Availability check on empty DB
  let req = { params: { vendorId: "v1" }, query: { date: "2026-12-25" } };
  let res = mockRes();
  await checkVendorAvailability(req, res);
  console.log("Test 1 Result:", res.body);
  if (!res.body.available) throw new Error("Test 1 failed");
  console.log("✓ Test 1 Passed: Vendor available initially.");

  // Test 2: Add Accepted booking for 2026-12-25
  const b1 = {
    _id: "mock_id_1",
    vendor: "v1",
    eventDate: new Date("2026-12-25"),
    eventDateKey: "2026-12-25",
    status: "Accepted",
    save: async function () {
      return this;
    },
  };
  mockDb.push(b1);
  console.log("✓ Test 2 Passed: Added accepted booking for 2026-12-25.");

  // Test 3: Check availability on 2026-12-25 -> should be false
  req = { params: { vendorId: "v1" }, query: { date: "2026-12-25" } };
  res = mockRes();
  await checkVendorAvailability(req, res);
  console.log("Test 3 Result:", res.body);
  if (res.body.available !== false) throw new Error("Test 3 failed");
  console.log("✓ Test 3 Passed: 2026-12-25 is correctly marked UNAVAILABLE.");

  // Test 4: Attempt to accept another booking on 2026-12-25 -> 409 Conflict
  const b2 = {
    _id: "mock_id_2",
    vendor: "v1",
    eventDate: new Date("2026-12-25"),
    eventDateKey: "2026-12-25",
    status: "Pending",
    save: async function () {
      return this;
    },
  };
  mockDb.push(b2);

  req = { params: { id: "mock_id_2" }, body: { status: "Accepted" }, user: { id: "v1" } };
  res = mockRes();
  await updateBookingStatus(req, res);
  console.log("Test 4 Result (Status Code & Body):", res.statusCode, res.body);
  if (res.statusCode !== 409) throw new Error("Test 4 failed: Double booking acceptance was not rejected with 409 Conflict");
  console.log("✓ Test 4 Passed: Double booking acceptance returned 409 Conflict.");

  // Test 5: Rejection frees date
  b1.status = "Rejected";
  req = { params: { vendorId: "v1" }, query: { date: "2026-12-25" } };
  res = mockRes();
  await checkVendorAvailability(req, res);
  console.log("Test 5 Result:", res.body);
  if (res.body.available !== true) throw new Error("Test 5 failed: Rejection did not free date");
  console.log("✓ Test 5 Passed: Date 2026-12-25 is free after rejection.");

  console.log("\n=============================================");
  console.log("🎉 ALL IN-MEMORY CONTROLLER UNIT TESTS PASSED!");
  console.log("=============================================\n");
};

runMockTests();
