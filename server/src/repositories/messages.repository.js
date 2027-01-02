import pool from "../config/db.js";

const mapCreatedMessage = (row) => {
  if (!row) return null;

  return {
    messageId: row.id,
    bookingId: row.booking_id,
    senderId: row.sender_id,
    receiverId: row.receiver_id,
    message: row.message,
    createdAt: row.created_at,
  };
};

const mapConversationMessage = (row) => {
  if (!row) return null;

  return {
    id: row.id,
    bookingId: row.booking_id,
    senderId: row.sender_id,
    receiverId: row.receiver_id,
    senderRole: row.sender_role,
    message: row.message,
    createdAt: row.created_at,
  };
};

export const findBookingParticipants = async (bookingId) => {
  const { rows } = await pool.query(
    `SELECT
       b.id,
       b.customer_id,
       b.artisan_id,
       b.status,
       a.user_id AS artisan_user_id
     FROM bookings b
     LEFT JOIN artisans a ON a.id = b.artisan_id
     WHERE b.id = $1`,
    [bookingId]
  );

  return rows[0] || null;
};

export const createMessage = async ({
  bookingId,
  senderId,
  receiverId,
  message,
}) => {
  const { rows } = await pool.query(
    `INSERT INTO messages (booking_id, sender_id, receiver_id, message)
     VALUES ($1, $2, $3, $4)
     RETURNING id, booking_id, sender_id, receiver_id, message, created_at`,
    [bookingId, senderId, receiverId, message]
  );

  return mapCreatedMessage(rows[0]);
};

export const findMessagesByBookingId = async (bookingId) => {
  const { rows } = await pool.query(
    `SELECT
       m.id,
       m.booking_id,
       m.sender_id,
       m.receiver_id,
       sender.role AS sender_role,
       m.message,
       m.created_at
     FROM messages m
     JOIN "user" sender ON sender.id = m.sender_id
     WHERE m.booking_id = $1
     ORDER BY m.created_at ASC, m.id ASC`,
    [bookingId]
  );

  return rows.map(mapConversationMessage);
};
