import * as servicesRepository from "../repositories/services.repository.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getServices = async (categoryId) => {
  if (categoryId && !UUID_REGEX.test(categoryId)) {
    const error = new Error("Invalid categoryId format.");
    error.statusCode = 400;
    error.code = "INVALID_ID";
    throw error;
  }

  return servicesRepository.findActiveServices(categoryId || null);
};

