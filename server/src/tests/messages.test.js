import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Messages API (/api/v1/messages)", () => {
  const tomorrowDate = () => {
    const d = new Date(Date.now() + 86400000);
    return d.toLocaleDateString("en-CA");
  };

  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (
    email,
    name = "Test User",
    password = "Password123!"
  ) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password, name });
    const cookie = extractCookies(res);
    const { rows } = await pool.query(
      'SELECT id, email, name, role FROM "user" WHERE email = $1',
      [email]
    );
    return { cookie, user: rows[0] };
  };

  const seedCategory = async () => {
    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ('Plumbing', 'plumbing', 'Pipes and leaks')
       RETURNING *`
    );
    return rows[0];
  };

  const seedAddress = async (userId) => {
    const { rows } = await pool.query(
      `INSERT INTO addresses (user_id, sub_city, neighborhood, description, latitude, longitude)
       VALUES ($1, 'Bole', 'Rwanda', 'Blue gate house', 8.995, 38.789)
       RETURNING *`,
      [userId]
    );
    return rows[0];
  };

  const createVerifiedArtisan = async ({ email, name, categoryId }) => {
    const { cookie, user } = await registerUser(email, name);
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "artisan",
      user.id,
    ]);
    const { rows } = await pool.query(
      `INSERT INTO artisans
         (user_id, category_id, experience_years, service_area, bio, hourly_rate, rating, availability_status, is_verified)
       VALUES ($1, $2, 5, 'Bole', 'Experienced plumber', 400.00, 4.8, 'available', TRUE)
       RETURNING *`,
      [user.id, categoryId]
    );
    return { cookie, user, artisan: rows[0] };
  };

  const seedBooking = async ({
    customerId,
    artisanId = null,
    categoryId,
    addressId,
    status = "ACCEPTED",
  }) => {
    const { rows } = await pool.query(
      `INSERT INTO bookings (
         customer_id,
         artisan_id,
         category_id,
         address_id,
         description,
         scheduled_date,
         scheduled_time,
         status
       )
       VALUES ($1, $2, $3, $4, 'Kitchen faucet repair', $5, '14:00', $6)
       RETURNING *`,
      [customerId, artisanId, categoryId, addressId, tomorrowDate(), status]
    );
    return rows[0];
  };

  const setupBooking = async ({ assignArtisan = true } = {}) => {
    const category = await seedCategory();
    const customer = await registerUser("msg-customer@test.com", "Customer");
    const address = await seedAddress(customer.user.id);
    const artisan = assignArtisan
      ? await createVerifiedArtisan({
          email: "msg-artisan@test.com",
          name: "Artisan",
          categoryId: category.id,
        })
      : null;
    const booking = await seedBooking({
      customerId: customer.user.id,
      artisanId: artisan ? artisan.artisan.id : null,
      categoryId: category.id,
      addressId: address.id,
      status: assignArtisan ? "ACCEPTED" : "REQUESTED",
    });

    return { category, customer, address, artisan, booking };
  };

  describe("1. Authentication", () => {
    it("should return 401 for unauthenticated requests to message endpoints", async () => {
      const sendRes = await request(app).post("/api/v1/messages").send({
        bookingId: "00000000-0000-0000-0000-000000000001",
        senderId: "usr_a",
        receiverId: "usr_b",
        message: "Hello",
      });
      expect(sendRes.status).toBe(401);

      const listRes = await request(app).get(
        "/api/v1/messages/00000000-0000-0000-0000-000000000001"
      );
      expect(listRes.status).toBe(401);
    });
  });

  describe("2. POST /api/v1/messages", () => {
    it("should allow the assigned artisan and booking customer to message each other", async () => {
      const { customer, artisan, booking } = await setupBooking();

      const artisanMsg = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", artisan.cookie)
        .send({
          bookingId: booking.id,
          senderId: artisan.user.id,
          receiverId: customer.user.id,
          message: "Hello, I am near the clinic at the gate.",
        });

      expect(artisanMsg.status).toBe(201);
      expect(artisanMsg.body.success).toBe(true);
      expect(artisanMsg.body.data).toMatchObject({
        bookingId: booking.id,
        senderId: artisan.user.id,
        receiverId: customer.user.id,
        message: "Hello, I am near the clinic at the gate.",
      });
      expect(artisanMsg.body.data.messageId).toBeDefined();
      expect(artisanMsg.body.data.createdAt).toBeDefined();

      const customerMsg = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          senderId: customer.user.id,
          receiverId: artisan.user.id,
          message: "Coming out now to open the gate.",
        });

      expect(customerMsg.status).toBe(201);
      expect(customerMsg.body.data.senderId).toBe(customer.user.id);
      expect(customerMsg.body.data.receiverId).toBe(artisan.user.id);
    });

    it("should return 403 when senderId does not match the authenticated session user", async () => {
      const { customer, artisan, booking } = await setupBooking();

      const spoofRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          senderId: artisan.user.id,
          receiverId: customer.user.id,
          message: "Spoofed sender attempt.",
        });

      expect(spoofRes.status).toBe(403);
      expect(spoofRes.body.code).toBe("FORBIDDEN");
    });

    it("should return 403 when sender or receiver is not a booking participant", async () => {
      const { customer, artisan, booking } = await setupBooking();
      const stranger = await registerUser("msg-stranger@test.com", "Stranger");

      const strangerSenderRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", stranger.cookie)
        .send({
          bookingId: booking.id,
          senderId: stranger.user.id,
          receiverId: customer.user.id,
          message: "I am not on this booking.",
        });
      expect(strangerSenderRes.status).toBe(403);
      expect(strangerSenderRes.body.code).toBe("FORBIDDEN");

      const strangerReceiverRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          senderId: customer.user.id,
          receiverId: stranger.user.id,
          message: "Trying to message a stranger.",
        });
      expect(strangerReceiverRes.status).toBe(403);
      expect(strangerReceiverRes.body.code).toBe("FORBIDDEN");

      expect(artisan.user.id).not.toBe(stranger.user.id);
    });

    it("should validate required fields, UUID format, self-messaging, missing booking, and unassigned booking", async () => {
      const { customer, booking } = await setupBooking({ assignArtisan: false });

      const missingRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({ bookingId: booking.id, senderId: customer.user.id });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.code).toBe("VALIDATION_ERROR");

      const badUuidRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: "not-a-uuid",
          senderId: customer.user.id,
          receiverId: "someone",
          message: "Hello",
        });
      expect(badUuidRes.status).toBe(400);
      expect(badUuidRes.body.code).toBe("INVALID_ID");

      const selfMsgRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          senderId: customer.user.id,
          receiverId: customer.user.id,
          message: "Talking to myself",
        });
      expect(selfMsgRes.status).toBe(400);
      expect(selfMsgRes.body.code).toBe("VALIDATION_ERROR");

      const notFoundRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: "00000000-0000-0000-0000-000000000099",
          senderId: customer.user.id,
          receiverId: "other-user",
          message: "No booking here",
        });
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.code).toBe("BOOKING_NOT_FOUND");

      const unassignedRes = await request(app)
        .post("/api/v1/messages")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          senderId: customer.user.id,
          receiverId: "other-user",
          message: "No artisan assigned yet",
        });
      expect(unassignedRes.status).toBe(400);
      expect(unassignedRes.body.code).toBe("INVALID_BOOKING_STATE");
    });
  });

  describe("3. GET /api/v1/messages/:bookingId", () => {
    it("should return chronologically ordered conversation with senderRole to customer, artisan, and admin", async () => {
      const { customer, artisan, booking } = await setupBooking();
      const admin = await registerUser("msg-admin@test.com", "Admin");
      await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
        "administrator",
        admin.user.id,
      ]);
      const stranger = await registerUser("msg-viewer@test.com", "Stranger");

      const { rows: msgRows } = await pool.query(
        `INSERT INTO messages (booking_id, sender_id, receiver_id, message, created_at)
         VALUES
           ($1, $2, $3, 'I am near the clinic at the gate.', '2026-11-15T13:55:00Z'),
           ($1, $3, $2, 'On my way down!', '2026-11-15T13:56:00Z')
         RETURNING id`,
        [booking.id, artisan.user.id, customer.user.id]
      );

      for (const viewerCookie of [
        customer.cookie,
        artisan.cookie,
        admin.cookie,
      ]) {
        const res = await request(app)
          .get(`/api/v1/messages/${booking.id}`)
          .set("Cookie", viewerCookie);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toHaveLength(2);
        expect(res.body.data[0]).toMatchObject({
          id: msgRows[0].id,
          bookingId: booking.id,
          senderId: artisan.user.id,
          receiverId: customer.user.id,
          senderRole: "artisan",
          message: "I am near the clinic at the gate.",
        });
        expect(res.body.data[1]).toMatchObject({
          id: msgRows[1].id,
          bookingId: booking.id,
          senderId: customer.user.id,
          receiverId: artisan.user.id,
          senderRole: "customer",
          message: "On my way down!",
        });
      }

      const strangerRes = await request(app)
        .get(`/api/v1/messages/${booking.id}`)
        .set("Cookie", stranger.cookie);
      expect(strangerRes.status).toBe(403);
      expect(strangerRes.body.code).toBe("FORBIDDEN");
    });

    it("should return 400 for an invalid bookingId UUID and 404 for a non-existent booking", async () => {
      const user = await registerUser("msg-lookup@test.com", "User");

      const invalidRes = await request(app)
        .get("/api/v1/messages/not-a-uuid")
        .set("Cookie", user.cookie);
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.code).toBe("INVALID_ID");

      const missingRes = await request(app)
        .get("/api/v1/messages/00000000-0000-0000-0000-000000000099")
        .set("Cookie", user.cookie);
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.code).toBe("BOOKING_NOT_FOUND");
    });
  });
});
