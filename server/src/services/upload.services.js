
import supabase from "../config/supabase.js";
import { randomUUID } from "node:crypto";

const BUCKET_NAME = "kyc-documents";

export const uploadKycFile = async (
  file,
  artisanId,
  applicationId
) => {
  const extension = file.mimetype === "image/jpeg"
    ? "jpg"
    : file.mimetype === "image/png"
      ? "png"
      : "pdf";

  const filePath = `${artisanId}/${applicationId}/${randomUUID()}.${extension}`;

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(`File upload failed: ${error.message}`);
  }

  return data.path;
};
