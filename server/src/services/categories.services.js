import * as categoriesRepository from "../repositories/categories.repository.js";

const UUID_REGEX = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

export const getCategories = async () => {
  return categoriesRepository.findActiveCategories();
};

export const getCategoryById = async (id) => {
  if (!UUID_REGEX.test(id)) {
    throw createAppError("Invalid category ID.", 400, "INVALID_ID");
  }

  const category = await categoriesRepository.findActiveCategoryById(id);

  if (!category) {
    throw createAppError("Category not found.", 404, "CATEGORY_NOT_FOUND");
  }

  return category;
};
