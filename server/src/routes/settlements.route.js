import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  confirmSettlement,
  getSettlementByBookingId,
} from "../controllers/settlements.controller.js";

const router = express.Router();

router.use(requireAuth);

router.get(
  "/booking/:bookingId",
  requireRole("customer", "artisan", "admin", "administrator"),
  getSettlementByBookingId
);
router.patch("/:id/confirm", requireRole("artisan"), confirmSettlement);

export default router;
