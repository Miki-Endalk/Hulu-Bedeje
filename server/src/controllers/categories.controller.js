import pool from "../config/db.js";

export const getCategories = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, slug, description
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
