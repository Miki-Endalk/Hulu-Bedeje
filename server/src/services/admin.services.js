import * as adminRepository from "../repositories/admin.repository.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

export const listKyc = async (status = "pending") => {
  const allowed = ["pending", "approved", "rejected", "all"];
  const normalized = allowed.includes(status) ? status : "pending";
  return adminRepository.listKycApplications(normalized);
};

export const approveKyc = async (applicationId, adminUserId) => {
  if (!UUID_REGEX.test(applicationId ?? "")) {
    throw createAppError("Invalid application ID.", 400, "INVALID_ID");
  }

  const updated = await adminRepository.approveKycApplication(
    applicationId,
    adminUserId
  );
  if (!updated) {
    throw createAppError(
      "Pending KYC application not found.",
      404,
      "KYC_NOT_FOUND"
    );
  }
  return updated;
};

export const rejectKyc = async (applicationId, adminUserId, payload = {}) => {
  if (!UUID_REGEX.test(applicationId ?? "")) {
    throw createAppError("Invalid application ID.", 400, "INVALID_ID");
  }

  const reason = payload?.rejectionReason?.trim();
  if (!reason) {
    throw createAppError(
      "rejectionReason is required to reject an application.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const updated = await adminRepository.rejectKycApplication(
    applicationId,
    adminUserId,
    reason
  );
  if (!updated) {
    throw createAppError(
      "Pending KYC application not found.",
      404,
      "KYC_NOT_FOUND"
    );
  }
  return updated;
};

