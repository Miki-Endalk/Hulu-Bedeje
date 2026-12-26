import pool from "../config/db.js";
import * as settlementsRepository from "../repositories/settlements.repository.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_PAYMENT_METHODS = [
  "cash",
  "telebirr_transfer",
  "cbe_transfer",
];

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
      console.error("Settlements transaction rollback failed:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
};

export const getSettlementByBookingId = async (bookingId, userId, role) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  const record = await settlementsRepository.findSettlementByBookingId(
    bookingId
  );
  if (!record) {
    throw createAppError(
      "Settlement not found for this booking.",
      404,
      "SETTLEMENT_NOT_FOUND"
    );
  }

  const isParticipant =
    record.customerId === userId || record.artisanUserId === userId;
  if (!isParticipant && !isAdminRole(role)) {
    throw createAppError(
      "Forbidden: You do not have access to this settlement.",
      403,
      "FORBIDDEN"
    );
  }

  return record.detail;
};

export const confirmOfflineSettlement = async (
  settlementId,
  artisanUserId,
  payload = {}
) => {
  if (!UUID_REGEX.test(settlementId ?? "")) {
    throw createAppError("Invalid settlement ID format.", 400, "INVALID_ID");
  }

  payload = payload ?? {};
  const { paymentMethod } = payload;

  if (
    typeof paymentMethod !== "string" ||
    !ALLOWED_PAYMENT_METHODS.includes(paymentMethod)
  ) {
    throw createAppError(
      "paymentMethod must be one of cash, telebirr_transfer, or cbe_transfer.",
      400,
      "VALIDATION_ERROR"
    );
  }

  return runInTransaction(async (client) => {
    const settlement = await settlementsRepository.findSettlementForUpdate(
      settlementId,
      client
    );
    if (!settlement) {
      throw createAppError(
        "Settlement not found.",
        404,
        "SETTLEMENT_NOT_FOUND"
      );
    }

    if (settlement.artisan_user_id !== artisanUserId) {
      throw createAppError(
        "Forbidden: Only the assigned artisan can confirm this settlement.",
        403,
        "FORBIDDEN"
      );
    }

    if (settlement.settlement_status !== "pending") {
      throw createAppError(
        `Settlement cannot be confirmed while in ${settlement.settlement_status} status.`,
        400,
        "INVALID_SETTLEMENT_STATE"
      );
    }

    if (settlement.booking_status !== "COMPLETED") {
      throw createAppError(
        `Booking must be COMPLETED before confirming settlement (current status: ${settlement.booking_status}).`,
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const updatedSettlement = await settlementsRepository.confirmSettlement(
      {
        settlementId,
        paymentMethod,
        confirmedBy: artisanUserId,
      },
      client
    );

    const updatedBooking = await settlementsRepository.markBookingSettled(
      settlement.booking_id,
      client
    );

    const formattedAmount = Number(updatedSettlement.amount).toFixed(2);
    await settlementsRepository.createNotification(
      {
        userId: settlement.customer_id,
        type: "SETTLEMENT_CONFIRMED",
        title: "Payment Confirmed",
        message: `Your offline payment of ${formattedAmount} ETB (${paymentMethod}) has been confirmed. Your booking is now SETTLED and ready for review.`,
      },
      client
    );

    return {
      settlementId: updatedSettlement.settlement_id,
      bookingStatus: updatedBooking.status,
      settlementStatus: updatedSettlement.status,
      laborAmount: Number(updatedSettlement.labor_amount),
      platformFee: Number(updatedSettlement.platform_fee),
      amount: Number(updatedSettlement.amount),
      paymentMethod: updatedSettlement.payment_method,
      confirmedAt: updatedSettlement.confirmed_at,
    };
  });
};
