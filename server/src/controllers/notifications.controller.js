import * as notificationsService from "../services/notifications.services.js";

const handleControllerError = (res, error, next) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });
  }
  return next(error);
};

export const getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationsService.getMyNotifications(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const markNotificationAsRead = async (req, res, next) => {
  try {
    await notificationsService.markAsRead(req.params.id, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const markAllNotificationsAsRead = async (req, res, next) => {
  try {
    const result = await notificationsService.markAllAsRead(req.user.id);

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: result,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};