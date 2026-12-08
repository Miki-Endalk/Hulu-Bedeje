import pool from "../config/db.js";

export const findArtisanByUserId = async (userId) => {
  const { rows } = await pool.query(
    "SELECT id, user_id, is_verified FROM artisans WHERE user_id = $1",
    [userId]
  );
  return rows[0] || null;
};

export const findLatestKycByArtisanId = async (artisanId) => {
  const { rows } = await pool.query(
    `SELECT
       id AS "applicationId",
       artisan_id AS "artisanId",
       national_id_number AS "nationalIdNumber",
       residential_document_url AS "residentialDocumentUrl",
       id_card_front_url AS "idCardFrontUrl",
       id_card_back_url AS "idCardBackUrl",
       certificate_url AS "certificateUrl",
       status,
       rejection_reason AS "rejectionReason",
       submitted_at AS "submittedAt",
       reviewed_at AS "reviewedAt"
     FROM kyc_applications
     WHERE artisan_id = $1
     ORDER BY submitted_at DESC, id DESC
     LIMIT 1`,
    [artisanId]
  );
  return rows[0] || null;
};

export const createKycApplication = async ({
  artisanId,
  nationalIdNumber,
  residentialDocumentUrl,
  idCardFrontUrl,
  idCardBackUrl,
  certificateUrl,
}) => {
  const { rows } = await pool.query(
    `INSERT INTO kyc_applications
       (artisan_id, national_id_number, residential_document_url, id_card_front_url, id_card_back_url, certificate_url, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending')
     RETURNING
       id AS "applicationId",
       artisan_id AS "artisanId",
       national_id_number AS "nationalIdNumber",
       status,
       submitted_at AS "submittedAt"`,
    [
      artisanId,
      nationalIdNumber,
      residentialDocumentUrl,
      idCardFrontUrl,
      idCardBackUrl || null,
      certificateUrl || null,
    ]
  );
  return rows[0];
};

