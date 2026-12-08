import * as kycService from "../services/kyc.services.js";

const handleError = (res, error, next) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });
  }
  return next(error);
};

export const submitKyc = async (req, res, next) => {
  try {
    const application = await kycService.submitKycApplication(
      req.user.id,
      req.body
    );
    return res.status(201).json({
      success: true,
      message: "KYC application submitted for admin review.",
      data: application,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const getMyKyc = async (req, res, next) => {
  try {
    const kyc = await kycService.getMyKycStatus(req.user.id);
    return res.status(200).json({
      success: true,
      data: kyc,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

