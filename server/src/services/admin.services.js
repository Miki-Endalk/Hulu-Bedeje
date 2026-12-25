import * as adminRepository from "../repositories/admin.repository.js";
import pool from "../config/db.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOOKING_STATUSES = [
  "REQUESTED",
  "ASSIGNED",
  "ACCEPTED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "SETTLED",
  "REVIEWED",
  "CANCELLED",
  "REJECTED",
  "DISPUTED",
];

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const parsePositiveInteger = (value, name, defaultValue) => {
  if (value === undefined) return defaultValue;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw createAppError(`${name} must be a positive integer.`, 400, "VALIDATION_ERROR");
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw createAppError(`${name} must be a positive integer.`, 400, "VALIDATION_ERROR");
  }
  return parsed;
};

const runInTransaction = async (operation) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Admin transaction rollback failed:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
};

export const listBookings = async (query = {}) => {
  const status = query.status === undefined ? "REQUESTED" : query.status;
  if (typeof status !== "string" || !BOOKING_STATUSES.includes(status)) {
    throw createAppError("Invalid status filter.", 400, "VALIDATION_ERROR");
  }

  const categoryId =
    query.categoryId === undefined || query.categoryId === ""
      ? undefined
      : query.categoryId;
  if (
    categoryId !== undefined &&
    (typeof categoryId !== "string" || !UUID_REGEX.test(categoryId))
  ) {
    throw createAppError("categoryId must be a valid UUID.", 400, "VALIDATION_ERROR");
  }

  const subCity =
    query.subCity === undefined || query.subCity === ""
      ? undefined
      : query.subCity;
  if (subCity !== undefined && typeof subCity !== "string") {
    throw createAppError("subCity must be a string.", 400, "VALIDATION_ERROR");
  }

  const page = parsePositiveInteger(query.page, "page", 1);
  const limit = parsePositiveInteger(query.limit, "limit", 20);
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    throw createAppError("page and limit are out of range.", 400, "VALIDATION_ERROR");
  }

  return adminRepository.listAdminBookings({
    status,
    categoryId,
    subCity: typeof subCity === "string" ? subCity.trim() || undefined : undefined,
    limit,
    offset,
  });
};

export const assignBooking = async (bookingId, artisanId) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }
  if (!UUID_REGEX.test(artisanId ?? "")) {
    throw createAppError("A valid artisanId is required.", 400, "VALIDATION_ERROR");
  }

  return runInTransaction(async (client) => {
    const booking = await adminRepository.lockBookingForAssignment(
      bookingId,
      client
    );
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }
    if (booking.status !== "REQUESTED" || booking.artisan_id !== null) {
      throw createAppError(
        "Only unassigned REQUESTED bookings can be assigned.",
        409,
        "INVALID_BOOKING_STATE"
      );
    }

    const artisan = await adminRepository.findArtisanForAssignment(
      artisanId,
      client
    );
    if (!artisan) {
      throw createAppError("Artisan not found.", 404, "ARTISAN_NOT_FOUND");
    }
    if (!artisan.is_verified) {
      throw createAppError(
        "Artisan must be verified before assignment.",
        400,
        "ARTISAN_NOT_VERIFIED"
      );
    }
    if (artisan.category_id !== booking.category_id) {
      throw createAppError(
        "Artisan service category does not match the booking category.",
        400,
        "CATEGORY_MISMATCH"
      );
    }

    const updated = await adminRepository.assignArtisanToBooking(
      bookingId,
      artisanId,
      client
    );
    if (!updated) {
      throw createAppError(
        "Only unassigned REQUESTED bookings can be assigned.",
        409,
        "INVALID_BOOKING_STATE"
      );
    }
  });
};

export const listKyc = async (status = "pending") => {
  const allowed = ["pending", "approved", "rejected", "all"];
  const normalized = allowed.includes(status) ? status : "pending";
  return adminRepository.listKycApplications(normalized);
};

export const approveKyc = async (applicationId, adminUserId) => {
  if (!UUID_REGEX.test(applicationId ?? "")) {
    throw createAppError("Invalid application ID.", 400, "INVALID_ID");
  }

  const updated = await adminRepository.approveKycApplication(
    applicationId,
    adminUserId
  );
  if (!updated) {
    throw createAppError(
      "Pending KYC application not found.",
      404,
      "KYC_NOT_FOUND"
    );
  }
  return updated;
};

export const rejectKyc = async (applicationId, adminUserId, payload = {}) => {
  if (!UUID_REGEX.test(applicationId ?? "")) {
    throw createAppError("Invalid application ID.", 400, "INVALID_ID");
  }

  const reason = payload?.rejectionReason?.trim();
  if (!reason) {
    throw createAppError(
      "rejectionReason is required to reject an application.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const updated = await adminRepository.rejectKycApplication(
    applicationId,
    adminUserId,
    reason
  );
  if (!updated) {
    throw createAppError(
      "Pending KYC application not found.",
      404,
      "KYC_NOT_FOUND"
    );
  }
  return updated;
};

