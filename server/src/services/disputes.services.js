import pool from "../config/db.js";
import * as disputesRepository from "../repositories/disputes.repository.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DISPUTABLE_BOOKING_STATUSES = [
  "ACCEPTED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "SETTLED",
  "REVIEWED",
];

const MAX_REASON_LENGTH = 150;

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const isAdminRole = (role) =>
  ["admin", "administrator"].includes((role || "").toLowerCase());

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
      console.error("Disputes transaction rollback failed:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
};

export const openDispute = async (userId, payload = {}) => {
  payload = payload ?? {};
  const { bookingId, reason, description } = payload;

  if (
    typeof bookingId !== "string" ||
    !bookingId.trim() ||
    typeof reason !== "string" ||
    !reason.trim() ||
    typeof description !== "string" ||
    !description.trim()
  ) {
    throw createAppError(
      "bookingId, reason, and description are required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const normalizedBookingId = bookingId.trim();
  const normalizedReason = reason.trim();
  const normalizedDescription = description.trim();

  if (!UUID_REGEX.test(normalizedBookingId)) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  if (normalizedReason.length > MAX_REASON_LENGTH) {
    throw createAppError(
      `reason must not exceed ${MAX_REASON_LENGTH} characters.`,
      400,
      "VALIDATION_ERROR"
    );
  }

  return runInTransaction(async (client) => {
    const booking = await disputesRepository.findBookingForDispute(
      normalizedBookingId,
      client
    );
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }

    const isCustomer = booking.customer_id === userId;
    const isArtisan = booking.artisan_user_id === userId;
    if (!isCustomer && !isArtisan) {
      throw createAppError(
        "Forbidden: Only the booking customer or assigned artisan can open a dispute.",
        403,
        "FORBIDDEN"
      );
    }

    if (booking.status === "DISPUTED") {
      throw createAppError(
        "This booking is already under dispute.",
        409,
        "DISPUTE_ALREADY_EXISTS"
      );
    }

    if (!DISPUTABLE_BOOKING_STATUSES.includes(booking.status)) {
      throw createAppError(
        `Cannot open a dispute while booking is in ${booking.status} status.`,
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const dispute = await disputesRepository.createDispute(
      {
        bookingId: normalizedBookingId,
        createdBy: userId,
        reason: normalizedReason,
        description: normalizedDescription,
      },
      client
    );

    await disputesRepository.markBookingDisputed(normalizedBookingId, client);

    const adminUserIds = await disputesRepository.findAdminUserIds(client);
    const openerRole = isCustomer ? "customer" : "artisan";

    for (const adminUserId of adminUserIds) {
      await disputesRepository.createNotification(
        {
          userId: adminUserId,
          type: "DISPUTE_OPENED",
          title: "New Dispute Opened",
          message: `A ${openerRole} opened a dispute for booking ${normalizedBookingId}: ${normalizedReason}.`,
        },
        client
      );
    }

    return {
      disputeId: dispute.id,
      status: dispute.status,
    };
  });
};

export const getDisputeById = async (disputeId, userId, role) => {
  if (!UUID_REGEX.test(disputeId ?? "")) {
    throw createAppError("Invalid dispute ID format.", 400, "INVALID_ID");
  }

  const record = await disputesRepository.findDisputeById(disputeId);
  if (!record) {
    throw createAppError("Dispute not found.", 404, "DISPUTE_NOT_FOUND");
  }

  const isAuthorized =
    record.createdBy === userId ||
    record.customerId === userId ||
    record.artisanUserId === userId ||
    isAdminRole(role);

  if (!isAuthorized) {
    throw createAppError(
      "Forbidden: You do not have access to this dispute.",
      403,
      "FORBIDDEN"
    );
  }

  return record.detail;
};
