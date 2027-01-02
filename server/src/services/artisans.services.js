import pool from "../config/db.js";
import * as artisansRepository from "../repositories/artisans.repository.js";

const UUID_REGEX = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const EDITABLE_FIELDS = [
  "experience_years",
  "service_area",
  "bio",
  "availability_status",
  "latitude",
  "longitude",
];
const RESTRICTED_FIELDS = ["is_verified", "rating", "review_count", "user_id"];
const AVAILABILITY_STATUSES = ["available", "busy", "offline", "unavailable"];

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const parseCoordinate = (rawValue, name, min, max) => {
  const numericValue =
    typeof rawValue === "string" && rawValue.trim() !== ""
      ? Number(rawValue.trim())
      : typeof rawValue === "number"
      ? rawValue
      : NaN;

  if (!Number.isFinite(numericValue) || numericValue < min || numericValue > max) {
    throw createAppError(
      `${name} must be a valid number between ${min} and ${max}.`,
      400,
      "VALIDATION_ERROR"
    );
  }

  return numericValue;
};

const normalizeOptionalCoordinatePair = (rawLat, rawLng) => {
  const hasLat = rawLat !== undefined;
  const hasLng = rawLng !== undefined;

  if (!hasLat && !hasLng) return null;

  if (hasLat !== hasLng) {
    throw createAppError(
      "Both latitude and longitude must be provided together.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (rawLat === null && rawLng === null) {
    return { latitude: null, longitude: null };
  }

  if (rawLat === null || rawLng === null) {
    throw createAppError(
      "Both latitude and longitude must be valid numbers or both null.",
      400,
      "VALIDATION_ERROR"
    );
  }

  return {
    latitude: parseCoordinate(rawLat, "latitude", -90, 90),
    longitude: parseCoordinate(rawLng, "longitude", -180, 180),
  };
};

export const createArtisanProfile = async (userId, payload = {}) => {
  payload = payload ?? {};
  const {
    category_id,
    service_area,
    experience_years = 0,
    bio,
    latitude,
    longitude,
  } = payload;

  if (!UUID_REGEX.test(category_id ?? "")) {
    throw createAppError("A valid category_id is required.", 400, "VALIDATION_ERROR");
  }

  if (typeof service_area !== "string" || !service_area.trim() || service_area.length > 100) {
    throw createAppError(
      "service_area must be a non-empty string of at most 100 characters.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (!Number.isInteger(experience_years) || experience_years < 0) {
    throw createAppError(
      "experience_years must be an integer greater than or equal to 0.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (bio !== undefined && typeof bio !== "string") {
    throw createAppError("bio must be a string.", 400, "VALIDATION_ERROR");
  }

  const coords = normalizeOptionalCoordinatePair(latitude, longitude);

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const category = await artisansRepository.findActiveCategory(category_id, client);
    if (!category) {
      throw createAppError("Active category not found.", 404, "CATEGORY_NOT_FOUND");
    }

    const existingArtisan = await artisansRepository.findByUserId(userId, client);
    if (existingArtisan) {
      throw createAppError(
        "Artisan profile already exists.",
        409,
        "ARTISAN_PROFILE_EXISTS"
      );
    }

    const artisan = await artisansRepository.createArtisan(
      {
        userId,
        categoryId: category_id,
        experienceYears: experience_years,
        serviceArea: service_area.trim(),
        bio: bio ?? null,
        latitude: coords ? coords.latitude : null,
        longitude: coords ? coords.longitude : null,
      },
      client
    );

    await artisansRepository.updateUserRole(userId, client);
    await client.query("COMMIT");

    return artisan;
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Artisan profile transaction rollback failed:", rollbackError);
      }
    }

    if (error.code === "23505") {
      throw createAppError(
        "Artisan profile already exists.",
        409,
        "ARTISAN_PROFILE_EXISTS"
      );
    }

    throw error;
  } finally {
    client?.release();
  }
};

export const getMyArtisanProfile = async (userId) => {
  const artisan = await artisansRepository.findProfileByUserId(userId);

  if (!artisan) {
    throw createAppError("Artisan profile not found.", 404, "ARTISAN_NOT_FOUND");
  }

  return artisan;
};

export const updateMyArtisanProfile = async (userId, payload = {}) => {
  payload = payload ?? {};
  const suppliedFields = Object.keys(payload);

  if (
    RESTRICTED_FIELDS.some((field) => Object.hasOwn(payload, field)) ||
    suppliedFields.some((field) => !EDITABLE_FIELDS.includes(field))
  ) {
    throw createAppError(
      "Only experience_years, service_area, bio, availability_status, latitude, and longitude can be updated.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (suppliedFields.length === 0) {
    throw createAppError(
      "At least one editable profile field is required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (
    Object.hasOwn(payload, "experience_years") &&
    (!Number.isInteger(payload.experience_years) || payload.experience_years < 0)
  ) {
    throw createAppError(
      "experience_years must be an integer greater than or equal to 0.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (
    Object.hasOwn(payload, "service_area") &&
    (typeof payload.service_area !== "string" || !payload.service_area.trim() || payload.service_area.length > 100)
  ) {
    throw createAppError(
      "service_area must be a non-empty string of at most 100 characters.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (Object.hasOwn(payload, "bio") && typeof payload.bio !== "string") {
    throw createAppError("bio must be a string.", 400, "VALIDATION_ERROR");
  }

  if (
    Object.hasOwn(payload, "availability_status") &&
    !AVAILABILITY_STATUSES.includes(payload.availability_status)
  ) {
    throw createAppError(
      "availability_status must be available, busy, offline, or unavailable.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const updates = { ...payload };
  if (Object.hasOwn(updates, "service_area")) {
    updates.service_area = updates.service_area.trim();
  }

  const coords = normalizeOptionalCoordinatePair(
    Object.hasOwn(payload, "latitude") ? payload.latitude : undefined,
    Object.hasOwn(payload, "longitude") ? payload.longitude : undefined
  );
  if (coords) {
    updates.latitude = coords.latitude;
    updates.longitude = coords.longitude;
  }

  const artisan = await artisansRepository.updateProfileByUserId(userId, updates);
  if (!artisan) {
    throw createAppError("Artisan profile not found.", 404, "ARTISAN_NOT_FOUND");
  }

  return artisan;
};

export const listVerifiedArtisans = async (query = {}, authenticatedUserId = null) => {
  const {
    category_id,
    categoryId,
    sub_city,
    serviceArea,
    availability_status,
    availableOnly,
    search,
    addressId,
    address_id,
    lat,
    lng,
    latitude,
    longitude,
  } = query ?? {};

  const rawCategoryId = category_id ?? categoryId;
  if (rawCategoryId !== undefined && typeof rawCategoryId !== "string") {
    throw createAppError("Invalid category_id format.", 400, "VALIDATION_ERROR");
  }
  const normalizedCategoryId = rawCategoryId?.trim();
  if (normalizedCategoryId && !UUID_REGEX.test(normalizedCategoryId)) {
    throw createAppError("Invalid category_id format.", 400, "VALIDATION_ERROR");
  }

  const rawSubCity = sub_city ?? serviceArea;
  if (rawSubCity !== undefined && typeof rawSubCity !== "string") {
    throw createAppError("sub_city must be a string.", 400, "VALIDATION_ERROR");
  }
  const normalizedSubCity = rawSubCity?.trim();

  if (
    availability_status !== undefined &&
    (typeof availability_status !== "string" || !AVAILABILITY_STATUSES.includes(availability_status.trim()))
  ) {
    throw createAppError(
      "availability_status must be available, busy, offline, or unavailable.",
      400,
      "VALIDATION_ERROR"
    );
  }
  const normalizedAvailabilityStatus = availability_status?.trim();

  if (search !== undefined && typeof search !== "string") {
    throw createAppError("search must be a string.", 400, "VALIDATION_ERROR");
  }
  const normalizedSearch = search?.trim();

  const rawAddressId = addressId ?? address_id;
  const rawLat = lat ?? latitude;
  const rawLng = lng ?? longitude;
  const hasAddressId = rawAddressId !== undefined;
  const hasCoords = rawLat !== undefined || rawLng !== undefined;

  if (hasAddressId && hasCoords) {
    throw createAppError(
      "Provide either addressId or lat/lng coordinates, not both.",
      400,
      "VALIDATION_ERROR"
    );
  }

  let origin = null;

  if (hasAddressId) {
    if (!authenticatedUserId) {
      throw createAppError(
        "Unauthorized: Active session required to sort by saved address.",
        401,
        "UNAUTHORIZED"
      );
    }

    if (typeof rawAddressId !== "string" || !UUID_REGEX.test(rawAddressId.trim())) {
      throw createAppError("Invalid addressId format.", 400, "VALIDATION_ERROR");
    }

    const address = await artisansRepository.findAddressCoordinatesByIdAndUserId(
      rawAddressId.trim(),
      authenticatedUserId
    );
    if (!address) {
      throw createAppError("Address not found.", 404, "ADDRESS_NOT_FOUND");
    }

    if (address.latitude === null || address.longitude === null) {
      throw createAppError(
        "Selected address does not have valid coordinates.",
        400,
        "VALIDATION_ERROR"
      );
    }

    origin = {
      latitude: Number(address.latitude),
      longitude: Number(address.longitude),
    };
  } else if (hasCoords) {
    if (rawLat === undefined || rawLng === undefined) {
      throw createAppError(
        "Both lat and lng query parameters are required together.",
        400,
        "VALIDATION_ERROR"
      );
    }

    origin = {
      latitude: parseCoordinate(rawLat, "lat", -90, 90),
      longitude: parseCoordinate(rawLng, "lng", -180, 180),
    };
  }

  return artisansRepository.findVerifiedArtisans({
    categoryId: normalizedCategoryId || null,
    serviceArea: normalizedSubCity || null,
    availabilityStatus: normalizedAvailabilityStatus || null,
    availableOnly: availableOnly === "true" || availableOnly === true,
    search: normalizedSearch || null,
    origin,
  });
};

export const getVerifiedArtisanDetail = async (artisanId) => {
  if (!UUID_REGEX.test(artisanId ?? "")) {
    throw createAppError("Invalid artisan ID format.", 400, "INVALID_ID");
  }

  const artisan = await artisansRepository.findVerifiedArtisanDetailById(artisanId);
  if (!artisan) {
    throw createAppError("Verified artisan not found.", 404, "ARTISAN_NOT_FOUND");
  }

  return artisan;
};

export const getPublicArtisanProfile = async (artisanId) => {
  if (!UUID_REGEX.test(artisanId ?? "")) {
    throw createAppError("Invalid artisan ID.", 400, "VALIDATION_ERROR");
  }

  const artisan = await artisansRepository.findPublicProfileById(artisanId);

  if (!artisan) {
    throw createAppError("Artisan not found.", 404, "ARTISAN_NOT_FOUND");
  }

  return {
    id: artisan.id,
    name: artisan.name,
    category: artisan.category,
    bio: artisan.bio,
    serviceArea: artisan.service_area,
    experienceYears: artisan.experience_years,
    rating: artisan.rating,
    reviewCount: artisan.review_count,
    hourlyRate: artisan.hourly_rate,
    availabilityStatus: artisan.availability_status,
  };
};
