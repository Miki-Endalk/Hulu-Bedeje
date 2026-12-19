import pool from "../config/db.js";

export const findActiveCategory = async (categoryId, client = pool) => {
  const { rows } = await client.query(
    "SELECT id FROM categories WHERE id = $1 AND is_active = TRUE",
    [categoryId]
  );

  return rows[0] || null;
};

export const findByUserId = async (userId, client = pool) => {
  const { rows } = await client.query(
    "SELECT id FROM artisans WHERE user_id = $1",
    [userId]
  );

  return rows[0] || null;
};

export const createArtisan = async (artisan, client) => {
  const { rows } = await client.query(
    `INSERT INTO artisans
       (user_id, category_id, experience_years, service_area, bio, is_verified)
     VALUES ($1, $2, $3, $4, $5, FALSE)
     RETURNING *`,
    [
      artisan.userId,
      artisan.categoryId,
      artisan.experienceYears,
      artisan.serviceArea,
      artisan.bio,
    ]
  );

  return rows[0];
};

export const updateUserRole = async (userId, client) => {
  await client.query(
    `UPDATE "user"
     SET role = 'artisan'
     WHERE id = $1 AND role <> 'artisan'`,
    [userId]
  );
};

export const findProfileByUserId = async (userId) => {
  const { rows } = await pool.query(
    `SELECT artisan.*, category.name AS category_name, category.slug AS category_slug,
            latest_kyc.status AS kyc_status,
            latest_kyc.id AS kyc_application_id,
            latest_kyc.rejection_reason AS kyc_rejection_reason,
            latest_kyc.submitted_at AS kyc_submitted_at,
            latest_kyc.reviewed_at AS kyc_reviewed_at
     FROM artisans AS artisan
     JOIN categories AS category ON category.id = artisan.category_id
     LEFT JOIN LATERAL (
       SELECT id, status, rejection_reason, submitted_at, reviewed_at
       FROM kyc_applications
       WHERE artisan_id = artisan.id
       ORDER BY submitted_at DESC, id DESC
       LIMIT 1
     ) AS latest_kyc ON TRUE
     WHERE artisan.user_id = $1`,
    [userId]
  );

  return rows[0] || null;
};

export const updateProfileByUserId = async (userId, updates) => {
  const columnByField = {
    experience_years: "experience_years",
    service_area: "service_area",
    bio: "bio",
    availability_status: "availability_status",
  };
  const values = [];
  const assignments = Object.entries(updates).map(([field, value]) => {
    values.push(value);
    return `${columnByField[field]} = $${values.length}`;
  });
  values.push(userId);

  const { rows } = await pool.query(
    `UPDATE artisans
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE user_id = $${values.length}
     RETURNING *`,
    values
  );

  return rows[0] || null;
};

export const findPublicProfileById = async (artisanId) => {
  const { rows } = await pool.query(
    `SELECT
       artisan.id,
       "user".name,
       category.name AS category,
       artisan.bio,
       artisan.service_area,
       artisan.experience_years,
       artisan.rating,
       artisan.review_count,
       artisan.hourly_rate,
       artisan.availability_status
     FROM artisans AS artisan
     JOIN "user" ON "user".id = artisan.user_id
     JOIN categories AS category ON category.id = artisan.category_id
     WHERE artisan.id = $1`,
    [artisanId]
  );

  return rows[0] || null;
};
