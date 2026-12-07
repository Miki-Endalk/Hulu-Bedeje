
import pool from "../config/db.js";

// CREATE KYC APPLICATION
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
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    applicationId,
    artisanId,
    nationalIdNumber,
    residentialDocumentPath,
    idCardFrontPath,
    idCardBackPath,
    certificatePath,
  ]);

  return rows[0];
};

// GET ARTISAN'S LATEST KYC APPLICATION
export const getApplicationByArtisanUserId = async (userId) => {
  const query = `
    SELECT k.*
    FROM kyc_applications k
    JOIN artisans a ON a.id = k.artisan_id
    WHERE a.user_id = $1
    ORDER BY k.submitted_at DESC
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [userId]);
  return rows[0] || null;
};

// ADMIN: LIST KYC APPLICATIONS
export const getKycApplications = async ({
  status,
  limit,
  offset,
}) => {
  const query = `
    SELECT
      k.id AS "applicationId",
      a.id AS "artisanId",
      u.name,
      k.national_id_number AS "nationalIdNumber",
      c.name AS category,
      k.status
    FROM kyc_applications k
    JOIN artisans a ON a.id = k.artisan_id
    JOIN "user" u ON u.id = a.user_id
    JOIN categories c ON c.id = a.category_id
    WHERE ($1::varchar IS NULL OR k.status = $1)
    ORDER BY k.submitted_at DESC
    LIMIT $2 OFFSET $3
  `;

  const { rows } = await pool.query(query, [
    status || null,
    limit,
    offset,
  ]);

  return rows;
};

// ADMIN: GET KYC APPLICATION DETAILS
export const getApplicationById = async (applicationId) => {
  const query = `
    SELECT
      k.id AS "applicationId",
      a.id AS "artisanId",
      u.id AS "userId",
      u.name AS "fullName",
      u.email,
      c.id AS "categoryId",
      c.name AS "categoryName",
      a.experience_years AS "experienceYears",
      a.service_area AS "serviceArea",
      a.bio,
      k.national_id_number AS "nationalIdNumber",
      k.id_card_front_url AS "idCardFrontUrl",
      k.id_card_back_url AS "idCardBackUrl",
      k.residential_document_url AS "residentialDocumentUrl",
      k.certificate_url AS "certificateUrl",
      k.status,
      k.rejection_reason AS "rejectionReason",
      k.reviewed_by AS "reviewedBy",
      k.submitted_at AS "submittedAt",
      k.reviewed_at AS "reviewedAt"
    FROM kyc_applications k
    JOIN artisans a ON a.id = k.artisan_id
    JOIN "user" u ON u.id = a.user_id
    JOIN categories c ON c.id = a.category_id
    WHERE k.id = $1
  `;

  const { rows } = await pool.query(query, [applicationId]);

  if (!rows[0]) return null;

  const row = rows[0];

  return {
    applicationId: row.applicationId,
    artisanId: row.artisanId,
    applicant: {
      userId: row.userId,
      fullName: row.fullName,
      email: row.email,
    },
    serviceProfile: {
      category: {
        id: row.categoryId,
        name: row.categoryName,
      },
      experienceYears: row.experienceYears,
      serviceArea: row.serviceArea,
      bio: row.bio,
    },
    nationalIdNumber: row.nationalIdNumber,
    documents: {
      idCardFrontUrl: row.idCardFrontUrl,
      idCardBackUrl: row.idCardBackUrl,
      residentialDocumentUrl: row.residentialDocumentUrl,
      certificateUrl: row.certificateUrl,
    },
    status: row.status,
    rejectionReason: row.rejectionReason,
    reviewedBy: row.reviewedBy,
    submittedAt: row.submittedAt,
    reviewedAt: row.reviewedAt,
  };
};

// ADMIN: APPROVE KYC APPLICATION
export const approveApplication = async (applicationId, adminId) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT artisan_id
       FROM kyc_applications
       WHERE id = $1 AND status = 'pending'
       FOR UPDATE`,
      [applicationId]
    );

    if (!result.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    const artisanId = result.rows[0].artisan_id;

    await client.query(
      `UPDATE kyc_applications
       SET status = 'approved',
           reviewed_by = $2,
           reviewed_at = NOW()
       WHERE id = $1`,
      [applicationId, adminId]
    );

    await client.query(
      `UPDATE artisans
       SET is_verified = TRUE,
           updated_at = NOW()
       WHERE id = $1`,
      [artisanId]
    );

    await client.query(
      `UPDATE "user"
       SET role = 'artisan'
       WHERE id = (
         SELECT user_id FROM artisans WHERE id = $1
       )`,
      [artisanId]
    );

    await client.query("COMMIT");

    return {
      applicationId,
      status: "approved",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// ADMIN: REJECT KYC APPLICATION
export const rejectApplication = async (
  applicationId,
  adminId,
  reason
) => {
  const query = `
    UPDATE kyc_applications
    SET status = 'rejected',
        rejection_reason = $3,
        reviewed_by = $2,
        reviewed_at = NOW()
    WHERE id = $1
      AND status = 'pending'
    RETURNING id, status, rejection_reason
  `;

  const { rows } = await pool.query(query, [
    applicationId,
    adminId,
    reason,
  ]);

  return rows[0] || null;
};
