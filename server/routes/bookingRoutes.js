import express from "express";
import { verifyToken, isVendor, isClient } from "../middleware/authMiddleware.js";
import {
  createBooking,
  getVendorBookings,
  updateBookingStatus,
  getMyBookings,
  cancelBooking,
  getVendorAnalytics,
  checkVendorAvailability,
  getVendorUnavailableDates,
  createOfflineBooking,
  updateOfflineBooking,
  deleteOfflineBooking,
  getVendorOfflineBookings,
} from "../controllers/bookingController.js";

const router = express.Router();

// Availability Routes (Public)
router.get("/availability/:vendorId", checkVendorAvailability);
router.get("/unavailable-dates/:vendorId", getVendorUnavailableDates);

// Vendor Offline Booking Routes (Protected)
router.post("/offline", verifyToken, isVendor, createOfflineBooking);
router.get("/vendor/offline", verifyToken, isVendor, getVendorOfflineBookings);
router.put("/offline/:id", verifyToken, isVendor, updateOfflineBooking);
router.delete("/offline/:id", verifyToken, isVendor, deleteOfflineBooking);

// Customer / Client Booking Routes (Protected)
router.post("/", verifyToken, isClient, createBooking);
router.get("/my-bookings", verifyToken, isClient, getMyBookings);
router.put("/:id/cancel", verifyToken, isClient, cancelBooking);

// Vendor Booking Management Routes (Protected)
router.get("/vendor", verifyToken, isVendor, getVendorBookings);
router.get("/vendor/analytics", verifyToken, isVendor, getVendorAnalytics);
router.patch("/:id", verifyToken, updateBookingStatus);

export default router;
