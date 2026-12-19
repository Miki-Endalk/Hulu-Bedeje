import pool from "../config/db.js";

export const listKycApplications = async (status = "pending") => {
  const params = [];
  let whereClause = "";

  if (status && status !== "all") {
    params.push(status);
    whereClause = "WHERE k.status = $1";
  }

  const { rows } = await pool.query(
    `SELECT
       k.id AS "applicationId",
       k.artisan_id AS "artisanId",
       u.name AS "name",
       u.email AS "email",
       c.name AS "category",
       a.service_area AS "serviceArea",
       a.experience_years AS "experienceYears",
       k.national_id_number AS "nationalIdNumber",
       k.residential_document_url AS "residentialDocumentUrl",
       k.id_card_front_url AS "idCardFrontUrl",
       k.id_card_back_url AS "idCardBackUrl",
       k.certificate_url AS "certificateUrl",
       k.status,
       k.rejection_reason AS "rejectionReason",
       k.submitted_at AS "submittedAt",
       k.reviewed_at AS "reviewedAt"
     FROM kyc_applications k
     JOIN artisans a ON a.id = k.artisan_id
     JOIN "user" u ON u.id = a.user_id
     JOIN categories c ON c.id = a.category_id
     ${whereClause}
     ORDER BY k.submitted_at DESC`,
    params
  );

  return rows;
};

export const approveKycApplication = async (applicationId, adminUserId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows: kycRows } = await client.query(
      `UPDATE kyc_applications
       SET status = 'approved',
           rejection_reason = NULL,
           reviewed_by = $2,
           reviewed_at = NOW()
       WHERE id = $1 AND status = 'pending'
       RETURNING id, artisan_id`,
      [applicationId, adminUserId]
    );

    const kyc = kycRows[0];
    if (!kyc) {
      await client.query("ROLLBACK");
      return null;
    }

    const { rows: artisanRows } = await client.query(
      `UPDATE artisans
       SET is_verified = TRUE, updated_at = NOW()
       WHERE id = $1
       RETURNING id, user_id`,
      [kyc.artisan_id]
    );

    const artisan = artisanRows[0];
    if (artisan) {
      await client.query(
        `UPDATE "user" SET role = 'artisan' WHERE id = $1 AND role <> 'artisan'`,
        [artisan.user_id]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, previous_value, new_value)
       VALUES ($1, 'APPROVE_KYC', 'kyc_applications', $2, 'pending', 'approved')`,
      [adminUserId, applicationId]
    );

    await client.query("COMMIT");
    return kyc;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const rejectKycApplication = async (
  applicationId,
  adminUserId,
  rejectionReason
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows: kycRows } = await client.query(
      `UPDATE kyc_applications
       SET status = 'rejected',
           rejection_reason = $2,
           reviewed_by = $3,
           reviewed_at = NOW()
       WHERE id = $1 AND status = 'pending'
       RETURNING id, artisan_id`,
      [applicationId, rejectionReason, adminUserId]
    );

    const kyc = kycRows[0];
    if (!kyc) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      `UPDATE artisans SET is_verified = FALSE, updated_at = NOW() WHERE id = $1`,
      [kyc.artisan_id]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, previous_value, new_value)
       VALUES ($1, 'REJECT_KYC', 'kyc_applications', $2, 'pending', $3)`,
      [adminUserId, applicationId, rejectionReason]
    );

    await client.query("COMMIT");
    return kyc;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

