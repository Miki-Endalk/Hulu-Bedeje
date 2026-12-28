import pool from "../config/db.js";

const mapNotificationRow = (row) => {
  if (!row) return null;

  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
};

export const findNotificationsByUserId = async ({
  userId,
  isRead = null,
  limit = 20,
}) => {
  const conditions = ["user_id = $1"];
  const values = [userId];

  if (typeof isRead === "boolean") {
    values.push(isRead);
    conditions.push(`is_read = $${values.length}`);
  }

  values.push(limit);

  const { rows } = await pool.query(
    `SELECT id, type, title, message, is_read, created_at
     FROM notifications
     WHERE ${conditions.join(" AND ")}
     ORDER BY created_at DESC, id DESC
     LIMIT $${values.length}`,
    values
  );

  return rows.map(mapNotificationRow);
};

export const markNotificationAsRead = async (id, userId) => {
  const { rows } = await pool.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = $1
       AND user_id = $2
     RETURNING id, is_read`,
    [id, userId]
  );

  return rows[0] || null;
};

export const markAllNotificationsAsRead = async (userId) => {
  const result = await pool.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE user_id = $1
       AND is_read = FALSE`,
    [userId]
  );

  return result.rowCount;
};