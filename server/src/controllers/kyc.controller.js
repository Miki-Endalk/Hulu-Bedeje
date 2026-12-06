
import * as kycService from "../services/kyc.services.js";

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

export const submitKyc = async (req, res, next) => {
  try {
    const application = await kycService.submitKycApplication(
      req.user.id,
      {
        nationalIdNumber: req.body.nationalIdNumber,
        residentialDocument: req.files?.residentialDocument?.[0],
        idCardFront: req.files?.idCardFront?.[0],
        idCardBack: req.files?.idCardBack?.[0],
        certificate: req.files?.certificate?.[0],
      }
    );

    return res.status(201).json({
      success: true,
      message: "KYC documents uploaded and application submitted for review.",
      data: {
        applicationId: application.id,
        status: application.status,
        submittedAt: application.submitted_at,
      },
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
