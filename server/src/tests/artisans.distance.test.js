import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("PostGIS distance-based artisan sorting (/api/artisans)", () => {
  // Addis Ababa reference points
  const BOLE_MEDHANIALEM = { lat: 8.9978, lng: 38.7867 }; // customer origin
  const NEARBY_BOLE = { lat: 9.001, lng: 38.791 }; // ~0.59 km
  const KAZANCHIS = { lat: 9.0155, lng: 38.7689 }; // ~2.78 km
  const LEBU = { lat: 8.942, lng: 38.7165 }; // ~9.90 km

  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (email, name = "Test User") => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password: "Password123!", name });
    const { rows } = await pool.query(
      'SELECT id, email FROM "user" WHERE email = $1',
      [email]
    );
    return { cookie: extractCookies(res), user: rows[0] };
  };

  const createCategory = async (name = "Plumbing", slug = "plumbing") => {
    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, is_active)
       VALUES ($1, $2, TRUE)
       RETURNING id`,
      [name, slug]
    );
    return rows[0];
  };

  const createAddress = async ({ userId, latitude, longitude, isDeleted = false }) => {
    const { rows } = await pool.query(
      `INSERT INTO addresses
         (user_id, sub_city, neighborhood, description, latitude, longitude, is_deleted)
       VALUES ($1, 'Bole', 'Medhanialem', 'Test address', $2, $3, $4)
       RETURNING id`,
      [userId, latitude, longitude, isDeleted]
    );
    return rows[0];
  };

  const seedArtisan = async ({
    idSuffix,
    categoryId,
    latitude = null,
    longitude = null,
    rating = 4.5,
    isVerified = true,
  }) => {
    const userId = `geo-artisan-${idSuffix}`;
    await pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
       VALUES ($1, $2, $3, TRUE, NOW(), NOW(), 'artisan')`,
      [userId, `Artisan ${idSuffix}`, `${userId}@example.com`]
    );
    const { rows } = await pool.query(
      `INSERT INTO artisans
         (user_id, category_id, service_area, rating, latitude, longitude, is_verified)
       VALUES ($1, $2, 'Addis Ababa', $3, $4, $5, $6)
       RETURNING id`,
      [userId, categoryId, rating, latitude, longitude, isVerified]
    );
    return rows[0].id;
  };

  it("requires authentication when sorting by saved addressId", async () => {
    const res = await request(app).get(
      "/api/artisans?addressId=00000000-0000-0000-0000-000000000001"
    );

    expect(res.status).toBe(401);
  });

  it("sorts verified artisans by PostGIS distance in km from a saved customer address and puts NULL coordinates last", async () => {
    const customer = await registerUser("geo-customer@example.com", "Customer");
    const category = await createCategory();
    const address = await createAddress({
      userId: customer.user.id,
      latitude: BOLE_MEDHANIALEM.lat,
      longitude: BOLE_MEDHANIALEM.lng,
    });

    const farId = await seedArtisan({
      idSuffix: "far",
      categoryId: category.id,
      latitude: LEBU.lat,
      longitude: LEBU.lng,
      rating: 5.0,
    });
    const midId = await seedArtisan({
      idSuffix: "mid",
      categoryId: category.id,
      latitude: KAZANCHIS.lat,
      longitude: KAZANCHIS.lng,
      rating: 4.2,
    });
    const nearId = await seedArtisan({
      idSuffix: "near",
      categoryId: category.id,
      latitude: NEARBY_BOLE.lat,
      longitude: NEARBY_BOLE.lng,
      rating: 3.8,
    });
    const noCoordsId = await seedArtisan({
      idSuffix: "nocoords",
      categoryId: category.id,
      latitude: null,
      longitude: null,
      rating: 5.0,
    });
    // Unverified artisan should never appear even when closest
    await seedArtisan({
      idSuffix: "unverified",
      categoryId: category.id,
      latitude: BOLE_MEDHANIALEM.lat,
      longitude: BOLE_MEDHANIALEM.lng,
      isVerified: false,
    });

    const res = await request(app)
      .get(`/api/artisans?addressId=${address.id}`)
      .set("Cookie", customer.cookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const rows = res.body.data;
    expect(rows.map((r) => r.id)).toEqual([nearId, midId, farId, noCoordsId]);

    expect(typeof rows[0].distance_km).toBe("number");
    expect(rows[0].distance_km).toBeGreaterThan(0.4);
    expect(rows[0].distance_km).toBeLessThan(0.9);
    expect(rows[1].distance_km).toBeGreaterThan(2.3);
    expect(rows[1].distance_km).toBeLessThan(3.3);
    expect(rows[2].distance_km).toBeGreaterThan(9.0);
    expect(rows[2].distance_km).toBeLessThan(11.0);
    expect(rows[3].distance_km).toBeNull();
  });

  it("supports public distance sorting with direct lat and lng query parameters", async () => {
    const category = await createCategory();
    const farId = await seedArtisan({
      idSuffix: "pub-far",
      categoryId: category.id,
      latitude: LEBU.lat,
      longitude: LEBU.lng,
    });
    const nearId = await seedArtisan({
      idSuffix: "pub-near",
      categoryId: category.id,
      latitude: NEARBY_BOLE.lat,
      longitude: NEARBY_BOLE.lng,
    });

    const res = await request(app).get(
      `/api/artisans?lat=${BOLE_MEDHANIALEM.lat}&lng=${BOLE_MEDHANIALEM.lng}`
    );

    expect(res.status).toBe(200);
    expect(res.body.data.map((r) => r.id)).toEqual([nearId, farId]);
    expect(res.body.data[0].distance_km).toBeLessThan(res.body.data[1].distance_km);
  });

  it("returns 404 for another user's address or soft-deleted address", async () => {
    const owner = await registerUser("geo-owner@example.com", "Owner");
    const stranger = await registerUser("geo-stranger@example.com", "Stranger");
    const ownAddress = await createAddress({
      userId: owner.user.id,
      latitude: BOLE_MEDHANIALEM.lat,
      longitude: BOLE_MEDHANIALEM.lng,
    });
    const deletedAddress = await createAddress({
      userId: owner.user.id,
      latitude: BOLE_MEDHANIALEM.lat,
      longitude: BOLE_MEDHANIALEM.lng,
      isDeleted: true,
    });

    const otherRes = await request(app)
      .get(`/api/artisans?addressId=${ownAddress.id}`)
      .set("Cookie", stranger.cookie);
    expect(otherRes.status).toBe(404);
    expect(otherRes.body.code).toBe("ADDRESS_NOT_FOUND");

    const deletedRes = await request(app)
      .get(`/api/artisans?addressId=${deletedAddress.id}`)
      .set("Cookie", owner.cookie);
    expect(deletedRes.status).toBe(404);
    expect(deletedRes.body.code).toBe("ADDRESS_NOT_FOUND");
  });

  it("validates ambiguous, incomplete, out-of-range, and coordinate-less address inputs", async () => {
    const customer = await registerUser("geo-val@example.com", "Customer");
    const nullCoordsAddress = await createAddress({
      userId: customer.user.id,
      latitude: null,
      longitude: null,
    });

    const missingCoords = await request(app)
      .get(`/api/artisans?addressId=${nullCoordsAddress.id}`)
      .set("Cookie", customer.cookie);
    expect(missingCoords.status).toBe(400);
    expect(missingCoords.body.code).toBe("VALIDATION_ERROR");

    const bothSources = await request(app)
      .get(`/api/artisans?addressId=${nullCoordsAddress.id}&lat=9.0&lng=38.7`)
      .set("Cookie", customer.cookie);
    expect(bothSources.status).toBe(400);
    expect(bothSources.body.code).toBe("VALIDATION_ERROR");

    const onlyLat = await request(app).get("/api/artisans?lat=9.0");
    expect(onlyLat.status).toBe(400);
    expect(onlyLat.body.code).toBe("VALIDATION_ERROR");

    const outOfRange = await request(app).get("/api/artisans?lat=120&lng=38.7");
    expect(outOfRange.status).toBe(400);
    expect(outOfRange.body.code).toBe("VALIDATION_ERROR");
  });

  it("allows an artisan to set latitude and longitude via PATCH /api/artisans/me", async () => {
    const category = await createCategory();
    const artisanUser = await registerUser("geo-patch@example.com", "Artisan");

    await request(app)
      .post("/api/artisans")
      .set("Cookie", artisanUser.cookie)
      .send({
        category_id: category.id,
        service_area: "Bole",
        experience_years: 4,
      })
      .expect(201);

    const partial = await request(app)
      .patch("/api/artisans/me")
      .set("Cookie", artisanUser.cookie)
      .send({ latitude: 9.001 });
    expect(partial.status).toBe(400);
    expect(partial.body.code).toBe("VALIDATION_ERROR");

    const updateRes = await request(app)
      .patch("/api/artisans/me")
      .set("Cookie", artisanUser.cookie)
      .send({ latitude: 9.001, longitude: 38.791 });
    expect(updateRes.status).toBe(200);
    expect(Number(updateRes.body.data.latitude)).toBeCloseTo(9.001, 4);
    expect(Number(updateRes.body.data.longitude)).toBeCloseTo(38.791, 4);
  });

  it("omits distance_km when no location origin is supplied", async () => {
    const category = await createCategory();
    await seedArtisan({
      idSuffix: "nodist",
      categoryId: category.id,
      latitude: NEARBY_BOLE.lat,
      longitude: NEARBY_BOLE.lng,
    });

    const res = await request(app).get("/api/artisans");
    expect(res.status).toBe(200);
    expect(res.body.data[0]).not.toHaveProperty("distance_km");
  });
});
