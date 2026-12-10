import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  createArtisan,
  getMyArtisanProfile,
  getVerifiedArtisanById,
  listVerifiedArtisans,
  updateMyArtisanProfile,
} from "../controllers/artisans.controller.js";

const router = express.Router();

router.get("/", listVerifiedArtisans);
router.post("/", requireAuth, requireRole("customer", "artisan"), createArtisan);
router.get("/me", requireAuth, requireRole("artisan"), getMyArtisanProfile);
router.patch("/me", requireAuth, requireRole("artisan"), updateMyArtisanProfile);
router.get("/:id", getVerifiedArtisanById);

export default router;
