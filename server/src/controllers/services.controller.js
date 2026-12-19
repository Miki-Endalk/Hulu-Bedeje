import * as servicesService from "../services/services.services.js";

export const getServices = async (req, res, next) => {
  try {
    const services = await servicesService.getServices(req.query.categoryId);

    return res.status(200).json({
      success: true,
      data: services,
      error: null,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        code: error.code,
      });
    }
    return next(error);
  }
};

