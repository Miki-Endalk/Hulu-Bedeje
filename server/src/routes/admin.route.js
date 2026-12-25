import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  approveKycApplication,
  listKycApplications,
  rejectKycApplication,
  assignBooking,
  listBookings,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.use(requireAuth, requireRole("administrator"));

router.get("/kyc", listKycApplications);
router.patch("/kyc/:id/approve", approveKycApplication);
router.patch("/kyc/:id/reject", rejectKycApplication);
router.get("/bookings", listBookings);
router.patch("/bookings/:id/assign", assignBooking);

export default router;

