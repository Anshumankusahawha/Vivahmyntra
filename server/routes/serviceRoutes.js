import express from "express";
import upload from "../middleware/upload.js";
import {
  addService,
  getAllServices,
  deleteService,
  updateService,
  getMyServices,
} from "../controllers/serviceController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { getServiceById } from "../controllers/serviceController.js";

const router = express.Router();

router.post(
  "/add",
  verifyToken,
  upload.any(),
  addService
);
router.get("/", getAllServices);
router.delete("/:id", verifyToken, deleteService);
router.put("/:id", verifyToken, upload.any(), updateService);
router.get("/my", verifyToken, getMyServices);
router.get("/:id", getServiceById);


export default router;