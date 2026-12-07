import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Artisan Profile API (/api/artisans)", () => {
  let category;

  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (
    email,
    password = "Password123!",
    name = "Test User"
  ) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password, name });

    return extractCookies(res);
  };

  const setUserRole = async (email, role) => {
    await pool.query('UPDATE "user" SET role = $1 WHERE email = $2', [role, email]);
  };

  const createProfile = (cookie, overrides = {}) =>
    request(app)
      .post("/api/artisans")
      .set("Cookie", cookie)
      .send({
        category_id: category.id,
        service_area: "Bole",
        experience_years: 3,
        bio: "Electrical repairs",
        ...overrides,
      });

  beforeEach(async () => {
    const result = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id, name, slug`,
      ["Artisan Test Category", "artisan-test-category", "Category for artisan tests"]
    );
    category = result.rows[0];
  });

  describe("POST /api/artisans", () => {
    it("should return 401 when unauthenticated", async () => {
      const res = await request(app)
        .post("/api/artisans")
        .send({ category_id: category.id, service_area: "Bole" });

      expect(res.statusCode).toBe(401);
    });

    it("should return 400 for missing or invalid fields", async () => {
      const cookie = await registerUser("artisan-validation@example.com");

      const invalidCategory = await createProfile(cookie, { category_id: "invalid" });
      expect(invalidCategory.statusCode).toBe(400);
      expect(invalidCategory.body.code).toBe("VALIDATION_ERROR");

      const invalidServiceArea = await createProfile(cookie, { service_area: "   " });
      expect(invalidServiceArea.statusCode).toBe(400);
      expect(invalidServiceArea.body.code).toBe("VALIDATION_ERROR");
    });

    it("should return 404 when the category does not exist", async () => {
      const cookie = await registerUser("artisan-category@example.com");
      const res = await createProfile(cookie, {
        category_id: "00000000-0000-0000-0000-000000000000",
      });

      expect(res.statusCode).toBe(404);
      expect(res.body.code).toBe("CATEGORY_NOT_FOUND");
    });

    it("should create a profile and upgrade the user role", async () => {
      const email = "artisan-create@example.com";
      const cookie = await registerUser(email);
      const res = await createProfile(cookie);

      expect(res.statusCode).toBe(201);
      expect(res.body).toMatchObject({
        success: true,
        data: {
          category_id: category.id,
          service_area: "Bole",
          experience_years: 3,
          bio: "Electrical repairs",
          is_verified: false,
        },
      });

      const { rows } = await pool.query('SELECT role FROM "user" WHERE email = $1', [email]);
      expect(rows[0].role).toBe("artisan");
    });

    it("should return 409 when the same user submits a second profile", async () => {
      const cookie = await registerUser("artisan-duplicate@example.com");
      const firstRes = await createProfile(cookie);
      expect(firstRes.statusCode).toBe(201);

      const secondRes = await createProfile(cookie);
      expect(secondRes.statusCode).toBe(409);
      expect(secondRes.body.code).toBe("ARTISAN_PROFILE_EXISTS");
    });
  });

  describe("GET /api/artisans/me", () => {
    it("should return 401 when unauthenticated", async () => {
      const res = await request(app).get("/api/artisans/me");

      expect(res.statusCode).toBe(401);
    });

    it("should return 403 for a customer without an artisan role", async () => {
      const cookie = await registerUser("artisan-me-customer@example.com");
      const res = await request(app)
        .get("/api/artisans/me")
        .set("Cookie", cookie);

      expect(res.statusCode).toBe(403);
    });

    it("should return the artisan profile, category, and latest KYC data", async () => {
      const email = "artisan-me-profile@example.com";
      const cookie = await registerUser(email);
      const createRes = await createProfile(cookie);
      expect(createRes.statusCode).toBe(201);

      const userResult = await pool.query('SELECT id FROM "user" WHERE email = $1', [email]);
      const artisanResult = await pool.query(
        "SELECT id FROM artisans WHERE user_id = $1",
        [userResult.rows[0].id]
      );
      await pool.query(
        `INSERT INTO kyc_applications
           (artisan_id, national_id_number, residential_document_url, id_card_front_url, status)
         VALUES ($1, $2, $3, $4, 'pending')`,
        [artisanResult.rows[0].id, "TEST-NATIONAL-ID", "https://example.com/residence", "https://example.com/front"]
      );

      const res = await request(app)
        .get("/api/artisans/me")
        .set("Cookie", cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        data: {
          user_id: userResult.rows[0].id,
          category_name: category.name,
          category_slug: category.slug,
          kyc_status: "pending",
          kyc_application_id: expect.any(String),
        },
      });
    });
  });

  describe("PATCH /api/artisans/me", () => {
    let cookie;

    beforeEach(async () => {
      cookie = await registerUser("artisan-patch@example.com");
      const res = await createProfile(cookie);
      expect(res.statusCode).toBe(201);
    });

    it("should return 401 when unauthenticated", async () => {
      const res = await request(app)
        .patch("/api/artisans/me")
        .send({ availability_status: "busy" });

      expect(res.statusCode).toBe(401);
    });

    it("should reject an invalid availability status and protected fields", async () => {
      const invalidStatus = await request(app)
        .patch("/api/artisans/me")
        .set("Cookie", cookie)
        .send({ availability_status: "on-break" });
      expect(invalidStatus.statusCode).toBe(400);
      expect(invalidStatus.body.code).toBe("VALIDATION_ERROR");

      const protectedField = await request(app)
        .patch("/api/artisans/me")
        .set("Cookie", cookie)
        .send({ is_verified: true, rating: 5 });
      expect(protectedField.statusCode).toBe(400);
      expect(protectedField.body.code).toBe("VALIDATION_ERROR");
    });

    it("should update valid editable profile fields", async () => {
      const res = await request(app)
        .patch("/api/artisans/me")
        .set("Cookie", cookie)
        .send({
          experience_years: 5,
          service_area: "Yeka",
          bio: "Updated artisan bio",
          availability_status: "busy",
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        data: {
          experience_years: 5,
          service_area: "Yeka",
          bio: "Updated artisan bio",
          availability_status: "busy",
        },
      });
    });
  });
});
