import * as kycRepository from "../repositories/kyc.repository.js";

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

export const submitKycApplication = async (userId, payload = {}) => {
  const artisan = await kycRepository.findArtisanByUserId(userId);
  if (!artisan) {
    throw createAppError(
      "Create an artisan profile before submitting KYC.",
      404,
      "ARTISAN_NOT_FOUND"
    );
  }

  const latest = await kycRepository.findLatestKycByArtisanId(artisan.id);
  if (latest && latest.status === "pending") {
    throw createAppError(
      "You already have a pending KYC application under review.",
      409,
      "KYC_ALREADY_PENDING"
    );
  }
  if (latest && latest.status === "approved") {
    throw createAppError(
      "Your KYC is already approved.",
      409,
      "KYC_ALREADY_APPROVED"
    );
  }

  const {
    nationalIdNumber,
    residentialDocumentUrl,
    idCardFrontUrl,
    idCardBackUrl,
    certificateUrl,
  } = payload;

  if (
    !nationalIdNumber?.trim() ||
    !residentialDocumentUrl?.trim() ||
    !idCardFrontUrl?.trim()
  ) {
    throw createAppError(
      "nationalIdNumber, residentialDocumentUrl, and idCardFrontUrl are required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  return kycRepository.createKycApplication({
    artisanId: artisan.id,
    nationalIdNumber: nationalIdNumber.trim(),
    residentialDocumentUrl: residentialDocumentUrl.trim(),
    idCardFrontUrl: idCardFrontUrl.trim(),
    idCardBackUrl: idCardBackUrl?.trim() || null,
    certificateUrl: certificateUrl?.trim() || null,
  });
};

export const getMyKycStatus = async (userId) => {
  const artisan = await kycRepository.findArtisanByUserId(userId);
  if (!artisan) {
    throw createAppError("Artisan profile not found.", 404, "ARTISAN_NOT_FOUND");
  }

  return kycRepository.findLatestKycByArtisanId(artisan.id);
};

