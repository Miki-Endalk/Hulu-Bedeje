
import { jest } from "@jest/globals";
import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";
import supabase from "../config/supabase.js";

// Mock Supabase Storage
jest.spyOn(supabase.storage, "from").mockReturnValue({
  upload: jest.fn().mockImplementation(async (path) => ({
    data: { path },
    error: null,
  })),
  remove: jest.fn().mockResolvedValue({
    data: [],
    error: null,
  }),
});

describe("KYC API (/api/v1/kyc)", () => {
  let category;
  let cookie;

  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies)
      ? rawCookies.join("; ")
      : rawCookies;
  };

  const registerUser = async (email) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({
        name: "KYC Test User",
        email,
        password: "Password123!",
      });

    return extractCookies(res);
  };
  const registerAdmin = async (email) => {
    const adminCookie = await registerUser(email);

    await pool.query(
        `UPDATE "user" SET role = 'admin' WHERE email = $1`,
        [email]
    );

    return adminCookie;
    };

  beforeEach(async () => {
    const result = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id`,
      [
        "KYC Test Category",
        "kyc-test-category",
        "KYC tests",
      ]
    );

    category = result.rows[0];

    cookie = await registerUser("kyc-test@example.com");

    await pool.query(
      `UPDATE "user" SET role = 'artisan' WHERE email = $1`,
      ["kyc-test@example.com"]
    );

    const profile = await request(app)
      .post("/api/artisans")
      .set("Cookie", cookie)
      .send({
        category_id: category.id,
        service_area: "Bole",
        experience_years: 3,
        bio: "KYC test artisan",
      });

    expect(profile.statusCode).toBe(201);
  });

  describe("GET /api/v1/kyc/me", () => {
    it("should return 401 when unauthenticated", async () => {
      const res = await request(app).get("/api/v1/kyc/me");

      expect(res.statusCode).toBe(401);
    });

    it("should return 404 when no KYC application exists", async () => {
      const res = await request(app)
        .get("/api/v1/kyc/me")
        .set("Cookie", cookie);

      expect(res.statusCode).toBe(404);
      expect(res.body.code).toBe("KYC_NOT_FOUND");
    });
  });

  describe("POST /api/v1/kyc", () => {
  const attachDocuments = (req) =>
    req
      .field("nationalIdNumber", "TEST-NATIONAL-ID")
      .attach("residentialDocument", Buffer.from("residence"), {
        filename: "residence.pdf",
        contentType: "application/pdf",
      })
      .attach("idCardFront", Buffer.from("front"), {
        filename: "front.png",
        contentType: "image/png",
      })
      .attach("idCardBack", Buffer.from("back"), {
        filename: "back.png",
        contentType: "image/png",
      })
      .attach("certificate", Buffer.from("certificate"), {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });

  it("should return 401 when unauthenticated", async () => {
    const res = await attachDocuments(
      request(app).post("/api/v1/kyc")
    );

    expect(res.statusCode).toBe(401);
  });

  it("should submit KYC documents successfully", async () => {
    const res = await attachDocuments(
      request(app)
        .post("/api/v1/kyc")
        .set("Cookie", cookie)
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("pending");
  });
});

    describe("GET /api/v1/admin/kyc", () => {
  it("should return 401 when unauthenticated", async () => {
    const res = await request(app).get("/api/v1/admin/kyc");

    expect(res.statusCode).toBe(401);
  });

  it("should return 403 for an artisan", async () => {
    const res = await request(app)
      .get("/api/v1/admin/kyc")
      .set("Cookie", cookie);

    expect(res.statusCode).toBe(403);
  });

  it("should return applications for an admin", async () => {
    const adminCookie = await registerAdmin("kyc-admin@example.com");

    const res = await request(app)
      .get("/api/v1/admin/kyc")
      .set("Cookie", adminCookie);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});describe("GET /api/v1/admin/kyc", () => {
  it("should return 401 when unauthenticated", async () => {
    const res = await request(app).get("/api/v1/admin/kyc");

    expect(res.statusCode).toBe(401);
  });

  it("should return 403 for an artisan", async () => {
    const res = await request(app)
      .get("/api/v1/admin/kyc")
      .set("Cookie", cookie);

    expect(res.statusCode).toBe(403);
  });

  it("should return applications for an admin", async () => {
    const adminCookie = await registerAdmin("kyc-admin@example.com");

    const res = await request(app)
      .get("/api/v1/admin/kyc")
      .set("Cookie", adminCookie);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
    describe("GET /api/v1/admin/kyc/:id", () => {
  it("should return 404 when the application does not exist", async () => {
    const adminCookie = await registerAdmin("kyc-admin@example.com");

    const res = await request(app)
      .get("/api/v1/admin/kyc/00000000-0000-0000-0000-000000000000")
      .set("Cookie", adminCookie);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
    describe("PATCH /api/v1/admin/kyc/:id/approve", () => {
  it("should return 404 when the application does not exist", async () => {
    const adminCookie = await registerAdmin("kyc-admin@example.com");

    const res = await request(app)
      .patch("/api/v1/admin/kyc/00000000-0000-0000-0000-000000000000/approve")
      .set("Cookie", adminCookie);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

    describe("PATCH /api/v1/admin/kyc/:id/reject", () => {
  it("should return 404 when the application does not exist", async () => {
    const adminCookie = await registerAdmin("kyc-admin@example.com");

    const res = await request(app)
      .patch("/api/v1/admin/kyc/00000000-0000-0000-0000-000000000000/reject")
      .set("Cookie", adminCookie)
      .send({ reason: "Invalid documents" });

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
});
