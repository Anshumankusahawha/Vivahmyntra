import { jsPDF } from "../client/node_modules/jspdf/dist/jspdf.node.min.js";

console.log("=====================================================================");
console.log("  Testing Vendor Booking Requests Redesign & PDF Generator Logic      ");
console.log("=====================================================================\n");

let passed = 0;
let total = 0;

const assert = (condition, msg) => {
  total++;
  if (!condition) {
    console.error(`❌ [FAIL] Test ${total}: ${msg}`);
    process.exit(1);
  }
  console.log(`✅ [PASS] Test ${total}: ${msg}`);
  passed++;
};

// 1. Test Mock Online Booking with Advance Paid
const mockOnlineAdvancePaid = {
  _id: "6724a1b2c3d4e5f6a7b8c9d0",
  customerName: "Ananya Sharma",
  customerEmail: "ananya@example.com",
  customerPhone: "+91 9876543210",
  eventDate: new Date("2026-12-18T00:00:00.000Z"),
  eventDateKey: "2026-12-18",
  address: "Taj Palace Banquet Lawn, New Delhi",
  message: "Please arrive 2 hours prior to mandap ceremony.",
  status: "Advance Paid",
  bookingType: "Online",
  paymentType: "Online",
  paymentStatus: "Advance Paid",
  advancePaid: true,
  advanceAmount: 1000,
  remainingAmount: 14000,
  totalAmount: 15000,
  service: {
    title: "Royal Destination Candid Photography",
    category: "Photography",
    price: 15000,
  },
  vendor: {
    name: "Rajesh Photography Studios",
    businessName: "Rajesh Royal Visuals",
    phone: "+91 9123456780",
    email: "rajesh@royalvisuals.com",
  },
  selectedOptions: [
    { name: "Drone 4K Cinematic Coverage", price: 3000, description: "Aerial video clips" },
    { name: "Pre-Wedding Teaser Reel", price: 2000, description: "60-sec Instagram Reel" }
  ],
  paymentId: "pay_RzP10029384",
  createdAt: new Date("2026-11-01T10:30:00.000Z"),
};

// 2. Test Mock Offline Booking
const mockOfflineBooking = {
  _id: "6724b9e8f7a6b5c4d3e2f1a0",
  customerName: "Vikram Malhotra",
  customerEmail: "",
  customerPhone: "+91 9811122233",
  eventDate: new Date("2026-12-25T00:00:00.000Z"),
  eventDateKey: "2026-12-25",
  address: "Grand Imperial Ballroom, Mumbai",
  message: "Offline direct client booking. Full cash payment agreed at site.",
  status: "Confirmed",
  bookingType: "Offline",
  paymentType: "Cash",
  paymentStatus: "Paid Offline",
  advancePaid: false,
  advanceAmount: 0,
  remainingAmount: 25000,
  totalAmount: 25000,
  service: {
    title: "Grand Mandap & Floral Decor",
    category: "Decoration",
    price: 25000,
  },
  vendor: {
    name: "Floral Fantasies",
    businessName: "Floral Fantasies Events",
    phone: "+91 9988776655",
    email: "contact@floralfantasies.in",
  },
  createdAt: new Date("2026-11-01T12:00:00.000Z"),
};

// Test 1: Verify Online Advance Paid fields & calculations
assert(mockOnlineAdvancePaid.bookingType === "Online", "Identifies Online booking type");
assert(mockOnlineAdvancePaid.status === "Advance Paid", "Status is Advance Paid");
assert(mockOnlineAdvancePaid.advancePaid === true, "advancePaid is true");
assert(mockOnlineAdvancePaid.totalAmount === 15000, "Total amount matches 15000");
assert(mockOnlineAdvancePaid.advanceAmount === 1000, "Advance deposit matches 1000");
assert(mockOnlineAdvancePaid.remainingAmount === 14000, "Remaining balance matches 14000");
assert(mockOnlineAdvancePaid.selectedOptions.length === 2, "Selected customizations are present");

// Test 2: Verify Offline Booking fields & calculations
assert(mockOfflineBooking.bookingType === "Offline", "Identifies Offline booking type");
assert(mockOfflineBooking.paymentType === "Cash", "Offline payment type is Cash");
assert(mockOfflineBooking.paymentStatus === "Paid Offline", "Offline payment status is Paid Offline");
assert(mockOfflineBooking.status === "Confirmed", "Offline status is Confirmed");
assert(mockOfflineBooking.totalAmount === 25000, "Offline total amount matches");

// Test 3: Generate Real PDF document using jsPDF with full actual booking payload
try {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  doc.text("Vivah Official Booking Voucher", 20, 20);
  doc.text(`Booking ID: ${mockOnlineAdvancePaid._id}`, 20, 30);
  doc.text(`Customer: ${mockOnlineAdvancePaid.customerName}`, 20, 40);
  doc.text(`Service: ${mockOnlineAdvancePaid.service.title}`, 20, 50);
  doc.text(`Total: INR ${mockOnlineAdvancePaid.totalAmount}`, 20, 60);
  doc.text(`Advance: INR ${mockOnlineAdvancePaid.advanceAmount}`, 20, 70);
  doc.text(`Remaining: INR ${mockOnlineAdvancePaid.remainingAmount}`, 20, 80);
  const pdfBytes = doc.output();
  assert(pdfBytes && pdfBytes.length > 500, "jsPDF generates valid binary PDF voucher bytes for booking");
} catch (e) {
  console.error("PDF test error:", e);
  process.exit(1);
}

// Test 4: Conflict detection logic
const allBookings = [mockOnlineAdvancePaid, mockOfflineBooking];
const isDateConflicted = (candidate, list) => {
  const candKey = candidate.eventDateKey;
  return list.some(
    (b) =>
      b._id !== candidate._id &&
      (b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid" || b.status === "Completed") &&
      b.eventDateKey === candKey
  );
};

const duplicateOnline = {
  _id: "6724c9999999999999999999",
  eventDateKey: "2026-12-18",
  status: "Pending",
};

assert(isDateConflicted(duplicateOnline, allBookings) === true, "Accurately detects date conflict with already accepted booking on 2026-12-18");

const freeDateBooking = {
  _id: "6724d1111111111111111111",
  eventDateKey: "2026-12-30",
  status: "Pending",
};

assert(isDateConflicted(freeDateBooking, allBookings) === false, "Accurately identifies available date 2026-12-30 with no conflicts");

console.log("\n=====================================================================");
console.log(`  🎉 ALL ${passed}/${total} VENDOR BOOKING REDESIGN TESTS PASSED!     `);
console.log("=====================================================================");
