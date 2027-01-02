import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";
import * as artisansService from "../services/artisans.services.js";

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

export const createArtisan = async (req, res, next) => {
  try {
    const artisan = await artisansService.createArtisanProfile(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      data: artisan,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getMyArtisanProfile = async (req, res, next) => {
  try {
    const artisan = await artisansService.getMyArtisanProfile(req.user.id);

    return res.status(200).json({
      success: true,
      data: artisan,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const updateMyArtisanProfile = async (req, res, next) => {
  try {
    const artisan = await artisansService.updateMyArtisanProfile(req.user.id, req.body);

    return res.status(200).json({
      success: true,
      data: artisan,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const listVerifiedArtisans = async (req, res, next) => {
  try {
    let authenticatedUserId = null;

    const usesSavedAddress =
      req.query?.addressId !== undefined || req.query?.address_id !== undefined;

    if (usesSavedAddress) {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Active session required to sort by saved address.",
        });
      }

      authenticatedUserId = session.user.id;
    }

    const artisans = await artisansService.listVerifiedArtisans(
      req.query,
      authenticatedUserId
    );

    return res.status(200).json({
      success: true,
      data: artisans,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getVerifiedArtisanById = async (req, res, next) => {
  try {
    const artisan = await artisansService.getVerifiedArtisanDetail(req.params.id);

    return res.status(200).json({
      success: true,
      data: artisan,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getPublicArtisanProfile = async (req, res, next) => {
  try {
    const artisan = await artisansService.getPublicArtisanProfile(req.params.id);

    return res.status(200).json({
      success: true,
      data: artisan,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
