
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

export const submitKycApplication = async (userId, payload) => {
  const {
    nationalIdNumber,
    residentialDocument,
    idCardFront,
    idCardBack,
    certificate,
  } = payload;

  // 1. Validate required fields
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

  // 2. Find the artisan profile belonging to this user
  const artisan = await artisansService.getMyArtisanProfile(userId);

  // 3. Generate an application ID before uploading
  const applicationId = randomUUID();

  const uploadedPaths = [];

  try {
    // 4. Upload documents to private Supabase Storage
    const residentialDocumentPath = await uploadKycFile(
      residentialDocument,
      artisan.id,
      applicationId
    );
    uploadedPaths.push(residentialDocumentPath);

    const idCardFrontPath = await uploadKycFile(
      idCardFront,
      artisan.id,
      applicationId
    );
    uploadedPaths.push(idCardFrontPath);

    const idCardBackPath = await uploadKycFile(
      idCardBack,
      artisan.id,
      applicationId
    );
    uploadedPaths.push(idCardBackPath);

    const certificatePath = await uploadKycFile(
      certificate,
      artisan.id,
      applicationId
    );
    uploadedPaths.push(certificatePath);

    // 5. Save application details in PostgreSQL
    const application = await kycRepository.createKycApplication({
      applicationId,
      artisanId: artisan.id,
      nationalIdNumber: nationalIdNumber.trim(),
      residentialDocumentPath,
      idCardFrontPath,
      idCardBackPath,
      certificatePath,
    });

    return application;
  } catch (error) {
    // 6. Clean up uploaded files if submission fails
    if (uploadedPaths.length > 0) {
      const { error: cleanupError } = await import("../config/supabase.js")
        .then(({ default: supabase }) =>
          supabase.storage
            .from("kyc-documents")
            .remove(uploadedPaths)
        );

      if (cleanupError) {
        console.error("KYC file cleanup failed:", cleanupError);
      }
    }

    throw error;
  }
};
