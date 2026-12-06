import pool from "../config/db.js";

export const findActiveCategories = async () => {
  const { rows } = await pool.query(
    `SELECT id, name, slug, description, is_active, created_at
     FROM categories
     WHERE is_active = TRUE
     ORDER BY name ASC`
  );

  return rows;
};

export const findActiveCategoryById = async (id) => {
  const { rows } = await pool.query(
    `SELECT id, name, slug, description, is_active, created_at
     FROM categories
     WHERE id = $1 AND is_active = TRUE`,
    [id]
  );

  return rows[0] || null;
};
