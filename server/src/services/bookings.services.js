import pool from "../config/db.js";
import * as bookingsRepository from "../repositories/bookings.repository.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;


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

const NEXT_STAGE_BY_CURRENT = {
    ACCEPTED: "EN_ROUTE",
    EN_ROUTE: "ARRIVED",
    ARRIVED: "IN_PROGRESS",
    IN_PROGRESS: "COMPLETED",
};

const CANCELLABLE_STATUSES = ["REQUESTED", "ASSIGNED", "ACCEPTED"];

const createAppError = (message, statusCode, code) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};

const isAdminRole = (role) =>
  ["admin", "administrator"].includes((role || "").toLowerCase());


const isValidCalendarDate = (dateStr) => {
    if (!DATE_REGEX.test(dateStr)) return false;

    const [year, month, day] = dateStr.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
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
            console.error("Bookings transaction rollback failed:", rollbackError);
        }
        throw error;
    } finally {
        client.release();
    }
};


export const createBookingRequest = async (customerId, payload = {}) => {
  payload = payload ?? {};
  const {
    categoryId,
    addressId,
    preferredArtisanId,
    description,
    scheduledDate,
    scheduledTime,
  } = payload;

  if (!UUID_REGEX.test(categoryId ?? "")) {
    throw createAppError("A valid categoryId is required.", 400, "VALIDATION_ERROR");
  }

  if (!UUID_REGEX.test(addressId ?? "")) {
    throw createAppError("A valid addressId is required.", 400, "VALIDATION_ERROR");
  }

  if (typeof description !== "string" || !description.trim()) {
    throw createAppError("description is required.", 400, "VALIDATION_ERROR");
  }

  if (typeof scheduledDate !== "string" || !isValidCalendarDate(scheduledDate)) {
    throw createAppError(
      "scheduledDate must be a valid YYYY-MM-DD date.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const today = new Date().toLocaleDateString("en-CA");
  if (scheduledDate < today) {
    throw createAppError(
      "scheduledDate cannot be in the past.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (typeof scheduledTime !== "string" || !TIME_REGEX.test(scheduledTime)) {
    throw createAppError(
      "scheduledTime must be a valid HH:MM time.",
      400,
      "VALIDATION_ERROR"
    );
  }

  if (
    preferredArtisanId !== undefined &&
    preferredArtisanId !== null &&
    !UUID_REGEX.test(preferredArtisanId)
  ) {
    throw createAppError(
      "preferredArtisanId must be a valid UUID.",
      400,
      "VALIDATION_ERROR"
    );
  }

  return runInTransaction(async (client) => {
    const category = await bookingsRepository.findActiveCategoryById(
      categoryId,
      client
    );
    if (!category) {
      throw createAppError("Active category not found.", 404, "CATEGORY_NOT_FOUND");
    }

    const address = await bookingsRepository.findAddressForBooking(
      addressId,
      client
    );
    if (!address) {
      throw createAppError("Address not found.", 404, "ADDRESS_NOT_FOUND");
    }

    if (address.user_id !== customerId) {
      throw createAppError(
        "Forbidden: You do not own this address.",
        403,
        "FORBIDDEN"
      );
    }

    let assignedArtisan = null;
    if (preferredArtisanId) {
      const artisan = await bookingsRepository.findArtisanForBooking(
        preferredArtisanId,
        client
      );
      if (!artisan) {
        throw createAppError("Artisan not found.", 404, "ARTISAN_NOT_FOUND");
      }
      if (!artisan.is_verified) {
        throw createAppError(
          "Selected artisan is not KYC verified.",
          400,
          "ARTISAN_NOT_VERIFIED"
        );
      }
      if (artisan.category_id !== categoryId) {
        throw createAppError(
          "Selected artisan does not belong to the requested category.",
          400,
          "CATEGORY_MISMATCH"
        );
      }
      if (artisan.availability_status !== "available") {
        throw createAppError(
          "Selected artisan is currently unavailable.",
          400,
          "ARTISAN_UNAVAILABLE"
        );
      }
      assignedArtisan = artisan;
    }

    const initialStatus = assignedArtisan ? "ASSIGNED" : "REQUESTED";
    const booking = await bookingsRepository.createBooking(
      {
        customerId,
        artisanId: assignedArtisan ? assignedArtisan.id : null,
        categoryId,
        addressId,
        description: description.trim(),
        scheduledDate,
        scheduledTime,
        status: initialStatus,
      },
      client
    );

    if (assignedArtisan) {
      await bookingsRepository.createNotification(
        {
          userId: assignedArtisan.user_id,
          type: "BOOKING_ASSIGNED",
          title: `New ${category.name} Booking Request`,
          message: `You received a direct booking request for ${booking.scheduled_date} at ${booking.scheduled_time}.`,
        },
        client
      );
    }

    return {
      bookingId: booking.id,
      status: booking.status,
      scheduledDate: booking.scheduled_date,
      scheduledTime: booking.scheduled_time,
      artisan: assignedArtisan
        ? {
            id: assignedArtisan.id,
            name: assignedArtisan.name,
            rating: Number(assignedArtisan.rating),
          }
        : null,
    };
  });
};

export const listUserBookings = async (userId, role, query = {}) => {
  const { status } = query;
  if (status && !BOOKING_STATUSES.includes(status)) {
    throw createAppError("Invalid status filter.", 400, "VALIDATION_ERROR");
  }

  return bookingsRepository.findBookingsByParticipant({
    userId,
    role: role?.toLowerCase(),
    status: status || null,
  });
};

export const getBookingDetails = async (bookingId, userId, role) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  const record = await bookingsRepository.findBookingDetailById(bookingId);
  if (!record) {
    throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
  }

  const isParticipant =
    record.customerId === userId || record.artisanUserId === userId;
  if (!isParticipant && !isAdminRole(role)) {
  throw createAppError(
    "Forbidden: You do not have access to this booking.",
    403,
    "FORBIDDEN"
  );
  }

  return record.detail;
};


export const respondToBooking = async (bookingId, artisanUserId, payload = {}) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  const action = payload?.action;
  if (!["accept", "decline"].includes(action)) {
    throw createAppError(
      'action must be "accept" or "decline".',
      400,
      "VALIDATION_ERROR"
    );
  }

  return runInTransaction(async (client) => {
    const booking = await bookingsRepository.findBookingForUpdate(
      bookingId,
      client
    );
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }

    if (booking.artisan_user_id !== artisanUserId) {
      throw createAppError(
        "Forbidden: Only the assigned artisan can respond to this booking.",
        403,
        "FORBIDDEN"
      );
    }

    if (booking.status !== "ASSIGNED") {
      throw createAppError(
        `Booking cannot be responded to while in ${booking.status} state.`,
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const nextStatus = action === "accept" ? "ACCEPTED" : "REQUESTED";
    const updated = await bookingsRepository.updateBookingResponse(
      {
        bookingId,
        status: nextStatus,
        clearArtisan: action === "decline",
      },
      client
    );

    await bookingsRepository.createNotification(
      {
        userId: booking.customer_id,
        type: action === "accept" ? "BOOKING_ACCEPTED" : "BOOKING_DECLINED",
        title:
          action === "accept"
            ? "Booking Accepted by Artisan"
            : "Booking Returned to Dispatch",
        message:
          action === "accept"
            ? "Your assigned artisan accepted the booking and will update you before departing."
            : "The artisan could not take this booking; it has been returned to the assignment queue.",
      },
      client
    );

    return { status: updated.status };
  });
};


export const updateBookingStatus = async (
  bookingId,
  artisanUserId,
  payload = {}
) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  const targetStatus = payload?.status;
  if (
    !["EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED"].includes(targetStatus)
  ) {
    throw createAppError(
      "status must be one of EN_ROUTE, ARRIVED, IN_PROGRESS, or COMPLETED.",
      400,
      "VALIDATION_ERROR"
    );
  }

  return runInTransaction(async (client) => {
    const booking = await bookingsRepository.findBookingForUpdate(
      bookingId,
      client
    );
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }

    if (booking.artisan_user_id !== artisanUserId) {
      throw createAppError(
        "Forbidden: Only the assigned artisan can update job progress.",
        403,
        "FORBIDDEN"
      );
    }

    const expectedNext = NEXT_STAGE_BY_CURRENT[booking.status];
    if (expectedNext !== targetStatus) {
      throw createAppError(
        `Invalid status transition from ${booking.status} to ${targetStatus}`,
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const updated = await bookingsRepository.updateBookingStage(
      { bookingId, nextStatus: targetStatus },
      client
    );

    let settlement = null;
    if (targetStatus === "COMPLETED") {
      if (!updated.started_at) {
        throw createAppError(
          "Booking missing started_at timestamp for settlement calculation.",
          400,
          "INVALID_BOOKING_STATE"
        );
      }

      const elapsedMs = Math.max(
        0,
        new Date(updated.completed_at).getTime() -
          new Date(updated.started_at).getTime()
      );
      const rawHours = elapsedMs / 3600000;
      const hourlyRate = Number(booking.hourly_rate);
      const laborAmount = Number((rawHours * hourlyRate).toFixed(2));
      const platformFee = Number((laborAmount * 0.1).toFixed(2));
      const computedTotal = Number((laborAmount + platformFee).toFixed(2));
      // Preserve schema CHECK (amount > 0) even on sub-second completion calls
      const amount = computedTotal > 0 ? computedTotal : 0.01;

      const createdSettlement = await bookingsRepository.createPendingSettlement(
        { bookingId, laborAmount, platformFee, amount },
        client
      );

      settlement = {
        ...createdSettlement,
        hourlyRate,
        hoursWorked: Number(rawHours.toFixed(4)),
        laborAmount: Number(createdSettlement.laborAmount),
        platformFee: Number(createdSettlement.platformFee),
        amount: Number(createdSettlement.amount),
      };
    }

    await bookingsRepository.createNotification(
      {
        userId: booking.customer_id,
        type:
          targetStatus === "COMPLETED"
            ? "BOOKING_COMPLETED"
            : "BOOKING_STATUS_UPDATED",
        title: `Booking Update: ${targetStatus}`,
        message:
          targetStatus === "COMPLETED"
            ? "Work is complete. Review your settlement breakdown and pay your artisan offline."
            : `Your booking is now ${targetStatus}.`,
      },
      client
    );

    return settlement
      ? { status: updated.status, settlement }
      : { status: updated.status };
  });
};


const duplicateReviewError = () =>
  createAppError("This booking has already been reviewed.", 409, "CONFLICT");

export const submitReview = async (bookingId, customerId, payload) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "VALIDATION_ERROR");
  }

  const { rating, comment } = payload ?? {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw createAppError("rating must be an integer from 1 to 5.", 400, "VALIDATION_ERROR");
  }
  if (comment != null && typeof comment !== "string") {
    throw createAppError("comment must be a string.", 400, "VALIDATION_ERROR");
  }

  return runInTransaction(async (client) => {
    const booking = await bookingsRepository.findBookingForUpdate(bookingId, client);
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }
    if (booking.customer_id !== customerId) {
      throw createAppError("Only the booking customer can submit a review.", 403, "FORBIDDEN");
    }
    if (!booking.artisan_id) {
      throw createAppError("Booking has no assigned artisan.", 400, "INVALID_BOOKING_STATE");
    }
    if (await bookingsRepository.reviewExistsForBooking(bookingId, client)) {
      throw duplicateReviewError();
    }
    if (booking.status !== "SETTLED") {
      throw createAppError("Booking must be SETTLED before review.", 400, "INVALID_BOOKING_STATE");
    }

    const artisan = await bookingsRepository.lockArtisanForReview(booking.artisan_id, client);
    if (!artisan) {
      throw createAppError("Assigned artisan no longer exists.", 400, "INVALID_BOOKING_STATE");
    }

    let review;
    try {
      review = await bookingsRepository.createReview(
        {
          bookingId,
          reviewerId: customerId,
          reviewedUserId: artisan.user_id,
          rating,
          comment: comment?.trim() || null,
        },
        client
      );
    } catch (error) {
      if (error.code === "23505") throw duplicateReviewError();
      throw error;
    }

    const stats = await bookingsRepository.recalculateArtisanRating(artisan.user_id, client);
    const updated = await bookingsRepository.updateBookingStage(
      { bookingId, nextStatus: "REVIEWED" },
      client
    );

    return {
      review,
      bookingStatus: updated.status,
      artisan: { rating: Number(stats.rating), review_count: stats.review_count },
    };
  });
};

export const cancelBooking = async (bookingId, userId, role) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  return runInTransaction(async (client) => {
    const booking = await bookingsRepository.findBookingForUpdate(
      bookingId,
      client
    );
    if (!booking) {
      throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
    }

    const isCustomer = booking.customer_id === userId;
    const isArtisan = booking.artisan_user_id === userId;
    if (!isCustomer && !isArtisan && !isAdminRole(role)) {
      throw createAppError(
        "Forbidden: You do not have permission to cancel this booking.",
        403,
        "FORBIDDEN"
      );
    }

    if (!CANCELLABLE_STATUSES.includes(booking.status)) {
      throw createAppError(
        `Cannot cancel a booking while in ${booking.status} state.`,
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const cancelled = await bookingsRepository.cancelBooking(bookingId, client);

    const recipientUserIds = [];
    if (!isCustomer) recipientUserIds.push(booking.customer_id);
    if (booking.artisan_user_id && !isArtisan) {
      recipientUserIds.push(booking.artisan_user_id);
    }

    for (const recipientId of recipientUserIds) {
      await bookingsRepository.createNotification(
        {
          userId: recipientId,
          type: "BOOKING_CANCELLED",
          title: "Booking Cancelled",
          message: "A scheduled booking has been cancelled.",
        },
        client
      );
    }

    return { status: cancelled.status };
  });
};
