import pool from "../config/db.js";

const mapDisputeDetail = (row) => {
  if (!row) return null;

  return {
    id: row.id,
    bookingId: row.booking_id,
    reason: row.reason,
    description: row.description,
    status: row.status,
    resolution: row.resolution,
  };
};

export const findBookingForDispute = async (bookingId, client) => {
  const { rows } = await client.query(
    `SELECT
       b.id,
       b.customer_id,
       b.artisan_id,
       b.status,
       a.user_id AS artisan_user_id
     FROM bookings b
     LEFT JOIN artisans a ON a.id = b.artisan_id
     WHERE b.id = $1
     FOR UPDATE OF b`,
    [bookingId]
  );

  return rows[0] || null;
};

export const createDispute = async (
  { bookingId, createdBy, reason, description },
  client
) => {
  const { rows } = await client.query(
    `INSERT INTO disputes (booking_id, created_by, reason, description, status)
     VALUES ($1, $2, $3, $4, 'opened')
     RETURNING id, status`,
    [bookingId, createdBy, reason, description]
  );

  return rows[0];
};

export const markBookingDisputed = async (bookingId, client) => {
  const { rows } = await client.query(
    `UPDATE bookings
     SET status = 'DISPUTED',
         updated_at = NOW()
     WHERE id = $1
     RETURNING status`,
    [bookingId]
  );

  return rows[0] || null;
};

export const findAdminUserIds = async (client) => {
  const { rows } = await client.query(
    `SELECT id
     FROM "user"
     WHERE LOWER(role) IN ('admin', 'administrator')`
  );

  return rows.map((row) => row.id);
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

export const findDisputeById = async (disputeId) => {
  const { rows } = await pool.query(
    `SELECT
       d.id,
       d.booking_id,
       d.created_by,
       d.reason,
       d.description,
       d.status,
       d.resolution,
       b.customer_id,
       a.user_id AS artisan_user_id
     FROM disputes d
     JOIN bookings b ON b.id = d.booking_id
     LEFT JOIN artisans a ON a.id = b.artisan_id
     WHERE d.id = $1`,
    [disputeId]
  );

  if (!rows[0]) return null;

  return {
    createdBy: rows[0].created_by,
    customerId: rows[0].customer_id,
    artisanUserId: rows[0].artisan_user_id,
    detail: mapDisputeDetail(rows[0]),
  };
};
