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
       (user_id, category_id, experience_years, service_area, bio, latitude, longitude, is_verified)
     VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE)
     RETURNING *`,
    [
      artisan.userId,
      artisan.categoryId,
      artisan.experienceYears,
      artisan.serviceArea,
      artisan.bio,
      artisan.latitude ?? null,
      artisan.longitude ?? null,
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
    latitude: "latitude",
    longitude: "longitude",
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

export const findAddressCoordinatesByIdAndUserId = async (addressId, userId) => {
  const { rows } = await pool.query(
    `SELECT id, latitude, longitude
     FROM addresses
     WHERE id = $1
       AND user_id = $2
       AND is_deleted = FALSE`,
    [addressId, userId]
  );

  return rows[0] || null;
};

export const findVerifiedArtisans = async ({
  categoryId = null,
  serviceArea = null,
  availabilityStatus = null,
  availableOnly = false,
  search = null,
  origin = null,
} = {}) => {
  const conditions = ["artisan.is_verified = TRUE"];
  const values = [];

  if (categoryId) {
    values.push(categoryId);
    conditions.push(`artisan.category_id = $${values.length}`);
  }

  if (serviceArea) {
    values.push(`%${serviceArea}%`);
    conditions.push(`artisan.service_area ILIKE $${values.length}`);
  }

  if (availabilityStatus) {
    values.push(availabilityStatus);
    conditions.push(`artisan.availability_status = $${values.length}`);
  } else if (availableOnly) {
    conditions.push("artisan.availability_status = 'available'");
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(
      `(u.name ILIKE $${values.length} OR category.name ILIKE $${values.length} OR COALESCE(artisan.bio, '') ILIKE $${values.length})`
    );
  }

  let distanceSelect = "";
  let orderBy = "artisan.rating DESC, artisan.review_count DESC, u.name ASC";

  if (origin) {
    values.push(origin.longitude);
    const lonParam = values.length;
    values.push(origin.latitude);
    const latParam = values.length;

    // PostGIS ST_MakePoint takes (longitude, latitude); geography returns meters
    distanceSelect = `,
       CASE
         WHEN artisan.latitude IS NOT NULL AND artisan.longitude IS NOT NULL THEN
           ROUND(
             (
               ST_Distance(
                 ST_SetSRID(
                   ST_MakePoint($${lonParam}::double precision, $${latParam}::double precision),
                   4326
                 )::geography,
                 ST_SetSRID(
                   ST_MakePoint(artisan.longitude::double precision, artisan.latitude::double precision),
                   4326
                 )::geography
               ) / 1000.0
             )::numeric,
             2
           )::float
         ELSE NULL
       END AS distance_km`;
    orderBy =
      "distance_km ASC NULLS LAST, artisan.rating DESC, artisan.review_count DESC, u.name ASC";
  }

  const { rows } = await pool.query(
    `SELECT
       artisan.id,
       artisan.user_id,
       u.name,
       u.image,
       artisan.category_id,
       category.name AS category_name,
       category.slug AS category_slug,
       artisan.experience_years,
       artisan.service_area,
       artisan.bio,
       artisan.rating,
       artisan.review_count,
       artisan.hourly_rate,
       artisan.availability_status,
       artisan.is_verified,
       artisan.latitude,
       artisan.longitude${distanceSelect}
     FROM artisans AS artisan
     JOIN "user" AS u ON u.id = artisan.user_id
     JOIN categories AS category ON category.id = artisan.category_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY ${orderBy}`,
    values
  );

  return rows;
};

export const findVerifiedArtisanDetailById = async (artisanId) => {
  const { rows: artisanRows } = await pool.query(
    `SELECT
       artisan.id,
       artisan.user_id,
       u.name,
       u.image,
       artisan.category_id,
       category.name AS category_name,
       category.slug AS category_slug,
       artisan.experience_years,
       artisan.service_area,
       artisan.bio,
       artisan.rating,
       artisan.review_count,
       artisan.hourly_rate,
       artisan.availability_status,
       artisan.is_verified,
       (
         SELECT COUNT(*)::int
         FROM bookings b
         WHERE b.artisan_id = artisan.id
           AND b.status IN ('COMPLETED', 'SETTLED', 'REVIEWED')
       ) AS completed_jobs_count
     FROM artisans AS artisan
     JOIN "user" AS u ON u.id = artisan.user_id
     JOIN categories AS category ON category.id = artisan.category_id
     WHERE artisan.id = $1 AND artisan.is_verified = TRUE`,
    [artisanId]
  );

  const artisan = artisanRows[0];
  if (!artisan) return null;

  const [specialtiesRes, reviewsRes] = await Promise.all([
    pool.query(
      `SELECT id, name, description
       FROM services
       WHERE category_id = $1 AND is_active = TRUE
       ORDER BY created_at ASC`,
      [artisan.category_id]
    ),
    pool.query(
      `SELECT
         r.id,
         r.rating,
         r.comment,
         r.created_at,
         reviewer.name AS reviewer_name,
         addr.sub_city,
         addr.neighborhood
       FROM reviews r
       JOIN "user" reviewer ON reviewer.id = r.reviewer_id
       JOIN bookings b ON b.id = r.booking_id
       LEFT JOIN addresses addr ON addr.id = b.address_id
       WHERE r.reviewed_user_id = $1
       ORDER BY r.created_at DESC`,
      [artisan.user_id]
    ),
  ]);

  return {
    ...artisan,
    specialties: specialtiesRes.rows,
    reviews: reviewsRes.rows,
  };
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
