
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

// ARTISAN: SUBMIT KYC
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

// ARTISAN: GET MY KYC STATUS
export const getMyKycStatus = async (req, res, next) => {
  try {
    const application = await kycService.getMyKycStatus(req.user.id);

    return res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

// ADMIN: LIST KYC APPLICATIONS
export const getKycApplications = async (req, res, next) => {
  try {
    const applications = await kycService.getKycApplications({
      status: req.query.status,
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.status(200).json({
      success: true,
      data: applications,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

// ADMIN: GET APPLICATION DETAILS
export const getKycApplicationById = async (req, res, next) => {
  try {
    const application = await kycService.getKycApplicationById(
      req.params.id
    );

    return res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

// ADMIN: APPROVE APPLICATION
export const approveKyc = async (req, res, next) => {
  try {
    const application = await kycService.approveKycApplication(
      req.params.id,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "KYC application approved successfully.",
      data: application,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

// ADMIN: REJECT APPLICATION
export const rejectKyc = async (req, res, next) => {
  try {
    const application = await kycService.rejectKycApplication(
      req.params.id,
      req.user.id,
      req.body.reason
    );

    return res.status(200).json({
      success: true,
      message: "KYC application rejected.",
      data: application,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
