
import { Router } from "express";

import {
  submitKyc,
  getMyKycStatus,
} from "../controllers/kyc.controller.js";

import { requireRole } from "../middleware/role.middleware.js";
import { uploadKycDocuments } from "../middleware/upload.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth, requireRole("artisan"));

router.post("/", uploadKycDocuments, submitKyc);
router.get("/me", getMyKycStatus);

export default router;
