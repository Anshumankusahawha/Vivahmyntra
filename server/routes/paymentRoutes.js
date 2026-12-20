import express from "express";
import multer from "multer";
import upload from "../middleware/upload.js";
import {
  getPublicPaymentConfig,
  submitManualPaymentProof,
  getPaymentScreenshot,
  getBookingPayment,
  getMyPayments,
} from "../controllers/paymentController.js";
import { verifyToken, isClient } from "../middleware/authMiddleware.js";

const router = express.Router();

// Wrap multer upload to return clean 400 validation responses
const handleScreenshotUpload = (req, res, next) => {
  const singleUpload = upload.single("screenshot");
  singleUpload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Screenshot file size must not exceed 5 MB.",
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || "File upload error.",
      });
    }
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid file upload.",
      });
    }
    next();
  });
};

// Public non-secret UPI QR configuration
router.get("/config", getPublicPaymentConfig);

// Client-only manual UPI payment proof submission
router.post(
  "/manual/submit",
  verifyToken,
  isClient,
  handleScreenshotUpload,
  submitManualPaymentProof
);

// Protected screenshot access (client owner or admin only)
router.get("/:paymentId/screenshot", verifyToken, getPaymentScreenshot);

// Booking payment details & user history
router.get("/booking/:bookingId", verifyToken, getBookingPayment);
router.get("/history", verifyToken, getMyPayments);

export default router;
