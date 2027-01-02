import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  approveKycApplication,
  assignBooking,
  getMetrics,
  listBookings,
  listKycApplications,
  rejectKycApplication,
  resolveDispute,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.use(requireAuth, requireRole("administrator"));

router.get("/metrics", getMetrics);

router.get("/bookings", listBookings);
router.patch("/bookings/:id/assign", assignBooking);

router.patch("/disputes/:id/resolve", resolveDispute);

router.get("/kyc", listKycApplications);
router.patch("/kyc/:id/approve", approveKycApplication);
router.patch("/kyc/:id/reject", rejectKycApplication);

export default router;
