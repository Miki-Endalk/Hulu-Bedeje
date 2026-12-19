import pool from "../config/db.js";

export const findActiveServices = async (categoryId = null) => {
  const params = [];
  let whereClause = "WHERE s.is_active = TRUE AND c.is_active = TRUE";

  if (categoryId) {
    params.push(categoryId);
    whereClause += ` AND s.category_id = $${params.length}`;
  }

  const { rows } = await pool.query(
    `SELECT
       s.id,
       s.category_id AS "categoryId",
       c.slug AS "categorySlug",
       c.name AS "categoryName",
       s.name,
       s.description,
       s.typical_rate_range AS "typicalRateRange",
       s.created_at AS "createdAt"
     FROM services s
     JOIN categories c ON c.id = s.category_id
     ${whereClause}
     ORDER BY c.name ASC, s.created_at ASC`,
    params
  );

  return rows;
};

