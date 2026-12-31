import * as bookingsService from "../services/bookings.services.js";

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

export const createBooking = async (req, res, next) => {
  try {
    const booking = await bookingsService.createBookingRequest(
      req.user.id,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Booking request created successfully",
      data: booking,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const submitReview = async (req, res, next) => {
  try {
    const result = await bookingsService.submitReview(
      req.params.id,
      req.user.id,
      req.body
    );

    return res.status(201).json({ success: true, data: result });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const listBookings = async (req, res, next) => {
  try {
    const bookings = await bookingsService.listUserBookings(
      req.user.id,
      req.user.role,
      req.query
    );

    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const getBookingById = async (req, res, next) => {
  try {
    const booking = await bookingsService.getBookingDetails(
      req.params.id,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const respondToBooking = async (req, res, next) => {
  try {
    const result = await bookingsService.respondToBooking(
      req.params.id,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message:
        result.status === "ACCEPTED"
          ? "Booking accepted successfully"
          : "Booking declined and returned to dispatch",
      data: result,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const result = await bookingsService.updateBookingStatus(
      req.params.id,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Status updated successfully",
      data: result,
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    await bookingsService.cancelBooking(
      req.params.id,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
    });
  } catch (error) {
    return handleControllerError(res, error, next);
  }
};
