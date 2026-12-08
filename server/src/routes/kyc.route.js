import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { getMyKyc, submitKyc } from "../controllers/kyc.controller.js";

const router = express.Router();

router.use(requireAuth, requireRole("artisan"));

router.post("/", submitKyc);
router.get("/me", getMyKyc);

export default router;

