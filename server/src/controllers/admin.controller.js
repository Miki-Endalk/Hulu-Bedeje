import * as adminService from "../services/admin.services.js";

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

export const getMetrics = async (req, res, next) => {
  try {
    const metrics = await adminService.getOperationalMetrics();
    return res.status(200).json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const listBookings = async (req, res, next) => {
  try {
    const bookings = await adminService.listBookings(req.query);
    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const assignBooking = async (req, res, next) => {
  try {
    await adminService.assignBooking(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: "Artisan assigned successfully",
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const resolveDispute = async (req, res, next) => {
  try {
    await adminService.resolveDispute(req.params.id, req.user.id, req.body);
    return res.status(200).json({
      success: true,
      message: "Dispute resolved successfully",
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const listKycApplications = async (req, res, next) => {
  try {
    const applications = await adminService.listKyc(req.query.status);
    return res.status(200).json({
      success: true,
      data: applications,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const approveKycApplication = async (req, res, next) => {
  try {
    const result = await adminService.approveKyc(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Artisan approved and activated successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};

export const rejectKycApplication = async (req, res, next) => {
  try {
    const result = await adminService.rejectKyc(
      req.params.id,
      req.user.id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Application rejected with reason.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error, next);
  }
};
