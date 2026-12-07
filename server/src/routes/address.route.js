import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import * as addressController from "../controllers/address.controller.js";

const router = express.Router();

router.use(requireAuth, requireRole("customer"));

router.get("/", addressController.getMyAddresses);
router.post("/", addressController.createAddress);
router.delete("/:id", addressController.deleteAddress);

export default router;