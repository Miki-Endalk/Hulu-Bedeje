
import { randomUUID } from "node:crypto";

import * as artisansService from "./artisans.services.js";
import * as kycRepository from "../repositories/kyc.repository.js";
import { uploadKycFile } from "./upload.services.js";

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

// SUBMIT KYC APPLICATION
export const submitKycApplication = async (userId, payload) => {
  const {
    nationalIdNumber,
    residentialDocument,
    idCardFront,
    idCardBack,
    certificate,
  } = payload;

  if (
    typeof nationalIdNumber !== "string" ||
    !nationalIdNumber.trim()
  ) {
    throw createAppError(
      "National ID number is required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const requiredFiles = {
    residentialDocument,
    idCardFront,
    idCardBack,
    certificate,
  };

  for (const [field, file] of Object.entries(requiredFiles)) {
    if (!file) {
      throw createAppError(
        `${field} is required.`,
        400,
        "VALIDATION_ERROR"
      );
    }
  }

  const artisan = await artisansService.getMyArtisanProfile(userId);

  const applicationId = randomUUID();
  const uploadedPaths = [];

  try {
    const residentialDocumentPath = await uploadKycFile(
      residentialDocument, artisan.id, applicationId
    );
    uploadedPaths.push(residentialDocumentPath);

    const idCardFrontPath = await uploadKycFile(
      idCardFront, artisan.id, applicationId
    );
    uploadedPaths.push(idCardFrontPath);

    const idCardBackPath = await uploadKycFile(
      idCardBack, artisan.id, applicationId
    );
    uploadedPaths.push(idCardBackPath);

    const certificatePath = await uploadKycFile(
      certificate, artisan.id, applicationId
    );
    uploadedPaths.push(certificatePath);

    return await kycRepository.createKycApplication({
      applicationId,
      artisanId: artisan.id,
      nationalIdNumber: nationalIdNumber.trim(),
      residentialDocumentPath,
      idCardFrontPath,
      idCardBackPath,
      certificatePath,
    });
  } catch (error) {
    if (uploadedPaths.length > 0) {
      const { error: cleanupError } = await import("../config/supabase.js")
        .then(({ default: supabase }) =>
          supabase.storage.from("kyc-documents").remove(uploadedPaths)
        );

      if (cleanupError) {
        console.error("KYC file cleanup failed:", cleanupError);
      }
    }

    throw error;
  }
};

// ARTISAN: GET MY KYC STATUS
export const getMyKycStatus = async (userId) => {
  const application = await kycRepository.getApplicationByArtisanUserId(userId);

  if (!application) {
    throw createAppError(
      "No KYC application found.",
      404,
      "KYC_NOT_FOUND"
    );
  }

  return {
    applicationId: application.id,
    status: application.status,
    submittedAt: application.submitted_at,
    reviewedAt: application.reviewed_at,
    rejectionReason: application.rejection_reason,
  };
};

// ADMIN: LIST KYC APPLICATIONS
export const getKycApplications = async ({
  status,
  page = 1,
  limit = 20,
} = {}) => {
  const allowedStatuses = ["pending", "approved", "rejected"];

  if (status && !allowedStatuses.includes(status)) {
    throw createAppError(
      "Invalid KYC status.",
      400,
      "VALIDATION_ERROR"
    );
  }

  page = Number(page);
  limit = Number(limit);

  if (
    !Number.isInteger(page) || page < 1 ||
    !Number.isInteger(limit) || limit < 1 || limit > 100
  ) {
    throw createAppError(
      "Invalid pagination parameters.",
      400,
      "VALIDATION_ERROR"
    );
  }

  return kycRepository.getKycApplications({
    status,
    limit,
    offset: (page - 1) * limit,
  });
};

// ADMIN: GET APPLICATION DETAILS
export const getKycApplicationById = async (applicationId) => {
  const application = await kycRepository.getApplicationById(applicationId);

  if (!application) {
    throw createAppError(
      "KYC application not found.",
      404,
      "KYC_NOT_FOUND"
    );
  }

  return application;
};

// ADMIN: APPROVE APPLICATION
export const approveKycApplication = async (applicationId, adminId) => {
  const application = await kycRepository.approveApplication(
    applicationId,
    adminId
  );

  if (!application) {
    throw createAppError(
      "Application not found or is no longer pending.",
      404,
      "KYC_NOT_FOUND"
    );
  }

  return application;
};

// ADMIN: REJECT APPLICATION
export const rejectKycApplication = async (
  applicationId,
  adminId,
  reason
) => {
  if (typeof reason !== "string" || !reason.trim()) {
    throw createAppError(
      "Rejection reason is required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const application = await kycRepository.rejectApplication(
    applicationId,
    adminId,
    reason.trim()
  );

  if (!application) {
    throw createAppError(
      "Application not found or is no longer pending.",
      404,
      "KYC_NOT_FOUND"
    );
  }

  return application;
};
