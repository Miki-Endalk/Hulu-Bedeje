import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Disputes API (/api/v1/disputes)", () => {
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

  const createAdmin = async (email, role = "admin") => {
    const { cookie, user } = await registerUser(email, "Admin User");
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      role,
      user.id,
    ]);
    return { cookie, user };
  };

  const seedBooking = async ({
    customerId,
    artisanId = null,
    categoryId,
    addressId,
    status = "COMPLETED",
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

  const setupParticipants = async ({ withAdmin = true } = {}) => {
    const category = await seedCategory();
    const customer = await registerUser("disp-customer@test.com", "Customer");
    const address = await seedAddress(customer.user.id);
    const artisan = await createVerifiedArtisan({
      email: "disp-artisan@test.com",
      name: "Artisan",
      categoryId: category.id,
    });
    const admin = withAdmin
      ? await createAdmin("disp-admin@test.com", "admin")
      : null;

    return { category, customer, address, artisan, admin };
  };

  describe("1. Authentication", () => {
    it("should return 401 for unauthenticated requests to dispute endpoints", async () => {
      const createRes = await request(app).post("/api/v1/disputes").send({
        bookingId: "00000000-0000-0000-0000-000000000001",
        reason: "Defective repair",
        description: "Still leaking.",
      });
      expect(createRes.status).toBe(401);

      const getRes = await request(app).get(
        "/api/v1/disputes/00000000-0000-0000-0000-000000000001"
      );
      expect(getRes.status).toBe(401);
    });
  });

  describe("2. POST /api/v1/disputes", () => {
    it("should allow the booking customer to open a dispute, transition booking to DISPUTED, and notify admins", async () => {
      const { category, customer, address, artisan, admin } =
        await setupParticipants();
      const booking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "COMPLETED",
      });

      const res = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          reason: "Defective repair",
          description:
            "Technician left without testing the faucet and it started leaking immediately.",
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        success: true,
        message: "Dispute created. Admin review pending.",
        data: {
          status: "opened",
        },
      });
      expect(res.body.data.disputeId).toBeDefined();

      const { rows: bookingRows } = await pool.query(
        "SELECT status FROM bookings WHERE id = $1",
        [booking.id]
      );
      expect(bookingRows[0].status).toBe("DISPUTED");

      const { rows: notifRows } = await pool.query(
        "SELECT user_id, type, title, message FROM notifications WHERE user_id = $1 AND type = 'DISPUTE_OPENED'",
        [admin.user.id]
      );
      expect(notifRows).toHaveLength(1);
      expect(notifRows[0].message).toContain(booking.id);
    });

    it("should allow the assigned artisan to open a dispute (e.g., non-payment)", async () => {
      const { category, customer, address, artisan } =
        await setupParticipants();
      const booking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "COMPLETED",
      });

      const res = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", artisan.cookie)
        .send({
          bookingId: booking.id,
          reason: "Non-payment",
          description: "Customer refused to settle after job completion.",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe("opened");
    });

    it("should notify users with role 'administrator' as well as 'admin'", async () => {
      const { category, customer, address, artisan } = await setupParticipants({
        withAdmin: false,
      });
      const administrator = await createAdmin(
        "disp-super@test.com",
        "administrator"
      );
      const booking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "IN_PROGRESS",
      });

      const res = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          reason: "Damaged property",
          description: "Cabinet hinge was broken during work.",
        });

      expect(res.status).toBe(201);

      const { rows } = await pool.query(
        "SELECT user_id, type FROM notifications WHERE user_id = $1 AND type = 'DISPUTE_OPENED'",
        [administrator.user.id]
      );
      expect(rows).toHaveLength(1);
    });

    it("should return 403 when a stranger tries to open a dispute", async () => {
      const { category, customer, address, artisan } = await setupParticipants({
        withAdmin: false,
      });
      const stranger = await registerUser("disp-stranger@test.com", "Stranger");
      const booking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "COMPLETED",
      });

      const res = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", stranger.cookie)
        .send({
          bookingId: booking.id,
          reason: "Test",
          description: "Unauthorized attempt.",
        });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("FORBIDDEN");
    });

    it("should validate required fields, UUID format, reason length, and booking state", async () => {
      const { category, customer, address, artisan } = await setupParticipants({
        withAdmin: false,
      });

      const missingRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({ bookingId: "", reason: "No desc" });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.code).toBe("VALIDATION_ERROR");

      const badIdRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: "not-a-uuid",
          reason: "Defective repair",
          description: "Still leaking.",
        });
      expect(badIdRes.status).toBe(400);
      expect(badIdRes.body.code).toBe("INVALID_ID");

      const longReasonRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: "00000000-0000-0000-0000-000000000001",
          reason: "x".repeat(151),
          description: "Reason too long.",
        });
      expect(longReasonRes.status).toBe(400);
      expect(longReasonRes.body.code).toBe("VALIDATION_ERROR");

      const missingBookingRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: "00000000-0000-0000-0000-000000000099",
          reason: "Defective repair",
          description: "Booking does not exist.",
        });
      expect(missingBookingRes.status).toBe(404);
      expect(missingBookingRes.body.code).toBe("BOOKING_NOT_FOUND");

      const cancelledBooking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "CANCELLED",
      });

      const cancelledRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: cancelledBooking.id,
          reason: "Bad state",
          description: "Trying to dispute a cancelled booking.",
        });
      expect(cancelledRes.status).toBe(400);
      expect(cancelledRes.body.code).toBe("INVALID_BOOKING_STATE");
    });

    it("should return 409 when trying to open a duplicate dispute on an already DISPUTED booking", async () => {
      const { category, customer, address, artisan } = await setupParticipants({
        withAdmin: false,
      });
      const booking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "COMPLETED",
      });

      const firstRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          reason: "Defective repair",
          description: "First dispute.",
        });
      expect(firstRes.status).toBe(201);

      const secondRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", artisan.cookie)
        .send({
          bookingId: booking.id,
          reason: "Duplicate",
          description: "Second dispute on same booking.",
        });
      expect(secondRes.status).toBe(409);
      expect(secondRes.body.code).toBe("DISPUTE_ALREADY_EXISTS");
    });
  });

  describe("3. GET /api/v1/disputes/:id", () => {
    it("should allow creator, counterparty, and admin to view dispute details, and block strangers", async () => {
      const { category, customer, address, artisan, admin } =
        await setupParticipants();
      const stranger = await registerUser("disp-viewer@test.com", "Stranger");
      const booking = await seedBooking({
        customerId: customer.user.id,
        artisanId: artisan.artisan.id,
        categoryId: category.id,
        addressId: address.id,
        status: "COMPLETED",
      });

      const createRes = await request(app)
        .post("/api/v1/disputes")
        .set("Cookie", customer.cookie)
        .send({
          bookingId: booking.id,
          reason: "Defective repair",
          description: "Technician left without testing the faucet.",
        });
      const disputeId = createRes.body.data.disputeId;

      for (const viewerCookie of [
        customer.cookie,
        artisan.cookie,
        admin.cookie,
      ]) {
        const res = await request(app)
          .get(`/api/v1/disputes/${disputeId}`)
          .set("Cookie", viewerCookie);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({
          success: true,
          data: {
            id: disputeId,
            bookingId: booking.id,
            reason: "Defective repair",
            description: "Technician left without testing the faucet.",
            status: "opened",
            resolution: null,
          },
        });
      }

      const strangerRes = await request(app)
        .get(`/api/v1/disputes/${disputeId}`)
        .set("Cookie", stranger.cookie);
      expect(strangerRes.status).toBe(403);
      expect(strangerRes.body.code).toBe("FORBIDDEN");
    });

    it("should return 400 for an invalid UUID and 404 for a non-existent dispute", async () => {
      const customer = await registerUser("disp-lookup@test.com", "Customer");

      const invalidRes = await request(app)
        .get("/api/v1/disputes/not-a-uuid")
        .set("Cookie", customer.cookie);
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.code).toBe("INVALID_ID");

      const missingRes = await request(app)
        .get("/api/v1/disputes/00000000-0000-0000-0000-000000000099")
        .set("Cookie", customer.cookie);
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.code).toBe("DISPUTE_NOT_FOUND");
    });
  });
});
