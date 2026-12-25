import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Admin booking assignment queue (/api/v1/admin/bookings)", () => {
  let category;
  let otherCategory;
  let customer;
  let customerCookie;
  let adminCookie;
  let address;
  let artisanSequence = 0;

  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (email, name) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, name, password: "Password123!" });
    const cookie = extractCookies(res);
    const { rows } = await pool.query(
      'SELECT id, email, name FROM "user" WHERE email = $1',
      [email]
    );
    return { cookie, user: rows[0] };
  };

  const createAddress = async (subCity = "Bole") => {
    const { rows } = await pool.query(
      `INSERT INTO addresses (user_id, sub_city, neighborhood, description)
       VALUES ($1, $2, 'Woreda 03 / Rwanda', 'Test address')
       RETURNING id, sub_city`,
      [customer.id, subCity]
    );
    return rows[0];
  };

  const createBooking = async ({
    bookingCategory = category,
    bookingAddress = address,
    status = "REQUESTED",
    artisanId = null,
    scheduledDate = "2026-11-15",
    description = "Kitchen sink pipe is leaking severely.",
  } = {}) => {
    const { rows } = await pool.query(
      `INSERT INTO bookings (
         customer_id, artisan_id, category_id, address_id,
         description, scheduled_date, scheduled_time, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, '14:00', $7)
       RETURNING id`,
      [
        customer.id,
        artisanId,
        bookingCategory.id,
        bookingAddress.id,
        description,
        scheduledDate,
        status,
      ]
    );
    return rows[0].id;
  };

  const createArtisan = async ({ artisanCategory = category, isVerified = true } = {}) => {
    const email = `queue-artisan-${artisanSequence++}@example.com`;
    const { user } = await registerUser(email, "Test Artisan");
    await pool.query('UPDATE "user" SET role = \'artisan\' WHERE id = $1', [
      user.id,
    ]);
    const { rows } = await pool.query(
      `INSERT INTO artisans (
         user_id, category_id, service_area, is_verified
       )
       VALUES ($1, $2, 'Bole', $3)
       RETURNING id`,
      [user.id, artisanCategory.id, isVerified]
    );
    return rows[0].id;
  };

  const getBookingState = async (bookingId) => {
    const { rows } = await pool.query(
      "SELECT artisan_id, status FROM bookings WHERE id = $1",
      [bookingId]
    );
    return rows[0];
  };

  beforeEach(async () => {
    artisanSequence = 0;
    const categoryResult = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ('Queue Plumbing', 'queue-plumbing', 'Plumbing work'),
              ('Queue Electrical', 'queue-electrical', 'Electrical work')
       RETURNING id, name`
    );
    category = categoryResult.rows[0];
    otherCategory = categoryResult.rows[1];

    const customerSetup = await registerUser(
      "booking-customer@example.com",
      "Sara Tadesse"
    );
    customerCookie = customerSetup.cookie;
    customer = customerSetup.user;

    const adminSetup = await registerUser(
      "booking-admin@example.com",
      "Queue Administrator"
    );
    adminCookie = adminSetup.cookie;
    await pool.query('UPDATE "user" SET role = \'administrator\' WHERE id = $1', [
      adminSetup.user.id,
    ]);

    address = await createAddress();
  });

  describe("GET /api/v1/admin/bookings", () => {
    it("returns 401 when unauthenticated and 403 for a non-admin", async () => {
      const unauthenticated = await request(app).get("/api/v1/admin/bookings");
      expect(unauthenticated.statusCode).toBe(401);

      const forbidden = await request(app)
        .get("/api/v1/admin/bookings")
        .set("Cookie", customerCookie);
      expect(forbidden.statusCode).toBe(403);
    });

    it("lists requested bookings with customer and dispatch details by default", async () => {
      const requestedId = await createBooking();
      await createBooking({ status: "ASSIGNED" });

      const res = await request(app)
        .get("/api/v1/admin/bookings")
        .set("Cookie", adminCookie);

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        success: true,
        data: [
          {
            bookingId: requestedId,
            customerName: "Sara Tadesse",
            category: "Queue Plumbing",
            description: "Kitchen sink pipe is leaking severely.",
            subCity: "Bole",
            neighborhood: "Woreda 03 / Rwanda",
            scheduledDate: "2026-11-15",
            scheduledTime: "14:00",
            status: "REQUESTED",
          },
        ],
      });
    });

    it("filters by status, category, and sub-city", async () => {
      await createBooking({ status: "ASSIGNED" });
      const otherCityAddress = await createAddress("Yeka");
      const categoryBookingId = await createBooking({
        bookingCategory: otherCategory,
        bookingAddress: otherCityAddress,
      });

      const byStatus = await request(app)
        .get("/api/v1/admin/bookings?status=ASSIGNED")
        .set("Cookie", adminCookie);
      expect(byStatus.body.data).toHaveLength(1);
      expect(byStatus.body.data[0].status).toBe("ASSIGNED");

      const byCategory = await request(app)
        .get(`/api/v1/admin/bookings?categoryId=${otherCategory.id}`)
        .set("Cookie", adminCookie);
      expect(byCategory.body.data.map((booking) => booking.bookingId)).toEqual([
        categoryBookingId,
      ]);

      const bySubCity = await request(app)
        .get("/api/v1/admin/bookings?subCity=Yeka")
        .set("Cookie", adminCookie);
      expect(bySubCity.body.data.map((booking) => booking.bookingId)).toEqual([
        categoryBookingId,
      ]);
    });

    it("paginates results and returns an empty array when there are no matches", async () => {
      await createBooking({ scheduledDate: "2026-11-15" });
      const secondBookingId = await createBooking({
        scheduledDate: "2026-11-16",
      });
      await createBooking({ scheduledDate: "2026-11-17" });

      const page = await request(app)
        .get("/api/v1/admin/bookings?page=2&limit=1")
        .set("Cookie", adminCookie);
      expect(page.statusCode).toBe(200);
      expect(page.body.data.map((booking) => booking.bookingId)).toEqual([
        secondBookingId,
      ]);

      const empty = await request(app)
        .get(`/api/v1/admin/bookings?categoryId=${otherCategory.id}`)
        .set("Cookie", adminCookie);
      expect(empty.statusCode).toBe(200);
      expect(empty.body.data).toEqual([]);
    });

    it.each(["page=0", "page=1.5", "limit=-1", "limit=abc"])(
      "rejects invalid pagination values (%s)",
      async (pagination) => {
        const res = await request(app)
          .get(`/api/v1/admin/bookings?${pagination}`)
          .set("Cookie", adminCookie);

        expect(res.statusCode).toBe(400);
        expect(res.body.code).toBe("VALIDATION_ERROR");
      }
    );
  });

  describe("PATCH /api/v1/admin/bookings/:id/assign", () => {
    it("returns 401 when unauthenticated and 403 for a non-admin", async () => {
      const bookingId = await createBooking();
      const unauthenticated = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .send({ artisanId: "00000000-0000-0000-0000-000000000000" });
      expect(unauthenticated.statusCode).toBe(401);

      const forbidden = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", customerCookie)
        .send({ artisanId: "00000000-0000-0000-0000-000000000000" });
      expect(forbidden.statusCode).toBe(403);
    });

    it("assigns a verified matching artisan and updates the booking atomically", async () => {
      const bookingId = await createBooking();
      const artisanId = await createArtisan();

      const res = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: "Artisan assigned successfully",
      });
      expect(await getBookingState(bookingId)).toEqual({
        artisan_id: artisanId,
        status: "ASSIGNED",
      });
    });

    it("rejects unverified or mismatched artisans without modifying the booking", async () => {
      const bookingId = await createBooking();
      const unverifiedId = await createArtisan({ isVerified: false });
      const mismatchId = await createArtisan({ artisanCategory: otherCategory });

      const unverified = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId: unverifiedId });
      expect(unverified.statusCode).toBe(400);
      expect(unverified.body.code).toBe("ARTISAN_NOT_VERIFIED");
      expect(await getBookingState(bookingId)).toEqual({
        artisan_id: null,
        status: "REQUESTED",
      });

      const mismatch = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId: mismatchId });
      expect(mismatch.statusCode).toBe(400);
      expect(mismatch.body.code).toBe("CATEGORY_MISMATCH");
      expect(await getBookingState(bookingId)).toEqual({
        artisan_id: null,
        status: "REQUESTED",
      });
    });

    it("returns 404 for a nonexistent artisan or booking", async () => {
      const bookingId = await createBooking();
      const missingId = "00000000-0000-0000-0000-000000000000";

      const missingArtisan = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId: missingId });
      expect(missingArtisan.statusCode).toBe(404);
      expect(missingArtisan.body.code).toBe("ARTISAN_NOT_FOUND");

      const artisanId = await createArtisan();
      const missingBooking = await request(app)
        .patch(`/api/v1/admin/bookings/${missingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId });
      expect(missingBooking.statusCode).toBe(404);
      expect(missingBooking.body.code).toBe("BOOKING_NOT_FOUND");
    });

    it("rejects an already assigned booking without replacing its artisan", async () => {
      const previousArtisanId = await createArtisan();
      const bookingId = await createBooking({
        status: "ASSIGNED",
        artisanId: previousArtisanId,
      });
      const replacementArtisanId = await createArtisan();

      const res = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId: replacementArtisanId });

      expect(res.statusCode).toBe(409);
      expect(res.body.code).toBe("INVALID_BOOKING_STATE");
      expect(await getBookingState(bookingId)).toEqual({
        artisan_id: previousArtisanId,
        status: "ASSIGNED",
      });
    });

    it("rejects invalid booking UUIDs and missing or invalid artisan IDs", async () => {
      const bookingId = await createBooking();
      const invalidBooking = await request(app)
        .patch("/api/v1/admin/bookings/not-a-uuid/assign")
        .set("Cookie", adminCookie)
        .send({ artisanId: "00000000-0000-0000-0000-000000000000" });
      expect(invalidBooking.statusCode).toBe(400);
      expect(invalidBooking.body.code).toBe("INVALID_ID");

      const missingArtisanId = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({});
      expect(missingArtisanId.statusCode).toBe(400);
      expect(missingArtisanId.body.code).toBe("VALIDATION_ERROR");

      const invalidArtisanId = await request(app)
        .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
        .set("Cookie", adminCookie)
        .send({ artisanId: "not-a-uuid" });
      expect(invalidArtisanId.statusCode).toBe(400);
      expect(invalidArtisanId.body.code).toBe("VALIDATION_ERROR");
    });

    it("allows only one of two concurrent assignment attempts", async () => {
      const bookingId = await createBooking();
      const firstArtisanId = await createArtisan();
      const secondArtisanId = await createArtisan();

      const results = await Promise.all(
        [firstArtisanId, secondArtisanId].map((artisanId) =>
          request(app)
            .patch(`/api/v1/admin/bookings/${bookingId}/assign`)
            .set("Cookie", adminCookie)
            .send({ artisanId })
        )
      );

      expect(results.map((res) => res.statusCode).sort()).toEqual([200, 409]);
      const state = await getBookingState(bookingId);
      expect(state.status).toBe("ASSIGNED");
      expect([firstArtisanId, secondArtisanId]).toContain(state.artisan_id);
    });
  });
});
