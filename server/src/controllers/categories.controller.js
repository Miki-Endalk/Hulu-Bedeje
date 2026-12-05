import pool from "../config/db.js";

export const getCategories = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, slug, description, is_active, created_at
       FROM categories
       WHERE is_active = TRUE
       ORDER BY name ASC`
    );

    res.status(200).json({
      success: true,
      data: rows,
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

export const getCategoryById = async (req, res, next) => {
  const { id } = req.params;

  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category ID.",
      code: "INVALID_ID",
    });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, name, slug, description, is_active, created_at
       FROM categories
       WHERE id = $1 AND is_active = TRUE`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
        code: "CATEGORY_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
      error: null,
    });
  } catch (error) {
    next(error);
  }
};
