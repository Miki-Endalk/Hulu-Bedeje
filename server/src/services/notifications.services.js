import * as notificationsRepository from "../repositories/notifications.repository.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const parseIsReadFilter = (rawValue) => {
  if (rawValue === undefined || rawValue === "") return null;

  if (typeof rawValue === "string") {
    const normalized = rawValue.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }

  throw createAppError(
    "isRead query parameter must be either 'true' or 'false'.",
    400,
    "VALIDATION_ERROR"
  );
};

const parseLimitParam = (rawValue) => {
  if (rawValue === undefined || rawValue === "") return DEFAULT_LIMIT;

  if (typeof rawValue !== "string" || !/^\d+$/.test(rawValue.trim())) {
    throw createAppError(
      `limit query parameter must be an integer between 1 and ${MAX_LIMIT}.`,
      400,
      "VALIDATION_ERROR"
    );
  }

  const parsed = Number(rawValue.trim());
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_LIMIT) {
    throw createAppError(
      `limit query parameter must be an integer between 1 and ${MAX_LIMIT}.`,
      400,
      "VALIDATION_ERROR"
    );
  }

  return parsed;
};

export const getMyNotifications = async (userId, query = {}) => {
  const isRead = parseIsReadFilter(query?.isRead);
  const limit = parseLimitParam(query?.limit);

  return notificationsRepository.findNotificationsByUserId({
    userId,
    isRead,
    limit,
  });
};

export const markAsRead = async (notificationId, userId) => {
  if (!UUID_REGEX.test(notificationId ?? "")) {
    throw createAppError("Invalid notification ID format.", 400, "INVALID_ID");
  }

  const updated = await notificationsRepository.markNotificationAsRead(
    notificationId,
    userId
  );

  if (!updated) {
    throw createAppError(
      "Notification not found or you do not have permission to update it.",
      404,
      "NOTIFICATION_NOT_FOUND"
    );
  }

  return updated;
};

export const markAllAsRead = async (userId) => {
  const updatedCount =
    await notificationsRepository.markAllNotificationsAsRead(userId);

  return { updatedCount };
};