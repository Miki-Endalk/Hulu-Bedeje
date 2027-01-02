import pool from "../config/db.js";

export const getOperationalMetrics = async () => {
  const [usersResult, artisansResult, kycResult, bookingsResult, settlementsResult] =
    await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total_customers
         FROM "user"
         WHERE LOWER(role) = 'customer'`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total_artisans,
           COUNT(*) FILTER (WHERE is_verified = TRUE)::int AS verified_artisans
         FROM artisans`
      ),
      pool.query(
        `SELECT COUNT(*)::int AS pending_kyc
         FROM kyc_applications
         WHERE status = 'pending'`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total_bookings,
           COUNT(*) FILTER (WHERE status = 'REQUESTED')::int AS requested,
           COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::int AS in_progress,
           COUNT(*) FILTER (
             WHERE status IN ('COMPLETED', 'SETTLED', 'REVIEWED')
           )::int AS completed,
           COUNT(*) FILTER (WHERE status = 'DISPUTED')::int AS disputed
         FROM bookings`
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'confirmed')::int AS total_settled_count,
           COALESCE(SUM(amount) FILTER (WHERE status = 'confirmed'), 0) AS total_volume_etb
         FROM settlements`
      ),
    ]);

  const userRow = usersResult.rows[0];
  const artisanRow = artisansResult.rows[0];
  const kycRow = kycResult.rows[0];
  const bookingRow = bookingsResult.rows[0];
  const settlementRow = settlementsResult.rows[0];

  return {
    users: {
      totalCustomers: userRow.total_customers,
      totalArtisans: artisanRow.total_artisans,
      verifiedArtisans: artisanRow.verified_artisans,
      pendingKYC: kycRow.pending_kyc,
    },
    bookings: {
      totalBookings: bookingRow.total_bookings,
      requested: bookingRow.requested,
      inProgress: bookingRow.in_progress,
      completed: bookingRow.completed,
      disputed: bookingRow.disputed,
    },
    settlements: {
      totalSettledCount: settlementRow.total_settled_count,
      totalVolumeETB: Number(Number(settlementRow.total_volume_etb).toFixed(2)),
    },
  };
};

export const listBookingAssignments = async ({
  status,
  categoryId,
  subCity,
  limit,
  offset,
}) => {
  const values = [];
  const conditions = [];

  const addFilter = (column, value) => {
    values.push(value);
    conditions.push(`${column} = $${values.length}`);
  };

  addFilter("b.status", status);
  if (categoryId) addFilter("b.category_id", categoryId);
  if (subCity) addFilter("addr.sub_city", subCity);

  values.push(limit);
  const limitParameter = values.length;
  values.push(offset);
  const offsetParameter = values.length;

  const { rows } = await pool.query(
    `SELECT
       b.id AS "bookingId",
       customer.name AS "customerName",
       c.name AS "category",
       b.description,
       addr.sub_city AS "subCity",
       addr.neighborhood,
       TO_CHAR(b.scheduled_date, 'YYYY-MM-DD') AS "scheduledDate",
       TO_CHAR(b.scheduled_time, 'HH24:MI') AS "scheduledTime",
       b.status
     FROM bookings b
     JOIN "user" customer ON customer.id = b.customer_id
     JOIN categories c ON c.id = b.category_id
     JOIN addresses addr ON addr.id = b.address_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY b.scheduled_date ASC, b.scheduled_time ASC, b.created_at ASC, b.id ASC
     LIMIT $${limitParameter} OFFSET $${offsetParameter}`,
    values
  );

  return rows;
};

export const findBookingForAssignment = async (bookingId, client) => {
  const { rows } = await client.query(
    `SELECT id, category_id, artisan_id, status
     FROM bookings
     WHERE id = $1
     FOR UPDATE`,
    [bookingId]
  );

  return rows[0] || null;
};

export const findVerifiedArtisanForAssignment = async (artisanId, client) => {
  const { rows } = await client.query(
    `SELECT id, category_id, is_verified
     FROM artisans
     WHERE id = $1
     FOR SHARE`,
    [artisanId]
  );

  return rows[0] || null;
};

export const assignArtisanToBooking = async (
  { bookingId, artisanId, categoryId },
  client
) => {
  const { rows } = await client.query(
    `UPDATE bookings
     SET artisan_id = $2,
         status = 'ASSIGNED',
         updated_at = NOW()
     WHERE id = $1
       AND status = 'REQUESTED'
       AND artisan_id IS NULL
       AND category_id = $3
     RETURNING id, artisan_id, status`,
    [bookingId, artisanId, categoryId]
  );

  return rows[0] || null;
};

export const findDisputeForResolution = async (disputeId, client) => {
  const { rows } = await client.query(
    `SELECT
       d.id,
       d.booking_id,
       d.status,
       b.customer_id,
       a.user_id AS artisan_user_id
     FROM disputes d
     JOIN bookings b ON b.id = d.booking_id
     LEFT JOIN artisans a ON a.id = b.artisan_id
     WHERE d.id = $1
     FOR UPDATE OF d`,
    [disputeId]
  );

  return rows[0] || null;
};

export const resolveDisputeRecord = async (
  { disputeId, resolution, resolvedBy },
  client
) => {
  const { rows } = await client.query(
    `UPDATE disputes
     SET status = 'resolved',
         resolution = $2,
         resolved_by = $3,
         resolved_at = NOW()
     WHERE id = $1
     RETURNING id, booking_id, status, resolution, resolved_by, resolved_at`,
    [disputeId, resolution, resolvedBy]
  );

  return rows[0] || null;
};

export const createAuditLog = async (
  { userId, action, entityType, entityId, previousValue, newValue },
  client
) => {
  await client.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, previous_value, new_value)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, action, entityType, entityId, previousValue, newValue]
  );
};

export const createNotification = async (
  { userId, type, title, message },
  client
) => {
  await client.query(
    `INSERT INTO notifications (user_id, type, title, message)
     VALUES ($1, $2, $3, $4)`,
    [userId, type, title, message]
  );
};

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
