
import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Admin booking assignment queue (/api/v1/admin/bookings)", () => {
  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (email, name) => {
    const response = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ name, email, password: "Password123!" });
    const { rows } = await pool.query(
      'SELECT id, email FROM "user" WHERE email = $1',
      [email]
    );
    return { cookie: extractCookies(response), user: rows[0] };
  };

  const registerAdmin = async (
    email = "queue-admin@example.com",
    name = "Queue Admin"
  ) => {
    const result = await registerUser(email, name);
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "administrator",
      result.user.id,
    ]);
    return result;
  };

  const createCategory = async (name, slug) => {
    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ($1, $2, $3)
       RETURNING id, name`,
      [name, slug, `${name} test category`]
    );
    return rows[0];
  };

  const createAddress = async (userId, subCity = "Bole") => {
    const { rows } = await pool.query(
      `INSERT INTO addresses (user_id, sub_city, neighborhood, description)
       VALUES ($1, $2, 'Woreda 03 / Rwanda', 'Dispatch test address')
       RETURNING id`,
      [userId, subCity]
    );
    return rows[0];
  };

  const createArtisan = async ({
    email = "queue-artisan@example.com",
    categoryId,
    isVerified = true,
    name = "Queue Artisan",
  }) => {
    const { user } = await registerUser(email, name);
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "artisan",
      user.id,
    ]);
    const { rows } = await pool.query(
      `INSERT INTO artisans
         (user_id, category_id, experience_years, service_area, is_verified)
       VALUES ($1, $2, 5, 'Bole', $3)
       RETURNING id`,
      [user.id, categoryId, isVerified]
    );
    return rows[0];
  };

  const createBooking = async ({
    customerId,
    categoryId,
    addressId,
    status = "REQUESTED",
    artisanId = null,
    scheduledDate = "2026-11-15",
    scheduledTime = "14:00",
    description = "Kitchen sink pipe is leaking severely.",
  }) => {
    const { rows } = await pool.query(
      `INSERT INTO bookings
         (customer_id, category_id, address_id, artisan_id, description,
          scheduled_date, scheduled_time, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        customerId,
        categoryId,
        addressId,
        artisanId,
        description,
        scheduledDate,
        scheduledTime,
        status,
      ]
    );
    return rows[0];
  };

  const createDispatchContext = async () => {
    const admin = await registerAdmin();
    const plumbing = await createCategory("Plumbing", "queue-plumbing");
    const electrical = await createCategory("Electrical", "queue-electrical");
    const address = await createAddress(admin.user.id);
    const artisan = await createArtisan({ categoryId: plumbing.id });
    const booking = await createBooking({
      customerId: admin.user.id,
      categoryId: plumbing.id,
      addressId: address.id,
    });
    return { admin, plumbing, electrical, address, artisan, booking };
  };

  describe("GET /api/v1/admin/bookings", () => {
    it("returns 401 when unauthenticated", async () => {
      const response = await request(app).get("/api/v1/admin/bookings");
      expect(response.statusCode).toBe(401);
    });

    it("returns 403 for a non-admin", async () => {
      const { cookie } = await registerUser(
        "queue-customer@example.com",
        "Queue Customer"
      );
      const response = await request(app)
        .get("/api/v1/admin/bookings")
        .set("Cookie", cookie);
      expect(response.statusCode).toBe(403);
    });

    it("returns requested bookings with the expected fields by default", async () => {
      const { admin, plumbing, address } = await createDispatchContext();
      await createBooking({
        customerId: admin.user.id,
        categoryId: plumbing.id,
        addressId: address.id,
        status: "ASSIGNED",
      });

      const response = await request(app)
        .get("/api/v1/admin/bookings")
        .set("Cookie", admin.cookie);

      expect(response.statusCode).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: [
          {
            customerName: "Queue Admin",
            category: "Plumbing",
            description: "Kitchen sink pipe is leaking severely.",
            subCity: "Bole",
            neighborhood: "Woreda 03 / Rwanda",
            scheduledDate: "2026-11-15",
            scheduledTime: "14:00",
            status: "REQUESTED",
          },
        ],
      });
      expect(response.body.data[0].bookingId).toBeTruthy();
    });

    it("filters by status", async () => {
      const { admin, plumbing, address } = await createDispatchContext();
      await createBooking({
        customerId: admin.user.id,
        categoryId: plumbing.id,
        addressId: address.id,
        status: "ASSIGNED",
      });

      const response = await request(app)
        .get("/api/v1/admin/bookings?status=ASSIGNED")
        .set("Cookie", admin.cookie);

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].status).toBe("ASSIGNED");
    });

    it("filters by categoryId", async () => {
      const { admin, electrical, address } = await createDispatchContext();
      await createBooking({
        customerId: admin.user.id,
        categoryId: electrical.id,
        addressId: address.id,
      });

      const response = await request(app)
        .get(`/api/v1/admin/bookings?categoryId=${electrical.id}`)
        .set("Cookie", admin.cookie);

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].category).toBe("Electrical");
    });

    it("filters by subCity", async () => {
      const { admin, plumbing } = await createDispatchContext();
      const yekaAddress = await createAddress(admin.user.id, "Yeka");
      await createBooking({
        customerId: admin.user.id,
        categoryId: plumbing.id,
        addressId: yekaAddress.id,
      });

      const response = await request(app)
        .get("/api/v1/admin/bookings?subCity=Yeka")
        .set("Cookie", admin.cookie);

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].subCity).toBe("Yeka");
    });

    it("paginates results", async () => {
      const { admin, plumbing, address } = await createDispatchContext();
      const secondBooking = await createBooking({
        customerId: admin.user.id,
        categoryId: plumbing.id,
        addressId: address.id,
        scheduledDate: "2026-11-16",
      });
      await createBooking({
        customerId: admin.user.id,
        categoryId: plumbing.id,
        addressId: address.id,
        scheduledDate: "2026-11-17",
      });

      const response = await request(app)
        .get("/api/v1/admin/bookings?page=2&limit=1")
        .set("Cookie", admin.cookie);

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].bookingId).toBe(secondBooking.id);
    });

    it("returns an empty array when there are no matching bookings", async () => {
      const admin = await registerAdmin();
      const response = await request(app)
        .get("/api/v1/admin/bookings")
        .set("Cookie", admin.cookie);
      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual({ success: true, data: [] });
    });

    it("rejects invalid pagination parameters", async () => {
      const admin = await registerAdmin();
      const response = await request(app)
        .get("/api/v1/admin/bookings?page=0&limit=101")
        .set("Cookie", admin.cookie);
      expect(response.statusCode).toBe(400);
      expect(response.body.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("PATCH /api/v1/admin/bookings/:id/assign", () => {
    it("returns 401 when unauthenticated", async () => {
      const response = await request(app)
        .patch("/api/v1/admin/bookings/00000000-0000-0000-0000-000000000000/assign")
        .send({ artisanId: "00000000-0000-0000-0000-000000000001" });
      expect(response.statusCode).toBe(401);
    });

    it("returns 403 for a non-admin", async () => {
      const { cookie } = await registerUser(
        "queue-customer@example.com",
        "Queue Customer"
      );
      const response = await request(app)
        .patch("/api/v1/admin/bookings/00000000-0000-0000-0000-000000000000/assign")
        .set("Cookie", cookie)
        .send({ artisanId: "00000000-0000-0000-0000-000000000001" });
      expect(response.statusCode).toBe(403);
    });

    it("assigns a verified artisan and updates both booking fields", async () => {
      const { admin, artisan, booking } = await createDispatchContext();
      const response = await request(app)
        .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
        .set("Cookie", admin.cookie)
        .send({ artisanId: artisan.id });

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: "Artisan assigned successfully",
      });
      const { rows } = await pool.query(
        "SELECT artisan_id, status FROM bookings WHERE id = $1",
        [booking.id]
      );
      expect(rows[0]).toEqual({ artisan_id: artisan.id, status: "ASSIGNED" });
    });

    it("rejects an unverified artisan without modifying the booking", async () => {
      const { admin, plumbing, booking } = await createDispatchContext();
      const unverifiedArtisan = await createArtisan({
        email: "unverified-queue-artisan@example.com",
        categoryId: plumbing.id,
        isVerified: false,
      });
      const response = await request(app)
        .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
        .set("Cookie", admin.cookie)
        .send({ artisanId: unverifiedArtisan.id });

      expect(response.statusCode).toBe(400);
      expect(response.body.code).toBe("ARTISAN_NOT_VERIFIED");
      const { rows } = await pool.query(
        "SELECT artisan_id, status FROM bookings WHERE id = $1",
        [booking.id]
      );
      expect(rows[0]).toEqual({ artisan_id: null, status: "REQUESTED" });
    });

    it("rejects an artisan whose category does not match", async () => {
      const { admin, electrical, booking } = await createDispatchContext();
      const mismatchedArtisan = await createArtisan({
        email: "mismatched-queue-artisan@example.com",
        categoryId: electrical.id,
      });
      const response = await request(app)
        .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
        .set("Cookie", admin.cookie)
        .send({ artisanId: mismatchedArtisan.id });

      expect(response.statusCode).toBe(400);
      expect(response.body.code).toBe("CATEGORY_MISMATCH");
    });

    it("returns 404 for a nonexistent artisan", async () => {
      const { admin, booking } = await createDispatchContext();
      const response = await request(app)
        .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
        .set("Cookie", admin.cookie)
        .send({ artisanId: "00000000-0000-0000-0000-000000000000" });
      expect(response.statusCode).toBe(404);
      expect(response.body.code).toBe("ARTISAN_NOT_FOUND");
    });

    it("returns 404 for a nonexistent booking", async () => {
      const { admin, artisan } = await createDispatchContext();
      const response = await request(app)
        .patch("/api/v1/admin/bookings/00000000-0000-0000-0000-000000000000/assign")
        .set("Cookie", admin.cookie)
        .send({ artisanId: artisan.id });
      expect(response.statusCode).toBe(404);
      expect(response.body.code).toBe("BOOKING_NOT_FOUND");
    });

    it("does not allow an already assigned booking to be reassigned", async () => {
      const { admin, plumbing, booking } = await createDispatchContext();
      const originalArtisan = await createArtisan({
        email: "original-queue-artisan@example.com",
        categoryId: plumbing.id,
      });
      await pool.query(
        "UPDATE bookings SET artisan_id = $2, status = 'ASSIGNED' WHERE id = $1",
        [booking.id, originalArtisan.id]
      );
      const otherArtisan = await createArtisan({
        email: "other-queue-artisan@example.com",
        categoryId: plumbing.id,
      });

      const response = await request(app)
        .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
        .set("Cookie", admin.cookie)
        .send({ artisanId: otherArtisan.id });

      expect(response.statusCode).toBe(409);
      expect(response.body.code).toBe("BOOKING_NOT_ASSIGNABLE");
      const { rows } = await pool.query(
        "SELECT artisan_id, status FROM bookings WHERE id = $1",
        [booking.id]
      );
      expect(rows[0]).toEqual({
        artisan_id: originalArtisan.id,
        status: "ASSIGNED",
      });
    });

    it("rejects an invalid booking UUID", async () => {
      const admin = await registerAdmin();
      const response = await request(app)
        .patch("/api/v1/admin/bookings/not-a-uuid/assign")
        .set("Cookie", admin.cookie)
        .send({ artisanId: "00000000-0000-0000-0000-000000000001" });
      expect(response.statusCode).toBe(400);
      expect(response.body.code).toBe("INVALID_ID");
    });

    it.each([
      ["missing artisanId", {}],
      ["invalid artisanId", { artisanId: "not-a-uuid" }],
    ])("rejects a %s", async (_description, body) => {
      const { admin, booking } = await createDispatchContext();
      const response = await request(app)
        .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
        .set("Cookie", admin.cookie)
        .send(body);
      expect(response.statusCode).toBe(400);
      expect(response.body.code).toBe("VALIDATION_ERROR");
    });

    it("allows only one of two concurrent administrators to assign a booking", async () => {
      const { admin, artisan, plumbing, booking } = await createDispatchContext();
      const secondAdmin = await registerAdmin(
        "second-queue-admin@example.com",
        "Second Queue Admin"
      );
      const secondArtisan = await createArtisan({
        email: "second-queue-artisan@example.com",
        categoryId: plumbing.id,
      });

      const results = await Promise.all([
        request(app)
          .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
          .set("Cookie", admin.cookie)
          .send({ artisanId: artisan.id }),
        request(app)
          .patch(`/api/v1/admin/bookings/${booking.id}/assign`)
          .set("Cookie", secondAdmin.cookie)
          .send({ artisanId: secondArtisan.id }),
      ]);

      expect(results.map(({ statusCode }) => statusCode).sort()).toEqual([
        200,
        409,
      ]);
      const { rows } = await pool.query(
        "SELECT artisan_id, status FROM bookings WHERE id = $1",
        [booking.id]
      );
      expect(rows[0].status).toBe("ASSIGNED");
      expect([artisan.id, secondArtisan.id]).toContain(rows[0].artisan_id);
    });
  });
});
