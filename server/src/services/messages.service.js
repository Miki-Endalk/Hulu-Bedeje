import * as messagesRepository from "../repositories/messages.repository.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const createAppError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const isAdminRole = (role) =>
  ["admin", "administrator"].includes((role || "").toLowerCase());

export const sendMessage = async (authenticatedUserId, payload = {}) => {
  payload = payload ?? {};
  const { bookingId, senderId, receiverId, message } = payload;

  if (
    typeof bookingId !== "string" ||
    !bookingId.trim() ||
    typeof senderId !== "string" ||
    !senderId.trim() ||
    typeof receiverId !== "string" ||
    !receiverId.trim() ||
    typeof message !== "string" ||
    !message.trim()
  ) {
    throw createAppError(
      "bookingId, senderId, receiverId, and message are required.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const normalizedBookingId = bookingId.trim();
  const normalizedSenderId = senderId.trim();
  const normalizedReceiverId = receiverId.trim();
  const normalizedMessage = message.trim();

  if (!UUID_REGEX.test(normalizedBookingId)) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  // Prevent identity spoofing: senderId must match the authenticated session user
  if (normalizedSenderId !== authenticatedUserId) {
    throw createAppError(
      "Forbidden: senderId must match the authenticated user.",
      403,
      "FORBIDDEN"
    );
  }

  if (normalizedSenderId === normalizedReceiverId) {
    throw createAppError(
      "senderId and receiverId must be different users.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const booking = await messagesRepository.findBookingParticipants(
    normalizedBookingId
  );
  if (!booking) {
    throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
  }

  if (!booking.artisan_user_id) {
    throw createAppError(
      "Cannot send messages until an artisan is assigned to this booking.",
      400,
      "INVALID_BOOKING_STATE"
    );
  }

  const participants = [booking.customer_id, booking.artisan_user_id];
  const isSenderParticipant = participants.includes(normalizedSenderId);
  const isReceiverParticipant = participants.includes(normalizedReceiverId);

  if (!isSenderParticipant || !isReceiverParticipant) {
    throw createAppError(
      "Forbidden: Both sender and receiver must be participants on this booking.",
      403,
      "FORBIDDEN"
    );
  }

  return messagesRepository.createMessage({
    bookingId: normalizedBookingId,
    senderId: normalizedSenderId,
    receiverId: normalizedReceiverId,
    message: normalizedMessage,
  });
};

export const getBookingConversation = async (bookingId, userId, role) => {
  if (!UUID_REGEX.test(bookingId ?? "")) {
    throw createAppError("Invalid booking ID format.", 400, "INVALID_ID");
  }

  const booking = await messagesRepository.findBookingParticipants(bookingId);
  if (!booking) {
    throw createAppError("Booking not found.", 404, "BOOKING_NOT_FOUND");
  }

  const isParticipant =
    booking.customer_id === userId || booking.artisan_user_id === userId;

  if (!isParticipant && !isAdminRole(role)) {
    throw createAppError(
      "Forbidden: You do not have access to this conversation.",
      403,
      "FORBIDDEN"
    );
  }

  return messagesRepository.findMessagesByBookingId(bookingId);
};
