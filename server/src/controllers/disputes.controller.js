import * as disputesService from "../services/disputes.services.js";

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

export const createDispute = async (req, res, next) => {
  try {
    const result = await disputesService.openDispute(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      message: "Dispute created. Admin review pending.",
      data: result,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getDisputeById = async (req, res, next) => {
  try {
    const dispute = await disputesService.getDisputeById(
      req.params.id,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      data: dispute,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
