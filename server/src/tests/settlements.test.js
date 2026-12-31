import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Settlements API (/api/v1/settlements)", () => {
  let category;
  let customerCookie;
  let customerUser;
  let address;
  let artisanCookie;
  let artisanUser;
  let artisanProfile;
  let otherArtisanCookie;
  let strangerCookie;
  let adminCookie;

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

  const createVerifiedArtisan = async ({ email, name, hourlyRate = 400.0 }) => {
    const { cookie, user } = await registerUser(email, name);
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "artisan",
      user.id,
    ]);
    const { rows } = await pool.query(
      `INSERT INTO artisans
         (user_id, category_id, experience_years, service_area, bio, hourly_rate, rating, availability_status, is_verified)
       VALUES ($1, $2, 5, 'Bole', 'Experienced plumber', $3, 4.8, 'available', TRUE)
       RETURNING *`,
      [user.id, category.id, hourlyRate]
    );
    return { cookie, user, artisan: rows[0] };
  };

  const seedCompletedBookingWithSettlement = async ({
    bookingStatus = "COMPLETED",
    settlementStatus = "pending",
    paymentMethod = null,
  } = {}) => {
    const { rows: bookingRows } = await pool.query(
      `INSERT INTO bookings (
         customer_id,
         artisan_id,
         category_id,
         address_id,
         description,
         scheduled_date,
         scheduled_time,
         status,
         started_at,
         completed_at
       )
       VALUES (
         $1, $2, $3, $4,
         'Sink pipe replacement',
         $5, '14:00', $6,
         '2026-11-15T12:00:00Z',
         '2026-11-15T13:30:00Z'
       )
       RETURNING id`,
      [
        customerUser.id,
        artisanProfile.id,
        category.id,
        address.id,
        tomorrowDate(),
        bookingStatus,
      ]
    );
    const bookingId = bookingRows[0].id;

    const { rows: settlementRows } = await pool.query(
      `INSERT INTO settlements (
         booking_id,
         labor_amount,
         platform_fee,
         amount,
         payment_method,
         status
       )
       VALUES ($1, 600.00, 60.00, 660.00, $2, $3)
       RETURNING id`,
      [bookingId, paymentMethod, settlementStatus]
    );

    return {
      bookingId,
      settlementId: settlementRows[0].id,
    };
  };

  beforeEach(async () => {
    const catRes = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ('Plumbing', 'plumbing', 'Pipe and leak repair', TRUE)
       RETURNING id, name, slug`
    );
    category = catRes.rows[0];

    const customerSetup = await registerUser(
      "customer@example.com",
      "Sara Tesfaye"
    );
    customerCookie = customerSetup.cookie;
    customerUser = customerSetup.user;

    const addrRes = await request(app)
      .post("/api/v1/addresses")
      .set("Cookie", customerCookie)
      .send({
        subCity: "Bole",
        neighborhood: "Woreda 03 / Rwanda",
        description: "House 412, behind Edna Mall",
        latitude: 9.0054,
        longitude: 38.7636,
      });
    address = addrRes.body.data;

    const artisanSetup = await createVerifiedArtisan({
      email: "artisan@example.com",
      name: "Abebe Kebede",
      hourlyRate: 400.0,
    });
    artisanCookie = artisanSetup.cookie;
    artisanUser = artisanSetup.user;
    artisanProfile = artisanSetup.artisan;

    const otherArtisan = await createVerifiedArtisan({
      email: "other-artisan@example.com",
      name: "Dawit Mekonnen",
      hourlyRate: 350.0,
    });
    otherArtisanCookie = otherArtisan.cookie;

    const stranger = await registerUser("stranger@example.com", "Stranger");
    strangerCookie = stranger.cookie;

    const adminSetup = await registerUser("admin@example.com", "Admin User");
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "administrator",
      adminSetup.user.id,
    ]);
    adminCookie = adminSetup.cookie;
  });

  describe("GET /api/v1/settlements/booking/:bookingId", () => {
    it("should return 401 when unauthenticated", async () => {
      const res = await request(app).get(
        "/api/v1/settlements/booking/00000000-0000-0000-0000-000000000000"
      );
      expect(res.statusCode).toBe(401);
    });

    it("should return 400 for an invalid booking UUID", async () => {
      const res = await request(app)
        .get("/api/v1/settlements/booking/not-a-uuid")
        .set("Cookie", customerCookie);

      expect(res.statusCode).toBe(400);
      expect(res.body.code).toBe("INVALID_ID");
    });

    it("should return 404 when no settlement exists for the booking", async () => {
      const res = await request(app)
        .get(
          "/api/v1/settlements/booking/00000000-0000-0000-0000-000000000000"
        )
        .set("Cookie", customerCookie);

      expect(res.statusCode).toBe(404);
      expect(res.body.code).toBe("SETTLEMENT_NOT_FOUND");
    });

    it("should allow customer, assigned artisan, and admin to view settlement details and block outsiders", async () => {
      const { bookingId, settlementId } =
        await seedCompletedBookingWithSettlement();

      const expectedData = {
        settlementId,
        bookingId,
        hourlyRate: 400,
        hoursWorked: 1.5,
        laborAmount: 600,
        platformFee: 60,
        amount: 660,
        paymentMethod: null,
        status: "pending",
        confirmedBy: null,
        confirmedAt: null,
      };

      for (const cookie of [customerCookie, artisanCookie, adminCookie]) {
        const res = await request(app)
          .get(`/api/v1/settlements/booking/${bookingId}`)
          .set("Cookie", cookie);

        expect(res.statusCode).toBe(200);
        expect(res.body).toEqual({
          success: true,
          data: expectedData,
        });
      }

      const outsiderRes = await request(app)
        .get(`/api/v1/settlements/booking/${bookingId}`)
        .set("Cookie", strangerCookie);
      expect(outsiderRes.statusCode).toBe(403);
      expect(outsiderRes.body.code).toBe("FORBIDDEN");

      const otherArtisanRes = await request(app)
        .get(`/api/v1/settlements/booking/${bookingId}`)
        .set("Cookie", otherArtisanCookie);
      expect(otherArtisanRes.statusCode).toBe(403);
      expect(otherArtisanRes.body.code).toBe("FORBIDDEN");
    });
  });

  describe("PATCH /api/v1/settlements/:id/confirm", () => {
    it("should return 401 when unauthenticated and 403 for customers", async () => {
      const { settlementId } = await seedCompletedBookingWithSettlement();

      const unauthRes = await request(app)
        .patch(`/api/v1/settlements/${settlementId}/confirm`)
        .send({ paymentMethod: "cash" });
      expect(unauthRes.statusCode).toBe(401);

      const customerRes = await request(app)
        .patch(`/api/v1/settlements/${settlementId}/confirm`)
        .set("Cookie", customerCookie)
        .send({ paymentMethod: "cash" });
      expect(customerRes.statusCode).toBe(403);
    });

    it("should return 400 for invalid settlement UUID or invalid paymentMethod", async () => {
      const badIdRes = await request(app)
        .patch("/api/v1/settlements/not-a-uuid/confirm")
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "cash" });
      expect(badIdRes.statusCode).toBe(400);
      expect(badIdRes.body.code).toBe("INVALID_ID");

      const { settlementId } = await seedCompletedBookingWithSettlement();
      const badMethodRes = await request(app)
        .patch(`/api/v1/settlements/${settlementId}/confirm`)
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "bank_transfer" });
      expect(badMethodRes.statusCode).toBe(400);
      expect(badMethodRes.body.code).toBe("VALIDATION_ERROR");
    });

    it("should return 404 when settlement does not exist and 403 for a different artisan", async () => {
      const notFoundRes = await request(app)
        .patch(
          "/api/v1/settlements/00000000-0000-0000-0000-000000000000/confirm"
        )
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "cash" });
      expect(notFoundRes.statusCode).toBe(404);
      expect(notFoundRes.body.code).toBe("SETTLEMENT_NOT_FOUND");

      const { settlementId } = await seedCompletedBookingWithSettlement();
      const wrongArtisanRes = await request(app)
        .patch(`/api/v1/settlements/${settlementId}/confirm`)
        .set("Cookie", otherArtisanCookie)
        .send({ paymentMethod: "telebirr_transfer" });
      expect(wrongArtisanRes.statusCode).toBe(403);
      expect(wrongArtisanRes.body.code).toBe("FORBIDDEN");
    });

    it("should confirm offline settlement, transition booking to SETTLED, and notify customer", async () => {
      const { bookingId, settlementId } =
        await seedCompletedBookingWithSettlement();

      const res = await request(app)
        .patch(`/api/v1/settlements/${settlementId}/confirm`)
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "telebirr_transfer" });

      expect(res.statusCode).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        message: "Settlement confirmed. Booking is now SETTLED.",
        data: {
          settlementId,
          bookingStatus: "SETTLED",
          settlementStatus: "confirmed",
          laborAmount: 600,
          platformFee: 60,
          amount: 660,
          paymentMethod: "telebirr_transfer",
          confirmedAt: expect.any(String),
        },
      });

      const { rows: sRows } = await pool.query(
        "SELECT status, payment_method, confirmed_by, confirmed_at FROM settlements WHERE id = $1",
        [settlementId]
      );
      expect(sRows[0]).toMatchObject({
        status: "confirmed",
        payment_method: "telebirr_transfer",
        confirmed_by: artisanUser.id,
      });
      expect(sRows[0].confirmed_at).not.toBeNull();

      const { rows: bRows } = await pool.query(
        "SELECT status FROM bookings WHERE id = $1",
        [bookingId]
      );
      expect(bRows[0].status).toBe("SETTLED");

      const { rows: nRows } = await pool.query(
        "SELECT user_id, type FROM notifications WHERE user_id = $1 AND type = 'SETTLEMENT_CONFIRMED'",
        [customerUser.id]
      );
      expect(nRows).toHaveLength(1);
    });

    it("should reject confirming an already confirmed settlement or a non-COMPLETED booking", async () => {
      const confirmed = await seedCompletedBookingWithSettlement({
        bookingStatus: "SETTLED",
        settlementStatus: "confirmed",
        paymentMethod: "cash",
      });
      const doubleConfirmRes = await request(app)
        .patch(`/api/v1/settlements/${confirmed.settlementId}/confirm`)
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "cash" });
      expect(doubleConfirmRes.statusCode).toBe(400);
      expect(doubleConfirmRes.body.code).toBe("INVALID_SETTLEMENT_STATE");

      const disputed = await seedCompletedBookingWithSettlement({
        bookingStatus: "DISPUTED",
        settlementStatus: "pending",
      });
      const wrongBookingStateRes = await request(app)
        .patch(`/api/v1/settlements/${disputed.settlementId}/confirm`)
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "cbe_transfer" });
      expect(wrongBookingStateRes.statusCode).toBe(400);
      expect(wrongBookingStateRes.body.code).toBe("INVALID_BOOKING_STATE");
    });

    it("should work end-to-end after completing a booking via the bookings lifecycle", async () => {
      const createRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Full booking to settlement test",
          scheduledDate: tomorrowDate(),
          scheduledTime: "10:00",
        });
      const bookingId = createRes.body.data.bookingId;

      await request(app)
        .patch(`/api/v1/bookings/${bookingId}/respond`)
        .set("Cookie", artisanCookie)
        .send({ action: "accept" });

      for (const stage of ["EN_ROUTE", "ARRIVED", "IN_PROGRESS"]) {
        const stepRes = await request(app)
          .patch(`/api/v1/bookings/${bookingId}/status`)
          .set("Cookie", artisanCookie)
          .send({ status: stage });
        expect(stepRes.statusCode).toBe(200);
      }

      await pool.query(
        "UPDATE bookings SET started_at = NOW() - INTERVAL '90 minutes' WHERE id = $1",
        [bookingId]
      );

      const completeRes = await request(app)
        .patch(`/api/v1/bookings/${bookingId}/status`)
        .set("Cookie", artisanCookie)
        .send({ status: "COMPLETED" });
      expect(completeRes.statusCode).toBe(200);

      const getRes = await request(app)
        .get(`/api/v1/settlements/booking/${bookingId}`)
        .set("Cookie", customerCookie);
      expect(getRes.statusCode).toBe(200);
      expect(getRes.body.data.hoursWorked).toBeCloseTo(1.5, 2);
      expect(getRes.body.data.status).toBe("pending");

      const confirmRes = await request(app)
        .patch(`/api/v1/settlements/${getRes.body.data.settlementId}/confirm`)
        .set("Cookie", artisanCookie)
        .send({ paymentMethod: "cbe_transfer" });
      expect(confirmRes.statusCode).toBe(200);
      expect(confirmRes.body.data.bookingStatus).toBe("SETTLED");
      expect(confirmRes.body.data.paymentMethod).toBe("cbe_transfer");
    });
  });
});
