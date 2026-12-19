import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  approveKycApplication,
  listKycApplications,
  rejectKycApplication,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.use(requireAuth, requireRole("administrator"));

router.get("/kyc", listKycApplications);
router.patch("/kyc/:id/approve", approveKycApplication);
router.patch("/kyc/:id/reject", rejectKycApplication);

export default router;

