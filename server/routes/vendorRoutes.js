import express from "express";
import multer from "multer";
import { getMyVendorProfile, updateMyVendorProfile } from "../controllers/vendorController.js";
import { getPublicVendorProfile } from "../controllers/authController.js";
import { verifyToken, isVendor } from "../middleware/authMiddleware.js";

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

const uploadFields = upload.fields([
  { name: "profileImage", maxCount: 1 },
  { name: "coverImage", maxCount: 1 },
  { name: "aadhaarDoc", maxCount: 1 },
  { name: "panDoc", maxCount: 1 },
  { name: "gstDoc", maxCount: 1 },
  { name: "businessProofDoc", maxCount: 1 },
  { name: "verificationDocument", maxCount: 1 },
]);

const router = express.Router();

// Public vendor profile endpoints (No authentication required)
router.get("/public/:id", getPublicVendorProfile);
router.get("/profile/:id", getPublicVendorProfile);

// Authenticated vendor control panel routes
router.get("/profile", verifyToken, isVendor, getMyVendorProfile);
router.put("/profile", verifyToken, isVendor, uploadFields, updateMyVendorProfile);

// Public route for /api/vendor/:id
router.get("/:id", getPublicVendorProfile);

export default router;
