
import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("GET /api/v1/artisans/:id", () => {
  let existingArtisanId;
  const nonexistentArtisanId = "00000000-0000-4000-8000-000000000000";

  beforeEach(async () => {
    const categoryResult = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id`,
      ["Public Artisan Test Category", "public-artisan-test", "Test category"]
    );
    const email = "public-artisan@example.com";
    const signup = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password: "Password123!", name: "Public Artisan" });

    expect(signup.status).toBe(200);

    const userResult = await pool.query(
      'SELECT id FROM "user" WHERE email = $1',
      [email]
    );
    const artisanResult = await pool.query(
      `INSERT INTO artisans (user_id, category_id, service_area, bio)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        userResult.rows[0].id,
        categoryResult.rows[0].id,
        "Bole",
        "Licensed electrician",
      ]
    );
    existingArtisanId = artisanResult.rows[0].id;

    await pool.query(
      `INSERT INTO kyc_applications
         (artisan_id, national_id_number, residential_document_url, id_card_front_url)
       VALUES ($1, $2, $3, $4)`,
      [
        existingArtisanId,
        "TEST-NATIONAL-ID",
        "https://example.com/residence",
        "https://example.com/front",
      ]
    );
  });

  it("returns a public artisan profile without authentication", async () => {
    const response = await request(app)
      .get(`/api/v1/artisans/${existingArtisanId}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: existingArtisanId,
        name: expect.any(String),
        category: expect.any(String),
      })
    );
  });

  it("does not expose sensitive KYC information", async () => {
    const response = await request(app)
      .get(`/api/v1/artisans/${existingArtisanId}`);

    expect(response.status).toBe(200);

    const data = response.body.data;

    const forbiddenFields = [
      "national_id_number",
      "nationalIdNumber",
      "id_card_front_url",
      "id_card_back_url",
      "residential_document_url",
      "certificate_url",
      "kyc_application_id",
      "kyc_status",
      "rejection_reason",
    ];

    forbiddenFields.forEach((field) => {
      expect(data).not.toHaveProperty(field);
    });
  });

  it("returns 404 when artisan does not exist", async () => {
    const response = await request(app)
      .get(`/api/v1/artisans/${nonexistentArtisanId}`);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it("returns 400 for an invalid artisan UUID", async () => {
    const response = await request(app)
      .get("/api/v1/artisans/invalid-id");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});
