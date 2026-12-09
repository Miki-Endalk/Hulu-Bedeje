import pool from "../config/db.js";

export const findActiveCategories = async () => {
  const { rows } = await pool.query(
    `SELECT
       c.id,
       c.name,
       c.slug,
       c.description,
       c.is_active,
       c.created_at,
       COUNT(a.id) FILTER (WHERE a.is_verified = TRUE)::int AS verified_artisan_count,
       MIN(a.hourly_rate) FILTER (WHERE a.is_verified = TRUE) AS min_hourly_rate
     FROM categories c
     LEFT JOIN artisans a ON a.category_id = c.id
     WHERE c.is_active = TRUE
     GROUP BY c.id
     ORDER BY c.name ASC`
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
