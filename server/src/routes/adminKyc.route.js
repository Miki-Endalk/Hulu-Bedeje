
import { Router } from "express";

import {
  getKycApplications,
  getKycApplicationById,
  approveKyc,
  rejectKyc,
} from "../controllers/kyc.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getKycApplications);
router.get("/:id", getKycApplicationById);
router.patch("/:id/approve", approveKyc);
router.patch("/:id/reject", rejectKyc);

export default router;
