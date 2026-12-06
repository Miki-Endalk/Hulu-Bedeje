import pool from "../config/db.js";

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export const createArtisan = async (req, res, next) => {
  const { category_id, service_area, experience_years = 0, bio } = req.body ?? {};

  if (!uuidPattern.test(category_id ?? "")) {
    return res.status(400).json({
      success: false,
      message: "A valid category_id is required.",
      code: "VALIDATION_ERROR",
    });
  }

  if (typeof service_area !== "string" || !service_area.trim() || service_area.length > 100) {
    return res.status(400).json({
      success: false,
      message: "service_area must be a non-empty string of at most 100 characters.",
      code: "VALIDATION_ERROR",
    });
  }

  if (!Number.isInteger(experience_years) || experience_years < 0) {
    return res.status(400).json({
      success: false,
      message: "experience_years must be an integer greater than or equal to 0.",
      code: "VALIDATION_ERROR",
    });
  }

  if (bio !== undefined && typeof bio !== "string") {
    return res.status(400).json({
      success: false,
      message: "bio must be a string.",
      code: "VALIDATION_ERROR",
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const categoryResult = await client.query(
      "SELECT id FROM categories WHERE id = $1 AND is_active = TRUE",
      [category_id]
    );

    if (categoryResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Active category not found.",
        code: "CATEGORY_NOT_FOUND",
      });
    }

    const existingArtisan = await client.query(
      "SELECT id FROM artisans WHERE user_id = $1",
      [req.user.id]
    );

    if (existingArtisan.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Artisan profile already exists.",
        code: "ARTISAN_PROFILE_EXISTS",
      });
    }

    const { rows } = await client.query(
      `INSERT INTO artisans
         (user_id, category_id, experience_years, service_area, bio, is_verified)
       VALUES ($1, $2, $3, $4, $5, FALSE)
       RETURNING *`,
      [req.user.id, category_id, experience_years, service_area.trim(), bio ?? null]
    );

    await client.query(
      `UPDATE "user"
       SET role = 'artisan'
       WHERE id = $1 AND role <> 'artisan'`,
      [req.user.id]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Artisan profile transaction rollback failed:", rollbackError);
      }
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Artisan profile already exists.",
        code: "ARTISAN_PROFILE_EXISTS",
      });
    }

    return next(error);
  } finally {
    client?.release();
  }
};

export const getMyArtisanProfile = async (req, res, next) => {
  try {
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
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Artisan profile not found.",
        code: "ARTISAN_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};

export const updateMyArtisanProfile = async (req, res, next) => {
  const body = req.body ?? {};
  const editableFields = ["experience_years", "service_area", "bio", "availability_status"];
  const restrictedFields = ["is_verified", "rating", "review_count", "user_id"];
  const suppliedFields = Object.keys(body);

  if (
    restrictedFields.some((field) => Object.hasOwn(body, field)) ||
    suppliedFields.some((field) => !editableFields.includes(field))
  ) {
    return res.status(400).json({
      success: false,
      message: "Only experience_years, service_area, bio, and availability_status can be updated.",
      code: "VALIDATION_ERROR",
    });
  }

  if (suppliedFields.length === 0) {
    return res.status(400).json({
      success: false,
      message: "At least one editable profile field is required.",
      code: "VALIDATION_ERROR",
    });
  }

  if (
    Object.hasOwn(body, "experience_years") &&
    (!Number.isInteger(body.experience_years) || body.experience_years < 0)
  ) {
    return res.status(400).json({
      success: false,
      message: "experience_years must be an integer greater than or equal to 0.",
      code: "VALIDATION_ERROR",
    });
  }

  if (
    Object.hasOwn(body, "service_area") &&
    (typeof body.service_area !== "string" || !body.service_area.trim() || body.service_area.length > 100)
  ) {
    return res.status(400).json({
      success: false,
      message: "service_area must be a non-empty string of at most 100 characters.",
      code: "VALIDATION_ERROR",
    });
  }

  if (Object.hasOwn(body, "bio") && typeof body.bio !== "string") {
    return res.status(400).json({
      success: false,
      message: "bio must be a string.",
      code: "VALIDATION_ERROR",
    });
  }

  const validAvailabilityStatuses = ["available", "busy", "offline", "unavailable"];
  if (
    Object.hasOwn(body, "availability_status") &&
    !validAvailabilityStatuses.includes(body.availability_status)
  ) {
    return res.status(400).json({
      success: false,
      message: "availability_status must be available, busy, offline, or unavailable.",
      code: "VALIDATION_ERROR",
    });
  }

  const values = [];
  const assignments = editableFields
    .filter((field) => Object.hasOwn(body, field))
    .map((field) => {
      values.push(field === "service_area" ? body[field].trim() : body[field]);
      return `${field} = $${values.length}`;
    });
  values.push(req.user.id);

  try {
    const { rows } = await pool.query(
      `UPDATE artisans
       SET ${assignments.join(", ")}, updated_at = NOW()
       WHERE user_id = $${values.length}
       RETURNING *`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Artisan profile not found.",
        code: "ARTISAN_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};
