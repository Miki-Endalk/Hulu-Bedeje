
import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";
import supabase from "../config/supabase.js";
import { jest } from "@jest/globals";

const mockStorage = {
  upload: jest.fn(async (path) => ({
    data: { path },
    error: null,
  })),

  remove: jest.fn(async () => ({
    data: [],
    error: null,
  })),
};

jest.spyOn(supabase.storage, "from").mockReturnValue({
  upload: mockStorage.upload,
  remove: mockStorage.remove,
});

describe("KYC Submission API (/api/v1/kyc)", () => {
  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (
    email,
    password = "Password123!",
    name = "Test Artisan"
  ) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password, name });

    return extractCookies(res);
  };

  const createArtisan = async (cookie) => {
    const { rows } = await pool.query(
      "SELECT id FROM artisan_categories WHERE is_active = true LIMIT 1"
    );

    if (!rows.length) {
      throw new Error("No active artisan category found in test database.");
    }

    return request(app)
      .post("/api/v1/artisans")
      .set("Cookie", cookie)
      .send({
        category_id: rows[0].id,
        service_area: "Bole",
        experience_years: 2,
        bio: "Test artisan",
      });
  };

  const testPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/m5sAAAAASUVORK5CYII=",
    "base64"
  );

  const testPdf = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF"
  );

  const attachKycFiles = (req) => {
    return req
      .field("nationalIdNumber", "TEST-NATIONAL-ID-12345")
      .attach("residentialDocument", testPdf, {
        filename: "residential.pdf",
        contentType: "application/pdf",
      })
      .attach("idCardFront", testPng, {
        filename: "id-front.png",
        contentType: "image/png",
      })
      .attach("idCardBack", testPng, {
        filename: "id-back.png",
        contentType: "image/png",
      })
      .attach("certificate", testPdf, {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });
  };


  describe("1. Authentication & Authorization", () => {
    it("should return 401 when submitting KYC without a session", async () => {
      const res = await attachKycFiles(
        request(app).post("/api/v1/kyc")
      );

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should return 403 when a customer submits KYC", async () => {
      const customerCookie = await registerUser("kyc-customer@example.com");

      const res = await attachKycFiles(
        request(app)
          .post("/api/v1/kyc")
          .set("Cookie", customerCookie)
      );

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });


});
