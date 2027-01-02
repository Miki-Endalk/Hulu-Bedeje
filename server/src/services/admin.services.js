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

const RESOLVABLE_DISPUTE_STATUSES = ["opened", "under_review"];
const MAX_DECISION_LENGTH = 100;

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const runInTransaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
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

export const getOperationalMetrics = async () => {
  return adminRepository.getOperationalMetrics();
};

export const listBookings = async (query = {}) => {
  const status = query.status ?? "REQUESTED";
  if (typeof status !== "string" || !BOOKING_STATUSES.includes(status)) {
    throw createAppError("Invalid booking status filter.", 400, "VALIDATION_ERROR");
  }

  const categoryId = query.categoryId;
  if (
    categoryId !== undefined &&
    (typeof categoryId !== "string" || !UUID_REGEX.test(categoryId))
  ) {
    throw createAppError("categoryId must be a valid UUID.", 400, "VALIDATION_ERROR");
  }

  let subCity;
  if (query.subCity !== undefined) {
    if (typeof query.subCity !== "string" || !query.subCity.trim()) {
      throw createAppError("subCity must be a non-empty string.", 400, "VALIDATION_ERROR");
    }
    subCity = query.subCity.trim();
  }

  const parsePaginationValue = (value, fallback) => {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^\d+$/.test(value)) return NaN;
    return Number(value);
  };

  const page = parsePaginationValue(query.page, 1);
  const limit = parsePaginationValue(query.limit, 20);
  if (
    !Number.isInteger(page) || page < 1 ||
    !Number.isInteger(limit) || limit < 1 || limit > 100
  ) {
    throw createAppError("Invalid pagination parameters.", 400, "VALIDATION_ERROR");
  }

  return adminRepository.listBookingAssignments({
    status,
    categoryId,
    subCity,
    limit,
    offset: (page - 1) * limit,
  });
};

export const assignBooking = async (bookingId, payload = {}) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  const artisanId = payload?.artisanId;
  if (typeof artisanId !== "string" || !UUID_REGEX.test(artisanId)) {
    throw createAppError("A valid artisanId is required.", 400, "VALIDATION_ERROR");
  }

  return runInTransaction(async (client) => {
    const booking = await adminRepository.findBookingForAssignment(
      bookingId,
      client
    );
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }
    if (booking.status !== "REQUESTED" || booking.artisan_id !== null) {
      throw createAppError(
        "Booking is not available for assignment.",
        409,
        "BOOKING_NOT_ASSIGNABLE"
      );
    }

    const artisan = await adminRepository.findVerifiedArtisanForAssignment(
      artisanId,
      client
    );
    if (!artisan) {
      throw createAppError("Artisan not found.", 404, "ARTISAN_NOT_FOUND");
    }
    if (!artisan.is_verified) {
      throw createAppError(
        "Artisan is not KYC verified.",
        400,
        "ARTISAN_NOT_VERIFIED"
      );
    }
    if (artisan.category_id !== booking.category_id) {
      throw createAppError(
        "Artisan does not belong to the booking category.",
        400,
        "CATEGORY_MISMATCH"
      );
    }

    const updated = await adminRepository.assignArtisanToBooking(
      { bookingId, artisanId, categoryId: booking.category_id },
      client
    );
    if (!updated) {
      throw createAppError(
        "Booking is not available for assignment.",
        409,
        "BOOKING_NOT_ASSIGNABLE"
      );
    }

    return updated;
  });
};

export const resolveDispute = async (disputeId, adminUserId, payload = {}) => {
  if (!UUID_REGEX.test(disputeId ?? "")) {
    throw createAppError("Invalid dispute ID format.", 400, "INVALID_ID");
  }

  payload = payload ?? {};
  const { decision, notes } = payload;

  if (
    typeof decision !== "string" ||
    !decision.trim() ||
    typeof notes !== "string" ||
    !notes.trim()
  ) {
    throw createAppError(
      "decision and notes are required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const normalizedDecision = decision.trim();
  const normalizedNotes = notes.trim();

  if (normalizedDecision.length > MAX_DECISION_LENGTH) {
    throw createAppError(
      `decision must not exceed ${MAX_DECISION_LENGTH} characters.`,
      400,
      "VALIDATION_ERROR"
    );
  }

  const resolution = `${normalizedDecision}: ${normalizedNotes}`;

  return runInTransaction(async (client) => {
    const dispute = await adminRepository.findDisputeForResolution(
      disputeId,
      client
    );
    if (!dispute) {
      throw createAppError("Dispute not found.", 404, "DISPUTE_NOT_FOUND");
    }

    if (!RESOLVABLE_DISPUTE_STATUSES.includes(dispute.status)) {
      throw createAppError(
        `Dispute cannot be resolved while in ${dispute.status} status.`,
        409,
        "DISPUTE_ALREADY_RESOLVED"
      );
    }

    const updated = await adminRepository.resolveDisputeRecord(
      { disputeId, resolution, resolvedBy: adminUserId },
      client
    );

    await adminRepository.createAuditLog(
      {
        userId: adminUserId,
        action: "RESOLVE_DISPUTE",
        entityType: "disputes",
        entityId: disputeId,
        previousValue: dispute.status,
        newValue: JSON.stringify({
          status: "resolved",
          decision: normalizedDecision,
          notes: normalizedNotes,
        }),
      },
      client
    );

    const recipientUserIds = [dispute.customer_id];
    if (
      dispute.artisan_user_id &&
      dispute.artisan_user_id !== dispute.customer_id
    ) {
      recipientUserIds.push(dispute.artisan_user_id);
    }

    for (const userId of recipientUserIds) {
      await adminRepository.createNotification(
        {
          userId,
          type: "DISPUTE_RESOLVED",
          title: "Dispute Resolved",
          message: `An administrator resolved the dispute for booking ${dispute.booking_id} (${normalizedDecision}): ${normalizedNotes}`,
        },
        client
      );
    }

    return updated;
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
