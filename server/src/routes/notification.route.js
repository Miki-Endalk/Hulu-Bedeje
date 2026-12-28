import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../controllers/notifications.controller.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyNotifications);
// Register /read-all before /:id/read so Express does not treat "read-all" as :id
router.patch("/read-all", markAllNotificationsAsRead);
router.patch("/:id/read", markNotificationAsRead);

export default router;import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../controllers/notifications.controller.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyNotifications);
// Register /read-all before /:id/read so Express does not treat "read-all" as :id
router.patch("/read-all", markAllNotificationsAsRead);
router.patch("/:id/read", markNotificationAsRead);

export default router;