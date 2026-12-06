
import pool from "../config/db.js";

export const createKycApplication = async ({
  applicationId,
  artisanId,
  nationalIdNumber,
  residentialDocumentPath,
  idCardFrontPath,
  idCardBackPath,
  certificatePath,
}) => {
  const query = `
    INSERT INTO kyc_applications (
      id,
      artisan_id,
      national_id_number,
      residential_document_url,
      id_card_front_url,
      id_card_back_url,
      certificate_url
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, status, submitted_at;
  `;

  const values = [
    applicationId,
    artisanId,
    nationalIdNumber,
    residentialDocumentPath,
    idCardFrontPath,
    idCardBackPath,
    certificatePath,
  ];

  const { rows } = await pool.query(query, values);

  return rows[0];
};
