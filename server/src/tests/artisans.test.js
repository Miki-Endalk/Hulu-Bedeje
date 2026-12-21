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

  describe("GET /api/artisans", () => {
    const seedArtisans = async () => {
      const { rows: [secondCategory] } = await pool.query(
        `INSERT INTO categories (name, slug, is_active)
         VALUES ('Plumbing', 'plumbing', TRUE) RETURNING id`
      );

      const insertArtisan = async (name, categoryId, area, availability, kycStatus) => {
        await pool.query(
          `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
           VALUES ($1, $1, $2, TRUE, NOW(), NOW(), 'artisan')`,
          [name, `${name}@example.com`]
        );
        const { rows: [artisan] } = await pool.query(
          `INSERT INTO artisans (user_id, category_id, service_area, availability_status, is_verified)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [name, categoryId, area, availability, kycStatus === "approved"]
        );
        await pool.query(
          `INSERT INTO kyc_applications
             (artisan_id, national_id_number, residential_document_url, id_card_front_url, status)
           VALUES ($1, $2, 'https://example.com/residence', 'https://example.com/front', $3)`,
          [artisan.id, `ID-${name}`, kycStatus]
        );
        return artisan.id;
      };

      const boleId = await insertArtisan("Abel", category.id, "Bole", "available", "approved");
      const yekaId = await insertArtisan("Sara", secondCategory.id, "Yeka", "busy", "approved");
      await insertArtisan("Dawit", category.id, "Bole", "available", "pending");
      await insertArtisan("Hana", category.id, "Bole", "available", "rejected");
      return { boleId, yekaId };
    };

    const listArtisans = async (query = {}) => {
      const res = await request(app).get("/api/artisans").query(query).expect(200);
      expect(res.body.success).toBe(true);
      return res.body.data;
    };

    it("lists only verified artisans without authentication, excluding pending and rejected profiles", async () => {
      const { boleId, yekaId } = await seedArtisans();
      const artisans = await listArtisans();

      expect(artisans.map(({ id }) => id).sort()).toEqual([boleId, yekaId].sort());
      expect(artisans.every((artisan) => artisan.is_verified === true)).toBe(true);
    });

    it("filters verified artisans by category_id", async () => {
      const { boleId } = await seedArtisans();
      const artisans = await listArtisans({ category_id: category.id });
      expect(artisans).toMatchObject([{ id: boleId, category_id: category.id }]);
    });

    it("matches sub_city against service_area case-insensitively", async () => {
      const { boleId } = await seedArtisans();
      const artisans = await listArtisans({ sub_city: "bole" });
      expect(artisans).toMatchObject([{ id: boleId, service_area: "Bole" }]);
    });

    it("filters verified artisans by availability_status", async () => {
      const { yekaId } = await seedArtisans();
      const artisans = await listArtisans({ availability_status: "busy" });
      expect(artisans).toMatchObject([{ id: yekaId, availability_status: "busy" }]);
    });

    it("requires all three filters to match", async () => {
      const { boleId } = await seedArtisans();
      const filters = {
        category_id: category.id,
        sub_city: "Bole",
        availability_status: "available",
      };
      expect(await listArtisans(filters)).toMatchObject([{ id: boleId }]);
      expect(await listArtisans({ ...filters, availability_status: "busy" })).toEqual([]);
    });

    it.each([
      "category_id=invalid",
      "availability_status=on-break",
      "sub_city=Bole&sub_city=Yeka",
    ])("returns a validation error for %s", async (query) => {
      const res = await request(app).get(`/api/artisans?${query}`).expect(400);
      expect(res.body.code).toBe("VALIDATION_ERROR");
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
