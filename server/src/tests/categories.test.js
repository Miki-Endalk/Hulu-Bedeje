import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Public Categories API (/api/categories)", () => {
  let activeCategory;

  beforeEach(async () => {
    const activeResult = await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id, name, slug, description, is_active, created_at`,
      ["Test Category", "test-category", "Active test category"]
    );
    activeCategory = activeResult.rows[0];

    await pool.query(
      `INSERT INTO categories (name, slug, description, is_active)
       VALUES ($1, $2, $3, FALSE)`,
      ["Inactive Category", "inactive-category", "Inactive test category"]
    );
  });

  it("should return active categories", async () => {
    const res = await request(app).get("/api/categories");

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toEqual([
      expect.objectContaining({
        id: activeCategory.id,
        name: activeCategory.name,
        slug: activeCategory.slug,
        is_active: true,
      }),
    ]);
  });

  it("should return an active category by UUID", async () => {
    const res = await request(app).get(`/api/categories/${activeCategory.id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        id: activeCategory.id,
        name: activeCategory.name,
        slug: activeCategory.slug,
        is_active: true,
      },
      error: null,
    });
  });

  it("should return 400 for a malformed UUID", async () => {
    const res = await request(app).get("/api/categories/not-a-uuid");

    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: "INVALID_ID" });
  });

  it("should return 404 for a valid UUID that does not match an active category", async () => {
    const res = await request(app).get(
      "/api/categories/00000000-0000-0000-0000-000000000000"
    );

    expect(res.statusCode).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      code: "CATEGORY_NOT_FOUND",
    });
  });
});
