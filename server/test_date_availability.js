import mongoose from "mongoose";
import dotenv from "dotenv";
import Booking from "./models/Booking.js";
import User from "./models/User.js";
import Service from "./models/Service.js";
import { checkVendorAvailability, getVendorUnavailableDates, createBooking, updateBookingStatus } from "./controllers/bookingController.js";

dotenv.config();

const runTests = async () => {
  console.log("=== Starting Vivah Date Availability & Double Booking Verification Tests ===");

  try {
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/vivahDB";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB successfully.");

    // Clean test data
    const testVendorId = new mongoose.Types.ObjectId();
    const testVendor2Id = new mongoose.Types.ObjectId();
    const testCustomerId = new mongoose.Types.ObjectId();
    const testServiceId = new mongoose.Types.ObjectId();

    await Booking.deleteMany({ vendor: { $in: [testVendorId, testVendor2Id] } });

    // Mock Req/Res objects
    const mockRes = () => {
      const res = {};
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

    // Test 1: Check initial availability (No bookings exist)
    console.log("\n--- Test 1: Initial Availability Check ---");
    let req = { params: { vendorId: testVendorId.toString() }, query: { date: "2026-12-25" } };
    let res = mockRes();
    await checkVendorAvailability(req, res);
    console.log("Response:", res.body);
    if (!res.body.success || !res.body.available) throw new Error("Test 1 Failed: Vendor should be available");
    console.log("✓ Test 1 Passed: Vendor is available initially.");

    // Test 2: Create a pending booking for 2026-12-25
    console.log("\n--- Test 2: Create Booking 1 (2026-12-25) ---");
    const booking1 = await Booking.create({
      customer: testCustomerId,
      service: testServiceId,
      vendor: testVendorId,
      customerName: "Customer 1",
      customerEmail: "cust1@example.com",
      customerPhone: "+919876543210",
      eventDate: new Date("2026-12-25"),
      address: "Test Venue",
      status: "Pending",
    });
    console.log("Booking 1 Created:", { id: booking1._id, dateKey: booking1.eventDateKey, status: booking1.status });
    if (booking1.eventDateKey !== "2026-12-25") throw new Error("Test 2 Failed: eventDateKey not calculated properly");
    console.log("✓ Test 2 Passed: Booking 1 created with eventDateKey='2026-12-25'");

    // Test 3: Vendor Accepts Booking 1 -> Date locked
    console.log("\n--- Test 3: Vendor Accepts Booking 1 ---");
    req = { params: { id: booking1._id.toString() }, body: { status: "Accepted" }, user: { id: testVendorId.toString() } };
    res = mockRes();
    await updateBookingStatus(req, res);
    console.log("Accept Status Response:", res.body);
    if (!res.body.success || res.body.booking.status !== "Accepted") throw new Error("Test 3 Failed: Could not accept booking 1");
    console.log("✓ Test 3 Passed: Booking 1 is now Accepted.");

    // Test 4: Check Availability for 2026-12-25 -> Unavailable
    console.log("\n--- Test 4: Check Availability after Acceptance ---");
    req = { params: { vendorId: testVendorId.toString() }, query: { date: "2026-12-25" } };
    res = mockRes();
    await checkVendorAvailability(req, res);
    console.log("Response:", res.body);
    if (!res.body.success || res.body.available !== false) throw new Error("Test 4 Failed: Vendor should be UNAVAILABLE for 2026-12-25");
    console.log("✓ Test 4 Passed: Date 2026-12-25 is correctly marked NOT AVAILABLE (available: false).");

    // Test 5: Get Unavailable Dates List
    console.log("\n--- Test 5: Get Unavailable Dates Endpoint ---");
    req = { params: { vendorId: testVendorId.toString() } };
    res = mockRes();
    await getVendorUnavailableDates(req, res);
    console.log("Unavailable Dates List:", res.body);
    if (!res.body.success || !res.body.dates.includes("2026-12-25")) throw new Error("Test 5 Failed: 2026-12-25 missing from unavailable dates");
    console.log("✓ Test 5 Passed: GET unavailable-dates returned ['2026-12-25']");

    // Test 6: Second Customer tries to accept another booking on 2026-12-25 for same vendor -> 409 Conflict
    console.log("\n--- Test 6: Double Booking Acceptance Attempt (409 Conflict) ---");
    const booking2 = await Booking.create({
      customer: testCustomerId,
      service: testServiceId,
      vendor: testVendorId,
      customerName: "Customer 2",
      customerEmail: "cust2@example.com",
      customerPhone: "+919876543211",
      eventDate: new Date("2026-12-25"),
      address: "Test Venue 2",
      status: "Pending",
    });

    req = { params: { id: booking2._id.toString() }, body: { status: "Accepted" }, user: { id: testVendorId.toString() } };
    res = mockRes();
    await updateBookingStatus(req, res);
    console.log("Double Accept Attempt Response Status Code:", res.statusCode);
    console.log("Double Accept Attempt Response Body:", res.body);
    if (res.statusCode !== 409 || res.body.success !== false) throw new Error("Test 6 Failed: System allowed double-booking acceptance!");
    console.log("✓ Test 6 Passed: Second booking acceptance blocked with 409 Conflict!");

    // Test 7: Multi-Vendor Independence (Vendor B accepts 2026-12-25 -> Allowed)
    console.log("\n--- Test 7: Multi-Vendor Independence ---");
    const bookingVendor2 = await Booking.create({
      customer: testCustomerId,
      service: testServiceId,
      vendor: testVendor2Id,
      customerName: "Customer 3",
      customerEmail: "cust3@example.com",
      customerPhone: "+919876543212",
      eventDate: new Date("2026-12-25"),
      address: "Test Venue 3",
      status: "Pending",
    });

    req = { params: { id: bookingVendor2._id.toString() }, body: { status: "Accepted" }, user: { id: testVendor2Id.toString() } };
    res = mockRes();
    await updateBookingStatus(req, res);
    console.log("Vendor B Accept Response:", res.body);
    if (!res.body.success || res.body.booking.status !== "Accepted") throw new Error("Test 7 Failed: Vendor B should be allowed to accept on 2026-12-25");
    console.log("✓ Test 7 Passed: Vendor B accepted booking on 2026-12-25 independently.");

    // Test 8: Same Vendor, Different Date (2026-12-26 -> Allowed)
    console.log("\n--- Test 8: Same Vendor, Different Date ---");
    const bookingDiffDate = await Booking.create({
      customer: testCustomerId,
      service: testServiceId,
      vendor: testVendorId,
      customerName: "Customer 4",
      customerEmail: "cust4@example.com",
      customerPhone: "+919876543213",
      eventDate: new Date("2026-12-26"),
      address: "Test Venue 4",
      status: "Pending",
    });

    req = { params: { id: bookingDiffDate._id.toString() }, body: { status: "Accepted" }, user: { id: testVendorId.toString() } };
    res = mockRes();
    await updateBookingStatus(req, res);
    console.log("Vendor A Accept Diff Date Response:", res.body);
    if (!res.body.success || res.body.booking.status !== "Accepted") throw new Error("Test 8 Failed: Vendor A should accept 2026-12-26");
    console.log("✓ Test 8 Passed: Same vendor accepted 2026-12-26 successfully.");

    // Test 9: Rejection Releases Date
    console.log("\n--- Test 9: Rejection Releases Date ---");
    req = { params: { id: booking1._id.toString() }, body: { status: "Rejected" }, user: { id: testVendorId.toString() } };
    res = mockRes();
    await updateBookingStatus(req, res);

    req = { params: { vendorId: testVendorId.toString() }, query: { date: "2026-12-25" } };
    res = mockRes();
    await checkVendorAvailability(req, res);
    console.log("Check Availability After Rejection Response:", res.body);
    if (!res.body.success || res.body.available !== true) throw new Error("Test 9 Failed: Rejecting booking 1 should release 2026-12-25");
    console.log("✓ Test 9 Passed: Rejection released 2026-12-25!");

    // Clean up test documents
    await Booking.deleteMany({ vendor: { $in: [testVendorId, testVendor2Id] } });
    console.log("\n=======================================================");
    console.log("🎉 ALL 9 DATE AVAILABILITY & DOUBLE-BOOKING TESTS PASSED!");
    console.log("=======================================================\n");

  } catch (err) {
    console.error("❌ Test Suite Error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

runTests();
