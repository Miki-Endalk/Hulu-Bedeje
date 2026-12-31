import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  cancelBooking,
  createBooking,
  getBookingById,
  listBookings,
  respondToBooking,
  submitReview,
  updateBookingStatus,
} from "../controllers/bookings.controller.js";

const router = express.Router();

router.use(requireAuth);

router.post("/", requireRole("customer"), createBooking);
router.post("/:id/review", requireRole("customer"), submitReview);
router.get("/", requireRole("customer", "artisan"), listBookings);
router.get(
  "/:id",
  requireRole("customer", "artisan", "admin", "administrator"),
  getBookingById
);
router.patch("/:id/respond", requireRole("artisan"), respondToBooking);
router.patch("/:id/status", requireRole("artisan"), updateBookingStatus);
router.patch(
  "/:id/cancel",
  requireRole("customer", "artisan", "admin", "administrator"),
  cancelBooking
);

export default router;
