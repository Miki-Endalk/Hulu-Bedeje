import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  createArtisan,
  getPublicArtisanProfile,
  getMyArtisanProfile,
  updateMyArtisanProfile,
} from "../controllers/artisans.controller.js";

const router = express.Router();

router.post("/", requireAuth, requireRole("customer", "artisan"), createArtisan);
router.get("/me", requireAuth, requireRole("artisan"), getMyArtisanProfile);
router.patch("/me", requireAuth, requireRole("artisan"), updateMyArtisanProfile);
router.get("/:id", getPublicArtisanProfile);

export default router;
