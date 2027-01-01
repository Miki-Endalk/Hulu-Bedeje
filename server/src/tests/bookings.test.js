import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Bookings API (/api/v1/bookings)", () => {
  let category;
  let otherCategory;
  let customerCookie;
  let customerUser;
  let address;
  let artisanCookie;
  let artisanProfile;
  let otherArtisanProfile;

  const tomorrowDate = () => {
    const d = new Date(Date.now() + 86400000);
    return d.toLocaleDateString("en-CA");
  };

  const pastDate = () => {
    const d = new Date(Date.now() - 86400000 * 2);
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

  const createVerifiedArtisan = async ({
    email,
    name,
    categoryId,
    hourlyRate = 400.0,
    isVerified = true,
    availabilityStatus = "available",
  }) => {
    const { cookie, user } = await registerUser(email, name);
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "artisan",
      user.id,
    ]);
    const { rows } = await pool.query(
      `INSERT INTO artisans
         (user_id, category_id, experience_years, service_area, bio, hourly_rate, rating, availability_status, is_verified)
       VALUES ($1, $2, 5, 'Bole', 'Experienced technician', $3, 4.8, $4, $5)
       RETURNING *`,
      [user.id, categoryId, hourlyRate, availabilityStatus, isVerified]
    );
    return { cookie, user, artisan: rows[0] };
  };

  beforeEach(async () => {
    const catRes = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ('Plumbing', 'plumbing', 'Pipe and leak repair', TRUE),
              ('Electrical', 'electrical', 'Wiring and panel repair', TRUE)
       RETURNING id, name, slug`
    );
    category = catRes.rows[0];
    otherCategory = catRes.rows[1];

    const customerSetup = await registerUser("customer@example.com", "Sara Tesfaye");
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

    const verifiedArtisan = await createVerifiedArtisan({
      email: "artisan@example.com",
      name: "Abebe Kebede",
      categoryId: category.id,
      hourlyRate: 400.0,
    });
    artisanCookie = verifiedArtisan.cookie;
    artisanProfile = verifiedArtisan.artisan;

    const anotherArtisan = await createVerifiedArtisan({
      email: "artisan2@example.com",
      name: "Dawit Mekonnen",
      categoryId: otherCategory.id,
      hourlyRate: 350.0,
    });
    otherArtisanProfile = anotherArtisan.artisan;
  });

  describe("POST /api/v1/bookings", () => {
    it("should return 401 when unauthenticated", async () => {
      const res = await request(app).post("/api/v1/bookings").send({});
      expect(res.statusCode).toBe(401);
    });

    it("should create an open REQUESTED booking when preferredArtisanId is omitted", async () => {
      const res = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          description: "Kitchen pipe leaking under sink.",
          scheduledDate: tomorrowDate(),
          scheduledTime: "14:00",
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toMatchObject({
        success: true,
        data: {
          bookingId: expect.any(String),
          status: "REQUESTED",
          scheduledDate: tomorrowDate(),
          scheduledTime: "14:00",
          artisan: null,
        },
      });
    });

    it("should create a directly ASSIGNED booking when an eligible verified preferredArtisanId is provided", async () => {
      const res = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Water heater installation",
          scheduledDate: tomorrowDate(),
          scheduledTime: "10:30",
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toMatchObject({
        success: true,
        data: {
          bookingId: expect.any(String),
          status: "ASSIGNED",
          artisan: {
            id: artisanProfile.id,
            name: "Abebe Kebede",
            rating: 4.8,
          },
        },
      });
    });

    it("should reject past scheduledDate with 400 and foreign addressId with 403", async () => {
      const pastRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          description: "Past booking test",
          scheduledDate: pastDate(),
          scheduledTime: "09:00",
        });
      expect(pastRes.statusCode).toBe(400);
      expect(pastRes.body.code).toBe("VALIDATION_ERROR");

      const { cookie: otherCustomerCookie } = await registerUser(
        "othercustomer@example.com",
        "Other User"
      );
      const foreignRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", otherCustomerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          description: "Unauthorized address booking",
          scheduledDate: tomorrowDate(),
          scheduledTime: "09:00",
        });
      expect(foreignRes.statusCode).toBe(403);
      expect(foreignRes.body.code).toBe("FORBIDDEN");
    });

    it("should reject preferredArtisanId from a mismatched category or unverified artisan", async () => {
      const mismatchRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: otherArtisanProfile.id,
          description: "Category mismatch",
          scheduledDate: tomorrowDate(),
          scheduledTime: "11:00",
        });
      expect(mismatchRes.statusCode).toBe(400);
      expect(mismatchRes.body.code).toBe("CATEGORY_MISMATCH");

      const unverified = await createVerifiedArtisan({
        email: "unverified@example.com",
        name: "Unverified Tech",
        categoryId: category.id,
        isVerified: false,
      });
      const unverifiedRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: unverified.artisan.id,
          description: "Unverified artisan check",
          scheduledDate: tomorrowDate(),
          scheduledTime: "11:00",
        });
      expect(unverifiedRes.statusCode).toBe(400);
      expect(unverifiedRes.body.code).toBe("ARTISAN_NOT_VERIFIED");
    });
  });

  describe("GET /api/v1/bookings and GET /api/v1/bookings/:id", () => {
    it("should scope listings to owner customer and assigned artisan, and block unrelated users with 403", async () => {
      const createRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Shower drain clogged",
          scheduledDate: tomorrowDate(),
          scheduledTime: "15:00",
        });
      const bookingId = createRes.body.data.bookingId;

      const customerList = await request(app)
        .get("/api/v1/bookings")
        .set("Cookie", customerCookie);
      expect(customerList.statusCode).toBe(200);
      expect(customerList.body.data).toHaveLength(1);
      expect(customerList.body.data[0].artisan.name).toBe("Abebe Kebede");

      const artisanList = await request(app)
        .get("/api/v1/bookings")
        .set("Cookie", artisanCookie);
      expect(artisanList.statusCode).toBe(200);
      expect(artisanList.body.data).toHaveLength(1);

      const { cookie: strangerCookie } = await registerUser(
        "stranger@example.com",
        "Stranger"
      );
      const strangerDetail = await request(app)
        .get(`/api/v1/bookings/${bookingId}`)
        .set("Cookie", strangerCookie);
      expect(strangerDetail.statusCode).toBe(403);
    });
  });

  describe("PATCH /api/v1/bookings/:id/respond, /status, and /cancel", () => {
    it("should clear artisan_id and revert to REQUESTED when artisan declines", async () => {
      const createRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Fix kitchen tap",
          scheduledDate: tomorrowDate(),
          scheduledTime: "12:00",
        });
      const bookingId = createRes.body.data.bookingId;

      const declineRes = await request(app)
        .patch(`/api/v1/bookings/${bookingId}/respond`)
        .set("Cookie", artisanCookie)
        .send({ action: "decline" });

      expect(declineRes.statusCode).toBe(200);
      expect(declineRes.body.data.status).toBe("REQUESTED");

      const { rows } = await pool.query(
        "SELECT status, artisan_id FROM bookings WHERE id = $1",
        [bookingId]
      );
      expect(rows[0]).toEqual({ status: "REQUESTED", artisan_id: null });
    });

    it("should reject out-of-order stage transitions with 400 INVALID_BOOKING_STATE", async () => {
      const createRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Replace valve",
          scheduledDate: tomorrowDate(),
          scheduledTime: "12:00",
        });
      const bookingId = createRes.body.data.bookingId;

      await request(app)
        .patch(`/api/v1/bookings/${bookingId}/respond`)
        .set("Cookie", artisanCookie)
        .send({ action: "accept" });

      const invalidJump = await request(app)
        .patch(`/api/v1/bookings/${bookingId}/status`)
        .set("Cookie", artisanCookie)
        .send({ status: "COMPLETED" });

      expect(invalidJump.statusCode).toBe(400);
      expect(invalidJump.body).toMatchObject({
        success: false,
        code: "INVALID_BOOKING_STATE",
      });
    });

    it("should run full sequential lifecycle through COMPLETED and compute 10% settlement fee", async () => {
      const createRes = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Install new water pump",
          scheduledDate: tomorrowDate(),
          scheduledTime: "09:00",
        });
      const bookingId = createRes.body.data.bookingId;

      const acceptRes = await request(app)
        .patch(`/api/v1/bookings/${bookingId}/respond`)
        .set("Cookie", artisanCookie)
        .send({ action: "accept" });
      expect(acceptRes.statusCode).toBe(200);

      for (const stage of ["EN_ROUTE", "ARRIVED", "IN_PROGRESS"]) {
        const stepRes = await request(app)
          .patch(`/api/v1/bookings/${bookingId}/status`)
          .set("Cookie", artisanCookie)
          .send({ status: stage });
        expect(stepRes.statusCode).toBe(200);
        expect(stepRes.body.data.status).toBe(stage);
      }

      // Backdate started_at by exactly 1.5 hours to verify 400 ETB/hr * 1.5 = 600 + 60 = 660 ETB
      await pool.query(
        "UPDATE bookings SET started_at = NOW() - INTERVAL '90 minutes' WHERE id = $1",
        [bookingId]
      );

      const completeRes = await request(app)
        .patch(`/api/v1/bookings/${bookingId}/status`)
        .set("Cookie", artisanCookie)
        .send({ status: "COMPLETED" });

      expect(completeRes.statusCode).toBe(200);
      expect(completeRes.body.data.status).toBe("COMPLETED");
      expect(completeRes.body.data.settlement).toMatchObject({
        bookingId,
        laborAmount: 600,
        platformFee: 60,
        amount: 660,
        status: "pending",
        paymentMethod: null,
      });
    });

    it("should allow customer to cancel while REQUESTED/ACCEPTED and block cancellation once IN_PROGRESS", async () => {
      const reqBooking = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          description: "Open request to cancel",
          scheduledDate: tomorrowDate(),
          scheduledTime: "16:00",
        });
      const openId = reqBooking.body.data.bookingId;

      const cancelOpenRes = await request(app)
        .patch(`/api/v1/bookings/${openId}/cancel`)
        .set("Cookie", customerCookie);
      expect(cancelOpenRes.statusCode).toBe(200);

      const directBooking = await request(app)
        .post("/api/v1/bookings")
        .set("Cookie", customerCookie)
        .send({
          categoryId: category.id,
          addressId: address.id,
          preferredArtisanId: artisanProfile.id,
          description: "Job already in progress",
          scheduledDate: tomorrowDate(),
          scheduledTime: "17:00",
        });
      const activeId = directBooking.body.data.bookingId;

      await request(app)
        .patch(`/api/v1/bookings/${activeId}/respond`)
        .set("Cookie", artisanCookie)
        .send({ action: "accept" });
      for (const stage of ["EN_ROUTE", "ARRIVED", "IN_PROGRESS"]) {
        await request(app)
          .patch(`/api/v1/bookings/${activeId}/status`)
          .set("Cookie", artisanCookie)
          .send({ status: stage });
      }

      const lateCancelRes = await request(app)
        .patch(`/api/v1/bookings/${activeId}/cancel`)
        .set("Cookie", customerCookie);
      expect(lateCancelRes.statusCode).toBe(400);
      expect(lateCancelRes.body.code).toBe("INVALID_BOOKING_STATE");
      expect(customerUser.id).toBeTruthy();
    });
  });

  describe("POST /api/v1/bookings/:id/review", () => {
    const createReviewBooking = async (status = "SETTLED") => {
      const { rows } = await pool.query(
        `INSERT INTO bookings (
           customer_id, artisan_id, category_id, address_id, description,
           scheduled_date, scheduled_time, status, started_at, completed_at
         )
         VALUES ($1, $2, $3, $4, 'Repair leaking tap',
                 CURRENT_DATE, '10:00', $5, NOW() - INTERVAL '1 hour', NOW())
         RETURNING id`,
        [customerUser.id, artisanProfile.id, category.id, address.id, status]
      );
      return rows[0].id;
    };

    const submitReview = (bookingId, body, cookie = customerCookie) =>
      request(app)
        .post(`/api/v1/bookings/${bookingId}/review`)
        .set("Cookie", cookie)
        .send(body);

    const getArtisanStats = async () => {
      const { rows } = await pool.query(
        "SELECT rating::float AS rating, review_count FROM artisans WHERE id = $1",
        [artisanProfile.id]
      );
      return rows[0];
    };

    afterEach(async () => {
      await pool.query('TRUNCATE TABLE reviews, bookings, categories, "user" RESTART IDENTITY CASCADE');
    });

    it("returns 401 without a session", async () => {
      const bookingId = await createReviewBooking();
      await request(app)
        .post(`/api/v1/bookings/${bookingId}/review`)
        .send({ rating: 5 })
        .expect(401);
    });

    it("returns 403 for the assigned artisan", async () => {
      const bookingId = await createReviewBooking();
      await submitReview(bookingId, { rating: 5 }, artisanCookie).expect(403);
    });

    it("returns 403 FORBIDDEN for a different customer (BR-05)", async () => {
      const bookingId = await createReviewBooking();
      const { cookie } = await registerUser("other-reviewer@example.com");
      const res = await submitReview(bookingId, { rating: 5 }, cookie).expect(403);
      expect(res.body).toMatchObject({ success: false, code: "FORBIDDEN" });
    });

    it("returns 404 BOOKING_NOT_FOUND for an unknown booking UUID", async () => {
      const res = await submitReview("11111111-1111-4111-8111-111111111111", {
        rating: 5,
      }).expect(404);
      expect(res.body).toMatchObject({ success: false, code: "BOOKING_NOT_FOUND" });
    });

    it("returns 400 VALIDATION_ERROR for a malformed booking UUID", async () => {
      const res = await submitReview("invalid-id", { rating: 5 }).expect(400);
      expect(res.body).toMatchObject({ success: false, code: "VALIDATION_ERROR" });
    });

    it.each([
      ["missing rating", {}],
      ["zero rating", { rating: 0 }],
      ["rating above five", { rating: 6 }],
      ["fractional rating", { rating: 4.5 }],
      ["string rating", { rating: "5" }],
      ["boolean rating", { rating: true }],
      ["non-string comment", { rating: 5, comment: 42 }],
    ])("returns 400 VALIDATION_ERROR for %s", async (_, body) => {
      const bookingId = await createReviewBooking();
      const res = await submitReview(bookingId, body).expect(400);
      expect(res.body).toMatchObject({ success: false, code: "VALIDATION_ERROR" });
    });

    it("rejects a COMPLETED booking before settlement (BR-04)", async () => {
      const bookingId = await createReviewBooking("COMPLETED");
      const res = await submitReview(bookingId, { rating: 5 }).expect(400);
      expect(res.body).toMatchObject({ success: false, code: "INVALID_BOOKING_STATE" });
    });

    it.each([
      ["trimmed", { rating: 5, comment: "  Excellent service!  " }, "Excellent service!"],
      ["omitted", { rating: 1 }, null],
      ["whitespace-only", { rating: 3, comment: "  \t " }, null],
    ])("saves a review with a %s comment and updates the booking and artisan", async (_, body, comment) => {
      const bookingId = await createReviewBooking();
      const res = await submitReview(bookingId, body).expect(201);
      const review = {
        booking_id: bookingId,
        reviewer_id: customerUser.id,
        reviewed_user_id: artisanProfile.user_id,
        rating: body.rating,
        comment,
      };
      const stats = { rating: body.rating, review_count: 1 };
      expect(res.body).toMatchObject({
        success: true,
        data: {
          review: { id: expect.any(String), ...review },
          bookingStatus: "REVIEWED",
          artisan: stats,
        },
      });

      const { rows } = await pool.query(
        `SELECT r.id, r.booking_id, r.reviewer_id, r.reviewed_user_id,
                r.rating, r.comment, b.status
         FROM reviews r JOIN bookings b ON b.id = r.booking_id
         WHERE b.id = $1`,
        [bookingId]
      );
      expect(rows).toEqual([{ id: res.body.data.review.id, ...review, status: "REVIEWED" }]);
      expect(await getArtisanStats()).toEqual(stats);
    });

    it("returns 409 CONFLICT and preserves the first review (FR-59)", async () => {
      const bookingId = await createReviewBooking();
      await submitReview(bookingId, { rating: 5 }).expect(201);
      const res = await submitReview(bookingId, { rating: 1 }).expect(409);
      expect(res.body).toMatchObject({ success: false, code: "CONFLICT" });
      const { rows } = await pool.query("SELECT rating FROM reviews WHERE booking_id = $1", [bookingId]);
      expect(rows).toEqual([{ rating: 5 }]);
      expect(await getArtisanStats()).toEqual({ rating: 5, review_count: 1 });
    });

    it("recalculates the average and count across two bookings for one artisan", async () => {
      const firstId = await createReviewBooking();
      const secondId = await createReviewBooking();
      await submitReview(firstId, { rating: 5 }).expect(201);
      const res = await submitReview(secondId, { rating: 4 }).expect(201);
      const stats = { rating: 4.5, review_count: 2 };
      expect(res.body.data.artisan).toEqual(stats);
      expect(await getArtisanStats()).toEqual(stats);
    });
  });
});
