import express from "express";
import {
  registerUser,
  loginUser,
  registerVendor,
  loginVendor,
  getPublicVendorProfile,
  getProfile,
  updateProfile,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// Customer Authentication Endpoints
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Customer Authenticated Profile Endpoints
router.get("/profile", verifyToken, getProfile);
router.put("/profile", verifyToken, upload.single("profileImage"), updateProfile);

// Public Vendor Profile Endpoint
router.get("/vendor-profile/:id", getPublicVendorProfile);
router.get("/vendor/:id", getPublicVendorProfile);

// Vendor Endpoints (supporting all URL conventions to prevent 404s)
router.post("/vendor/register", registerVendor);
router.post("/register-vendor", registerVendor);
router.post("/vendor-register", registerVendor);

router.post("/vendor/login", loginVendor);
router.post("/login-vendor", loginVendor);
router.post("/vendor-login", loginVendor);

export default router;
