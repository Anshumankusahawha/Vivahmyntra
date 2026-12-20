import express from "express";
import {
  getCategories,
  getAllAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// Public route to fetch categories
router.get("/", getCategories);

// Admin protected routes
router.get("/admin", protect, admin, getAllAdminCategories);
router.post("/admin", protect, admin, upload.single("image"), createCategory);
router.put("/admin/:id", protect, admin, upload.single("image"), updateCategory);
router.delete("/admin/:id", protect, admin, deleteCategory);

export default router;
