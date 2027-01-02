import * as messagesService from "../services/messages.services.js";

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

export const sendMessage = async (req, res, next) => {
  try {
    const message = await messagesService.sendMessage(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getBookingConversation = async (req, res, next) => {
  try {
    const messages = await messagesService.getBookingConversation(
      req.params.bookingId,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
