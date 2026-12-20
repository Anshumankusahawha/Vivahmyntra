import express from "express";
import {
  toggleWishlist,
  getWishlist,
  getWishlistIds,
} from "../controllers/wishlistController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(verifyToken);

router.get("/", getWishlist);
router.get("/ids", getWishlistIds);
router.post("/toggle/:serviceId", toggleWishlist);

export default router;
