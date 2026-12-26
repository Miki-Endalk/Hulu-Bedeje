import pool from "../config/db.js";

const formatSettlementDetail = (row) => {
  if (!row) return null;

  const hoursWorked =
    row.started_at && row.completed_at
      ? Number(
          (
            Math.max(
              0,
              new Date(row.completed_at).getTime() -
                new Date(row.started_at).getTime()
            ) / 3600000
          ).toFixed(4)
        )
      : 0;

  return {
    settlementId: row.settlement_id,
    bookingId: row.booking_id,
    hourlyRate:
      row.hourly_rate !== null && row.hourly_rate !== undefined
        ? Number(row.hourly_rate)
        : null,
    hoursWorked,
    laborAmount: Number(row.labor_amount),
    platformFee: Number(row.platform_fee),
    amount: Number(row.amount),
    paymentMethod: row.payment_method,
    status: row.status,
    confirmedBy: row.confirmed_by,
    confirmedAt: row.confirmed_at,
  };
};

export const findSettlementByBookingId = async (bookingId) => {
  const { rows } = await pool.query(
    `SELECT
       s.id AS settlement_id,
       s.booking_id,
       s.labor_amount,
       s.platform_fee,
       s.amount,
       s.payment_method,
       s.status,
       s.confirmed_by,
       s.confirmed_at,
       b.customer_id,
       b.started_at,
       b.completed_at,
       a.user_id AS artisan_user_id,
       a.hourly_rate
     FROM settlements s
     JOIN bookings b ON b.id = s.booking_id
     LEFT JOIN artisans a ON a.id = b.artisan_id
     WHERE s.booking_id = $1`,
    [bookingId]
  );

  if (!rows[0]) return null;

  return {
    customerId: rows[0].customer_id,
    artisanUserId: rows[0].artisan_user_id,
    detail: formatSettlementDetail(rows[0]),
  };
};

export const findSettlementForUpdate = async (settlementId, client) => {
  const { rows } = await client.query(
    `SELECT
       s.id AS settlement_id,
       s.booking_id,
       s.labor_amount,
       s.platform_fee,
       s.amount,
       s.payment_method,
       s.status AS settlement_status,
       b.customer_id,
       b.status AS booking_status,
       a.user_id AS artisan_user_id
     FROM settlements s
     JOIN bookings b ON b.id = s.booking_id
     LEFT JOIN artisans a ON a.id = b.artisan_id
     WHERE s.id = $1
     FOR UPDATE OF s, b`,
    [settlementId]
  );

  return rows[0] || null;
};

export const confirmSettlement = async (
  { settlementId, paymentMethod, confirmedBy },
  client
) => {
  const { rows } = await client.query(
    `UPDATE settlements
     SET status = 'confirmed',
         payment_method = $2,
         confirmed_by = $3,
         confirmed_at = NOW()
     WHERE id = $1
     RETURNING
       id AS settlement_id,
       labor_amount,
       platform_fee,
       amount,
       payment_method,
       status,
       confirmed_at`,
    [settlementId, paymentMethod, confirmedBy]
  );

  return rows[0] || null;
};

export const markBookingSettled = async (bookingId, client) => {
  const { rows } = await client.query(
    `UPDATE bookings
     SET status = 'SETTLED',
         updated_at = NOW()
     WHERE id = $1
     RETURNING status`,
    [bookingId]
  );

  return rows[0] || null;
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
