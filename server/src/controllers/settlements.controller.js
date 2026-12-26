import * as settlementsService from "../services/settlements.services.js";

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

export const getSettlementByBookingId = async (req, res, next) => {
  try {
    const settlement = await settlementsService.getSettlementByBookingId(
      req.params.bookingId,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      data: settlement,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const confirmSettlement = async (req, res, next) => {
  try {
    const result = await settlementsService.confirmOfflineSettlement(
      req.params.id,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Settlement confirmed. Booking is now SETTLED.",
      data: result,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
