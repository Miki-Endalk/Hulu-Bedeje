import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Admin dispute resolution (/api/v1/admin/disputes/:id/resolve)", () => {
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
    email = "dispute-admin@example.com",
    name = "Dispute Admin"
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
       VALUES ($1, 'Bole', 'Woreda 03 / Rwanda', 'Dispute resolve test address')
       RETURNING id`,
      [userId]
    );
    return rows[0];
  };

  const createArtisan = async (categoryId, email = "resolve-artisan@example.com") => {
    const { cookie, user } = await registerUser(email, "Resolve Artisan");
    await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
      "artisan",
      user.id,
    ]);
    const { rows } = await pool.query(
      `INSERT INTO artisans
         (user_id, category_id, experience_years, service_area, is_verified)
       VALUES ($1, $2, 5, 'Bole', TRUE)
       RETURNING id`,
      [user.id, categoryId]
    );
    return { cookie, user, artisan: rows[0] };
  };

  const seedDispute = async ({
    customerId,
    artisanId = null,
    categoryId,
    addressId,
    createdBy,
    status = "opened",
  }) => {
    const { rows: bookingRows } = await pool.query(
      `INSERT INTO bookings
         (customer_id, artisan_id, category_id, address_id, description,
          scheduled_date, scheduled_time, status)
       VALUES ($1, $2, $3, $4, 'Leaking kitchen faucet', '2026-11-15', '14:00', 'DISPUTED')
       RETURNING id`,
      [customerId, artisanId, categoryId, addressId]
    );
    const bookingId = bookingRows[0].id;

    const { rows: disputeRows } = await pool.query(
      `INSERT INTO disputes (booking_id, created_by, reason, description, status)
       VALUES ($1, $2, 'Defective repair', 'Faucet started leaking again.', $3)
       RETURNING *`,
      [bookingId, createdBy, status]
    );

    return { bookingId, dispute: disputeRows[0] };
  };

  it("should return 401 when unauthenticated", async () => {
    const res = await request(app)
      .patch("/api/v1/admin/disputes/00000000-0000-0000-0000-000000000001/resolve")
      .send({ decision: "fee_waived", notes: "Waived." });

    expect(res.status).toBe(401);
  });

  it("should return 403 for non-administrator users", async () => {
    const customer = await registerUser("non-admin@example.com", "Customer");

    const res = await request(app)
      .patch("/api/v1/admin/disputes/00000000-0000-0000-0000-000000000001/resolve")
      .set("Cookie", customer.cookie)
      .send({ decision: "fee_waived", notes: "Attempted override." });

    expect(res.status).toBe(403);
  });

  it("should resolve an open dispute, record audit log, and notify both customer and artisan", async () => {
    const admin = await registerAdministrator();
    const category = await createCategory();
    const customer = await registerUser("resolve-customer@example.com", "Customer");
    const address = await createAddress(customer.user.id);
    const artisan = await createArtisan(category.id);

    const { bookingId, dispute } = await seedDispute({
      customerId: customer.user.id,
      artisanId: artisan.artisan.id,
      categoryId: category.id,
      addressId: address.id,
      createdBy: customer.user.id,
      status: "opened",
    });

    const res = await request(app)
      .patch(`/api/v1/admin/disputes/${dispute.id}/resolve`)
      .set("Cookie", admin.cookie)
      .send({
        decision: "fee_waived",
        notes: "Artisan agreed to fix the leak at no additional charge.",
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: "Dispute resolved successfully",
    });

    const { rows: disputeRows } = await pool.query(
      "SELECT status, resolution, resolved_by, resolved_at FROM disputes WHERE id = $1",
      [dispute.id]
    );
    expect(disputeRows[0].status).toBe("resolved");
    expect(disputeRows[0].resolution).toBe(
      "fee_waived: Artisan agreed to fix the leak at no additional charge."
    );
    expect(disputeRows[0].resolved_by).toBe(admin.user.id);
    expect(disputeRows[0].resolved_at).not.toBeNull();

    const { rows: auditRows } = await pool.query(
      `SELECT user_id, action, entity_type, entity_id, previous_value, new_value
       FROM audit_logs
       WHERE action = 'RESOLVE_DISPUTE' AND entity_id = $1`,
      [dispute.id]
    );
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]).toMatchObject({
      user_id: admin.user.id,
      action: "RESOLVE_DISPUTE",
      entity_type: "disputes",
      entity_id: dispute.id,
      previous_value: "opened",
    });
    expect(JSON.parse(auditRows[0].new_value)).toEqual({
      status: "resolved",
      decision: "fee_waived",
      notes: "Artisan agreed to fix the leak at no additional charge.",
    });

    const { rows: notifRows } = await pool.query(
      `SELECT user_id, type, message
       FROM notifications
       WHERE type = 'DISPUTE_RESOLVED'
       ORDER BY user_id ASC`
    );
    expect(notifRows).toHaveLength(2);
    const recipientIds = notifRows.map((row) => row.user_id).sort();
    expect(recipientIds).toEqual(
      [customer.user.id, artisan.user.id].sort()
    );
    expect(notifRows[0].message).toContain(bookingId);
  });

  it("should resolve a dispute currently in under_review status", async () => {
    const admin = await registerAdministrator();
    const category = await createCategory();
    const customer = await registerUser("review-customer@example.com", "Customer");
    const address = await createAddress(customer.user.id);

    const { dispute } = await seedDispute({
      customerId: customer.user.id,
      categoryId: category.id,
      addressId: address.id,
      createdBy: customer.user.id,
      status: "under_review",
    });

    const res = await request(app)
      .patch(`/api/v1/admin/disputes/${dispute.id}/resolve`)
      .set("Cookie", admin.cookie)
      .send({
        decision: "refund_agreed",
        notes: "Customer received a full offline refund.",
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("should return 400 for invalid UUID, missing fields, or oversized decision", async () => {
    const admin = await registerAdministrator();

    const badId = await request(app)
      .patch("/api/v1/admin/disputes/not-a-uuid/resolve")
      .set("Cookie", admin.cookie)
      .send({ decision: "fee_waived", notes: "Notes here." });
    expect(badId.status).toBe(400);
    expect(badId.body.code).toBe("INVALID_ID");

    const missingFields = await request(app)
      .patch("/api/v1/admin/disputes/00000000-0000-0000-0000-000000000001/resolve")
      .set("Cookie", admin.cookie)
      .send({ decision: "fee_waived" });
    expect(missingFields.status).toBe(400);
    expect(missingFields.body.code).toBe("VALIDATION_ERROR");

    const longDecision = await request(app)
      .patch("/api/v1/admin/disputes/00000000-0000-0000-0000-000000000001/resolve")
      .set("Cookie", admin.cookie)
      .send({ decision: "a".repeat(101), notes: "Valid notes." });
    expect(longDecision.status).toBe(400);
    expect(longDecision.body.code).toBe("VALIDATION_ERROR");
  });

  it("should return 404 when dispute does not exist and 409 when already resolved", async () => {
    const admin = await registerAdministrator();
    const category = await createCategory();
    const customer = await registerUser("dup-customer@example.com", "Customer");
    const address = await createAddress(customer.user.id);

    const missingRes = await request(app)
      .patch("/api/v1/admin/disputes/00000000-0000-0000-0000-000000000099/resolve")
      .set("Cookie", admin.cookie)
      .send({ decision: "fee_waived", notes: "Missing dispute." });
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.code).toBe("DISPUTE_NOT_FOUND");

    const { dispute } = await seedDispute({
      customerId: customer.user.id,
      categoryId: category.id,
      addressId: address.id,
      createdBy: customer.user.id,
      status: "resolved",
    });

    const alreadyResolvedRes = await request(app)
      .patch(`/api/v1/admin/disputes/${dispute.id}/resolve`)
      .set("Cookie", admin.cookie)
      .send({ decision: "fee_waived", notes: "Already done." });
    expect(alreadyResolvedRes.status).toBe(409);
    expect(alreadyResolvedRes.body.code).toBe("DISPUTE_ALREADY_RESOLVED");
  });
});
