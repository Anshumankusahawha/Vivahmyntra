import express from "express";
import {
  adminLogin,
  getAdminAnalytics,
  getAllUsers,
  deleteUser,
  updateUserRole,
  getAllClients,
  toggleBlockClient,
  getClientDetails,
  getAllVendors,
  toggleBlockVendor,
  getVendorVerificationDetails,
  updateVendorVerificationStatus,
  toggleVendorFeatured,
  getAllAdminServices,
  deleteAdminService,
  getAllAdminBookings,
  getAdminBookingById,
  retryVendorWhatsAppNotification,
  getWhatsAppConfigStatus,
  getAllAdminPayments,
  getAdminPaymentById,
  approveAdminPayment,
  rejectAdminPayment,
  requestNewPaymentScreenshot,
  updateAdminPaymentRefundStatus,
  getAllAdminReviews,
} from "../controllers/adminController.js";
import {
  getAdminCoupons,
  getAdminCouponRedemptions,
  triggerExpiredCouponCleanup,
} from "../controllers/couponController.js";
import { verifyToken, isAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public Admin Login Route
router.post("/login", adminLogin);

// Protected Admin Middleware - requires valid JWT AND admin role
router.use(verifyToken);
router.use(isAdmin);

// 1. Analytics & Dashboard Overview
router.get("/analytics", getAdminAnalytics);

// 2. Client Management Routes
router.get("/clients", getAllClients);
router.put("/clients/:id/block", toggleBlockClient);
router.get("/clients/:id/details", getClientDetails);

// 3. Vendor Management Routes
router.get("/vendors", getAllVendors);
router.put("/vendors/:id/verify", updateVendorVerificationStatus);
router.put("/vendors/:id/block", toggleBlockVendor);
router.get("/vendors/:id/details", getVendorVerificationDetails);
router.put("/vendors/:id/featured", toggleVendorFeatured);

// 4. Booking Management Routes
router.get("/bookings", getAllAdminBookings);
router.get("/bookings/:id", getAdminBookingById);
router.post("/bookings/:id/retry-whatsapp", retryVendorWhatsAppNotification);
router.get("/whatsapp/status", getWhatsAppConfigStatus);

// 5. Payment Verification & Review Routes
router.get("/payments", getAllAdminPayments);
router.get("/payments/:id", getAdminPaymentById);
router.put("/payments/:id/approve", approveAdminPayment);
router.put("/payments/:id/reject", rejectAdminPayment);
router.put("/payments/:id/request-screenshot", requestNewPaymentScreenshot);
router.put("/payments/:id/refund-status", updateAdminPaymentRefundStatus);
router.get("/reviews", getAllAdminReviews);

// 5b. Coupon Management & Redemption Audit Routes (no sensitive payment proofs exposed)
router.get("/coupons", getAdminCoupons);
router.get("/coupons/redemptions", getAdminCouponRedemptions);
router.post("/coupons/expire-stale", triggerExpiredCouponCleanup);

// 6. Service Management Routes
router.get("/services", getAllAdminServices);
router.delete("/services/:id", deleteAdminService);

// 6. User Management & Moderation
router.get("/users", getAllUsers);
router.delete("/users/:id", deleteUser);
router.put("/users/:id/role", updateUserRole); // Returns 400 (role change permanently disabled)

export default router;
