import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Customer Address Management API (/api/v1/addresses)", () => {
  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (
    email,
    password = "Password123!",
    name = "Test Customer"
  ) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password, name });

    return extractCookies(res);
  };

  const setUserRole = async (email, role) => {
    await pool.query('UPDATE "user" SET role = $1 WHERE email = $2', [
      role,
      email,
    ]);
  };

  const sampleAddress = {
    subCity: "Bole",
    neighborhood: "Woreda 03 / Rwanda",
    description: "House 412, behind Edna Mall, opposite the clinic",
    latitude: 9.001245,
    longitude: 38.784512,
  };

  describe("1. Authentication & Role Authorization", () => {
    it("should return 401 Unauthorized when accessing addresses without a session", async () => {
      const getRes = await request(app).get("/api/v1/addresses");
      const postRes = await request(app)
        .post("/api/v1/addresses")
        .send(sampleAddress);

      expect(getRes.statusCode).toBe(401);
      expect(postRes.statusCode).toBe(401);
    });

    it("should return 403 Forbidden when an artisan tries to access customer address routes", async () => {
      const artisanCookie = await registerUser("artisan@example.com");
      await setUserRole("artisan@example.com", "artisan");

      const res = await request(app)
        .get("/api/v1/addresses")
        .set("Cookie", artisanCookie);

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  describe("2. POST /api/v1/addresses", () => {
    let customerCookie;

    beforeEach(async () => {
      customerCookie = await registerUser("customer1@example.com");
    });

    it("should create a new address and return 201 Created", async () => {
      const res = await request(app)
        .post("/api/v1/addresses")
        .set("Cookie", customerCookie)
        .send(sampleAddress);

      expect(res.statusCode).toBe(201);
      expect(res.body).toMatchObject({
        success: true,
        message: "Address created successfully",
        data: {
          id: expect.any(String),
          subCity: "Bole",
          neighborhood: "Woreda 03 / Rwanda",
          description: "House 412, behind Edna Mall, opposite the clinic",
          latitude: 9.001245,
          longitude: 38.784512,
        },
      });
      expect(res.body.data.userId).toBeUndefined();
    });


    it("should return 400 when required fields are missing", async () => {
      const res = await request(app)
        .post("/api/v1/addresses")
        .set("Cookie", customerCookie)
        .send({ subCity: "Bole" });

      expect(res.statusCode).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        code: "VALIDATION_ERROR",
      });
    });

    it("should return 400 when latitude or longitude is out of range", async () => {
      const res = await request(app)
        .post("/api/v1/addresses")
        .set("Cookie", customerCookie)
        .send({ ...sampleAddress, latitude: 120 });

      expect(res.statusCode).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        code: "INVALID_COORDINATES",
      });
    });
  });

  describe("3. GET /api/v1/addresses", () => {
    it("should return only the signed-in customer's addresses", async () => {
      const customer1Cookie = await registerUser("customer1@example.com");
      const customer2Cookie = await registerUser("customer2@example.com");

      await request(app)
        .post("/api/v1/addresses")
        .set("Cookie", customer1Cookie)
        .send(sampleAddress);

      await request(app)
        .post("/api/v1/addresses")
        .set("Cookie", customer2Cookie)
        .send({ ...sampleAddress, subCity: "Yeka" });

      const res = await request(app)
        .get("/api/v1/addresses")
        .set("Cookie", customer1Cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].subCity).toBe("Bole");
      expect(typeof res.body.data[0].latitude).toBe("number");
    });
  });

  describe("4. DELETE /api/v1/addresses/:id", () => {
    let customer1Cookie;
    let customer2Cookie;
    let addressId;

    beforeEach(async () => {
      customer1Cookie = await registerUser("customer1@example.com");
      customer2Cookie = await registerUser("customer2@example.com");

      const createRes = await request(app)
        .post("/api/v1/addresses")
        .set("Cookie", customer1Cookie)
        .send(sampleAddress);

      addressId = createRes.body.data.id;
    });

    it("should soft-delete own address and hide it from GET /api/v1/addresses", async () => {
      const deleteRes = await request(app)
        .delete(`/api/v1/addresses/${addressId}`)
        .set("Cookie", customer1Cookie);

      expect(deleteRes.statusCode).toBe(200);
      expect(deleteRes.body).toMatchObject({
        success: true,
        message: "Address deleted successfully",
      });

      // Should not appear in GET list
      const listRes = await request(app)
        .get("/api/v1/addresses")
        .set("Cookie", customer1Cookie);
      expect(listRes.body.data).toHaveLength(0);

      // Should still exist in DB with is_deleted = true
      const { rows } = await pool.query(
        "SELECT is_deleted FROM addresses WHERE id = $1",
        [addressId]
      );
      expect(rows[0].is_deleted).toBe(true);
    });

    it("should return 404 Address not found when another customer tries to delete the address", async () => {
      const res = await request(app)
        .delete(`/api/v1/addresses/${addressId}`)
        .set("Cookie", customer2Cookie);

      expect(res.statusCode).toBe(404);
      expect(res.body).toMatchObject({
        success: false,
        code: "ADDRESS_NOT_FOUND",
      });
    });

    it("should return 404 when the address does not exist", async () => {
      const nonExistentId = "00000000-0000-0000-0000-000000000000";
      const res = await request(app)
        .delete(`/api/v1/addresses/${nonExistentId}`)
        .set("Cookie", customer1Cookie);

      expect(res.statusCode).toBe(404);
      expect(res.body).toMatchObject({
        success: false,
        code: "ADDRESS_NOT_FOUND",
      });
    });

    it("should return 400 for an invalid UUID format", async () => {
      const res = await request(app)
        .delete("/api/v1/addresses/not-a-valid-uuid")
        .set("Cookie", customer1Cookie);

      expect(res.statusCode).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        code: "INVALID_ID",
      });
    });
  });
});