import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  createArtisan,
  getMyArtisanProfile,
  getVerifiedArtisanById,
  listVerifiedArtisans,
  updateMyArtisanProfile,
  getPublicArtisanProfile,
} from "../controllers/artisans.controller.js";

const createArtisanRouter = (getArtisanById) => {
  const router = express.Router();

  router.get("/", listVerifiedArtisans);
  router.post("/", requireAuth, requireRole("customer", "artisan"), createArtisan);
  router.get("/me", requireAuth, requireRole("artisan"), getMyArtisanProfile);
  router.patch("/me", requireAuth, requireRole("artisan"), updateMyArtisanProfile);
  router.get("/:id", getArtisanById);

  return router;
};

export const publicArtisanRouter = createArtisanRouter(getPublicArtisanProfile);
export default createArtisanRouter(getVerifiedArtisanById);
