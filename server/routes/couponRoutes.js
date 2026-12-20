import express from "express";
import { verifyToken, isClient } from "../middleware/authMiddleware.js";
import {
  checkCouponEligibility,
  applyCoupon,
  removeCoupon,
} from "../controllers/couponController.js";

const router = express.Router();

// All coupon customer actions require authenticated client role
router.get("/eligibility", verifyToken, isClient, checkCouponEligibility);
router.post("/apply", verifyToken, isClient, applyCoupon);
router.post("/remove", verifyToken, isClient, removeCoupon);

export default router;
