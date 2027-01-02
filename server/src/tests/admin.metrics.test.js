import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Admin operational metrics (/api/v1/admin/metrics)", () => {
  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (email, name = "Test User") => {
    const response = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ name, email, password: "Password123!" });
    const { rows } = await pool.query(
      'SELECT id, email FROM "user" WHERE email = $1',
      [email]
    );
    return { cookie: extractCookies(response), user: rows[0] };
  };

  const registerAdministrator = async (
    email = "metrics-admin@example.com",
    name = "Metrics Admin"
  ) => {
    const result = await registerUser(email, name);
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "administrator",
      result.user.id,
    ]);
    return result;
  };

  const createCategory = async () => {
    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ('Plumbing', 'plumbing', 'Pipes and leaks')
       RETURNING id`
    );
    return rows[0];
  };

  const createAddress = async (userId) => {
    const { rows } = await pool.query(
      `INSERT INTO addresses (user_id, sub_city, neighborhood, description)
       VALUES ($1, 'Bole', 'Woreda 03 / Rwanda', 'Metrics test address')
       RETURNING id`,
      [userId]
    );
    return rows[0];
  };

  const createArtisan = async ({ email, categoryId, isVerified }) => {
    const { user } = await registerUser(email, "Artisan");
    if (isVerified) {
      await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
        "artisan",
        user.id,
      ]);
    }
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
    artisanId = null,
    categoryId,
    addressId,
    status,
  }) => {
    const { rows } = await pool.query(
      `INSERT INTO bookings
         (customer_id, artisan_id, category_id, address_id, description,
          scheduled_date, scheduled_time, status)
       VALUES ($1, $2, $3, $4, 'Metrics test job', '2026-11-15', '14:00', $5)
       RETURNING id`,
      [customerId, artisanId, categoryId, addressId, status]
    );
    return rows[0];
  };

  it("should return 401 when unauthenticated", async () => {
    const res = await request(app).get("/api/v1/admin/metrics");
    expect(res.status).toBe(401);
  });

  it("should return 403 for non-administrator users", async () => {
    const customer = await registerUser("metrics-cust@example.com", "Customer");

    const res = await request(app)
      .get("/api/v1/admin/metrics")
      .set("Cookie", customer.cookie);

    expect(res.status).toBe(403);
  });

  it("should return zeroed metrics when there are no bookings, artisans, or settlements", async () => {
    const admin = await registerAdministrator();

    const res = await request(app)
      .get("/api/v1/admin/metrics")
      .set("Cookie", admin.cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        users: {
          totalCustomers: 0,
          totalArtisans: 0,
          verifiedArtisans: 0,
          pendingKYC: 0,
        },
        bookings: {
          totalBookings: 0,
          requested: 0,
          inProgress: 0,
          completed: 0,
          disputed: 0,
        },
        settlements: {
          totalSettledCount: 0,
          totalVolumeETB: 0,
        },
      },
    });
  });

  it("should return accurate aggregated platform metrics", async () => {
    const admin = await registerAdministrator();
    const category = await createCategory();
    const customer = await registerUser("m-customer-1@example.com", "Customer 1");
    const address = await createAddress(customer.user.id);

    const verifiedArtisan = await createArtisan({
      email: "m-artisan-verified@example.com",
      categoryId: category.id,
      isVerified: true,
    });
    const pendingArtisan = await createArtisan({
      email: "m-artisan-pending@example.com",
      categoryId: category.id,
      isVerified: false,
    });

    await pool.query(
      `INSERT INTO kyc_applications
         (artisan_id, national_id_number, residential_document_url, id_card_front_url, status)
       VALUES
         ($1, 'ETH-100', 'https://example.com/res1.pdf', 'https://example.com/id1.jpg', 'pending'),
         ($2, 'ETH-200', 'https://example.com/res2.pdf', 'https://example.com/id2.jpg', 'approved')`,
      [pendingArtisan.id, verifiedArtisan.id]
    );

    await createBooking({
      customerId: customer.user.id,
      categoryId: category.id,
      addressId: address.id,
      status: "REQUESTED",
    });
    await createBooking({
      customerId: customer.user.id,
      artisanId: verifiedArtisan.id,
      categoryId: category.id,
      addressId: address.id,
      status: "IN_PROGRESS",
    });
    const completedBooking = await createBooking({
      customerId: customer.user.id,
      artisanId: verifiedArtisan.id,
      categoryId: category.id,
      addressId: address.id,
      status: "COMPLETED",
    });
    const settledBooking = await createBooking({
      customerId: customer.user.id,
      artisanId: verifiedArtisan.id,
      categoryId: category.id,
      addressId: address.id,
      status: "SETTLED",
    });
    await createBooking({
      customerId: customer.user.id,
      artisanId: verifiedArtisan.id,
      categoryId: category.id,
      addressId: address.id,
      status: "DISPUTED",
    });

    await pool.query(
      `INSERT INTO settlements (booking_id, labor_amount, platform_fee, amount, payment_method, status)
       VALUES
         ($1, 500.00, 50.00, 550.00, NULL, 'pending'),
         ($2, 1000.00, 100.00, 1100.50, 'cash', 'confirmed')`,
      [completedBooking.id, settledBooking.id]
    );

    const res = await request(app)
      .get("/api/v1/admin/metrics")
      .set("Cookie", admin.cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        users: {
          // m-customer-1 + pending artisan user (role remains 'customer' until KYC approval)
          totalCustomers: 2,
          totalArtisans: 2,
          verifiedArtisans: 1,
          pendingKYC: 1,
        },
        bookings: {
          totalBookings: 5,
          requested: 1,
          inProgress: 1,
          completed: 2,
          disputed: 1,
        },
        settlements: {
          totalSettledCount: 1,
          totalVolumeETB: 1100.5,
        },
      },
    });
  });
});
