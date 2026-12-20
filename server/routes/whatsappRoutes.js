import express from "express";
import { verifyWebhook, handleWebhook } from "../controllers/whatsappController.js";

const router = express.Router();

// GET /api/whatsapp/webhook - Meta Cloud API verification challenge
router.get("/webhook", verifyWebhook);

// POST /api/whatsapp/webhook - Inbound WhatsApp webhook events & interactive button responses
router.post("/webhook", handleWebhook);

export default router;
