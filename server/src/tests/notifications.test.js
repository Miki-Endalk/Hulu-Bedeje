import request from "supertest";
import app from "../app.js";
import pool from "../config/db.js";

describe("Notifications API (/api/v1/notifications)", () => {
  const extractCookies = (res) => {
    const rawCookies = res.headers["set-cookie"];
    if (!rawCookies) return "";
    return Array.isArray(rawCookies) ? rawCookies.join("; ") : rawCookies;
  };

  const registerUser = async (
    email,
    name = "Test User",
    password = "Password123!"
  ) => {
    const res = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ email, password, name });
    const cookie = extractCookies(res);
    const { rows } = await pool.query(
      'SELECT id, email, name, role FROM "user" WHERE email = $1',
      [email]
    );
    return { cookie, user: rows[0] };
  };

  const seedNotification = async ({
    userId,
    type = "BOOKING_ACCEPTED",
    title = "Artisan Accepted Job",
    message = "Your booking request has been accepted.",
    isRead = false,
    createdAt = null,
  }) => {
    const { rows } = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, is_read, created_at)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::timestamptz, NOW()))
       RETURNING id, user_id, type, title, message, is_read, created_at`,
      [userId, type, title, message, isRead, createdAt]
    );
    return rows[0];
  };

  describe("1. Authentication", () => {
    it("should reject unauthenticated requests to all notification endpoints", async () => {
      const listRes = await request(app).get("/api/v1/notifications");
      expect(listRes.status).toBe(401);

      const readOneRes = await request(app).patch(
        "/api/v1/notifications/00000000-0000-0000-0000-000000000099/read"
      );
      expect(readOneRes.status).toBe(401);

      const readAllRes = await request(app).patch(
        "/api/v1/notifications/read-all"
      );
      expect(readAllRes.status).toBe(401);
    });
  });

  describe("2. GET /api/v1/notifications", () => {
    it("should return only the signed-in user's notifications ordered newest first", async () => {
      const user = await registerUser("notif-list-a@test.com");
      const other = await registerUser("notif-list-b@test.com");

      const older = await seedNotification({
        userId: user.user.id,
        type: "BOOKING_ASSIGNED",
        title: "Older",
        message: "Older message",
        isRead: true,
        createdAt: "2026-11-14T08:00:00Z",
      });
      const newer = await seedNotification({
        userId: user.user.id,
        type: "BOOKING_ACCEPTED",
        title: "Newer",
        message: "Newer message",
        isRead: false,
        createdAt: "2026-11-14T09:00:00Z",
      });
      await seedNotification({
        userId: other.user.id,
        title: "Other User Notification",
      });

      const res = await request(app)
        .get("/api/v1/notifications")
        .set("Cookie", user.cookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.map((n) => n.id)).toEqual([newer.id, older.id]);
      expect(res.body.data[0]).toMatchObject({
        id: newer.id,
        type: "BOOKING_ACCEPTED",
        title: "Newer",
        message: "Newer message",
        isRead: false,
      });
      expect(res.body.data[0].createdAt).toBeDefined();
    });

    it("should filter by isRead and respect limit", async () => {
      const user = await registerUser("notif-filter@test.com");

      await seedNotification({
        userId: user.user.id,
        title: "Unread 1",
        isRead: false,
        createdAt: "2026-11-14T08:00:00Z",
      });
      const unread2 = await seedNotification({
        userId: user.user.id,
        title: "Unread 2",
        isRead: false,
        createdAt: "2026-11-14T09:00:00Z",
      });
      const read1 = await seedNotification({
        userId: user.user.id,
        title: "Read 1",
        isRead: true,
        createdAt: "2026-11-14T10:00:00Z",
      });

      const unreadRes = await request(app)
        .get("/api/v1/notifications?isRead=false&limit=1")
        .set("Cookie", user.cookie);

      expect(unreadRes.status).toBe(200);
      expect(unreadRes.body.data).toHaveLength(1);
      expect(unreadRes.body.data[0].id).toBe(unread2.id);

      const readRes = await request(app)
        .get("/api/v1/notifications?isRead=true")
        .set("Cookie", user.cookie);

      expect(readRes.status).toBe(200);
      expect(readRes.body.data).toHaveLength(1);
      expect(readRes.body.data[0].id).toBe(read1.id);
    });

    it("should return 400 for invalid isRead or limit query parameters", async () => {
      const { cookie } = await registerUser("notif-validation@test.com");

      const badIsRead = await request(app)
        .get("/api/v1/notifications?isRead=maybe")
        .set("Cookie", cookie);
      expect(badIsRead.status).toBe(400);
      expect(badIsRead.body.code).toBe("VALIDATION_ERROR");

      const badLimit = await request(app)
        .get("/api/v1/notifications?limit=0")
        .set("Cookie", cookie);
      expect(badLimit.status).toBe(400);
      expect(badLimit.body.code).toBe("VALIDATION_ERROR");

      const tooHighLimit = await request(app)
        .get("/api/v1/notifications?limit=101")
        .set("Cookie", cookie);
      expect(tooHighLimit.status).toBe(400);
      expect(tooHighLimit.body.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("3. PATCH /api/v1/notifications/:id/read", () => {
    it("should mark the owner's notification as read", async () => {
      const { user, cookie } = await registerUser("notif-read-own@test.com");
      const notif = await seedNotification({
        userId: user.id,
        isRead: false,
      });

      const res = await request(app)
        .patch(`/api/v1/notifications/${notif.id}/read`)
        .set("Cookie", cookie);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: "Notification marked as read",
      });

      const { rows } = await pool.query(
        "SELECT is_read FROM notifications WHERE id = $1",
        [notif.id]
      );
      expect(rows[0].is_read).toBe(true);
    });

    it("should not allow marking another user's notification as read", async () => {
      const owner = await registerUser("notif-read-owner@test.com");
      const other = await registerUser("notif-read-other@test.com");
      const notif = await seedNotification({
        userId: owner.user.id,
        isRead: false,
      });

      const res = await request(app)
        .patch(`/api/v1/notifications/${notif.id}/read`)
        .set("Cookie", other.cookie);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NOTIFICATION_NOT_FOUND");

      const { rows } = await pool.query(
        "SELECT is_read FROM notifications WHERE id = $1",
        [notif.id]
      );
      expect(rows[0].is_read).toBe(false);
    });

    it("should return 400 for an invalid UUID and 404 for a missing notification", async () => {
      const { cookie } = await registerUser("notif-read-invalid@test.com");

      const invalidRes = await request(app)
        .patch("/api/v1/notifications/not-a-uuid/read")
        .set("Cookie", cookie);
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.code).toBe("INVALID_ID");

      const missingRes = await request(app)
        .patch(
          "/api/v1/notifications/00000000-0000-0000-0000-000000000099/read"
        )
        .set("Cookie", cookie);
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.code).toBe("NOTIFICATION_NOT_FOUND");
    });
  });

  describe("4. PATCH /api/v1/notifications/read-all", () => {
    it("should mark only the signed-in user's unread notifications as read and return updatedCount", async () => {
      const user = await registerUser("notif-all-a@test.com");
      const other = await registerUser("notif-all-b@test.com");

      await seedNotification({ userId: user.user.id, isRead: false });
      await seedNotification({ userId: user.user.id, isRead: false });
      await seedNotification({ userId: user.user.id, isRead: true });
      const otherNotif = await seedNotification({
        userId: other.user.id,
        isRead: false,
      });

      const res = await request(app)
        .patch("/api/v1/notifications/read-all")
        .set("Cookie", user.cookie);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: "All notifications marked as read",
        data: {
          updatedCount: 2,
        },
      });

      const repeatRes = await request(app)
        .patch("/api/v1/notifications/read-all")
        .set("Cookie", user.cookie);

      expect(repeatRes.status).toBe(200);
      expect(repeatRes.body.data.updatedCount).toBe(0);

      const { rows } = await pool.query(
        "SELECT is_read FROM notifications WHERE id = $1",
        [otherNotif.id]
      );
      expect(rows[0].is_read).toBe(false);
    });
  });
});
