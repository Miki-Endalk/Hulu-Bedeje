import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getBookingConversation,
  sendMessage,
} from "../controllers/messages.controller.js";

const router = express.Router();

router.use(requireAuth);

router.post("/", sendMessage);
router.get("/:bookingId", getBookingConversation);

export default router;
