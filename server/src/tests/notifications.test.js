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