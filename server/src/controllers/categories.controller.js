import * as categoriesService from "../services/categories.services.js";

const handleControllerError = (res, error, next) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });
  }
  return next(error);
};

export const getCategories = async (req, res, next) => {
  try {
    const categories = await categoriesService.getCategories();

    return res.status(200).json({
      success: true,
      data: categories,
      error: null,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getCategoryById = async (req, res, next) => {
  try {
    const category = await categoriesService.getCategoryById(req.params.id);

    return res.status(200).json({
      success: true,
      data: category,
      error: null,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
