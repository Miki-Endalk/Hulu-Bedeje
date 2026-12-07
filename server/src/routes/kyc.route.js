
import { Router } from "express";

import { submitKyc } from "../controllers/kyc.controller.js";
import { requireRole } from "../middleware/role.middleware.js";
import { uploadKycDocuments } from "../middleware/upload.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  requireRole("artisan"),
  uploadKycDocuments,
  submitKyc
);

export default router;
