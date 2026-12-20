import express from "express";
import {
  createReview,
  getServiceReviews,
  checkReviewEligibility,
} from "../controllers/reviewController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/service/:serviceId", getServiceReviews);
router.get("/eligibility/:serviceId", verifyToken, checkReviewEligibility);
router.post("/", verifyToken, createReview);

export default router;
