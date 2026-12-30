import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  createDispute,
  getDisputeById,
} from "../controllers/disputes.controller.js";

const router = express.Router();

router.use(requireAuth);

router.post("/", createDispute);
router.get("/:id", getDisputeById);

export default router;
