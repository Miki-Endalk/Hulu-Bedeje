import pool from "../config/db.js";

const formatBookingSummary = (row) => {
    if (!row) return null;

    return {
        id: row.id,
        category: row.category_name,
        status: row.status,
        scheduledDate: row.scheduled_date,
        scheduledTime: row.scheduled_time,
        address: {
            subCity: row.sub_city,
            neighborhood: row.neighborhood,
        },
        artisan: row.artisan_id
        ? {
            id: row.artisan_id,
            name: row.artisan_name,
            rating: Number(row.artisan_rating),
        }
        : null,
    };
};

const formatBookingDetail = (row) => {
    if (!row) return null;

    return {
        id: row.id,
        category: row.category_name,
        status: row.status,
        description: row.description,
        scheduledDate: row.scheduled_date,
        scheduledTime: row.scheduled_time,
        startedAt: row.started_at || null,
        completedAt: row.completed_at || null,
        address: {
            subCity: row.sub_city,
            neighborhood: row.neighborhood,
            description: row.address_description,
        },
        artisan: row.artisan_id
        ? {
            id: row.artisan_id,
            name: row.artisan_name,
            rating: Number(row.artisan_rating),
        }
        : null,
    };
};

export const findActiveCategoryById = async (categoryId, client = pool) => {
    const { rows } = await client.query(
        `SELECT id, name
        FROM categories
        WHERE id = $1 AND is_active = TRUE`,
        [categoryId]
    );

    return rows[0] || null;
};

export const findAddressForBooking = async (addressId, client = pool) => {
    const { rows } = await client.query(
        `SELECT id, user_id
        FROM addresses
        WHERE id = $1 AND is_deleted = false`,
        [addressId]
    );

    return rows[0] || null;
};

export const findArtisanForBooking = async (artisanId, client = pool) => {
    const { rows } = await client.query(
        `SELECT
            a.id,
            a.user_id,
            u.name,
            a.category_id,
            a.rating,
            a.availability_status,
            a.is_verified
        FROM artisans a
        JOIN "user" u ON u.id = a.user_id
        WHERE a.id = $1`,
        [artisanId]
    );

    return rows[0] || null;
};

export const createBooking = async (
    {
        customerId,
        artisanId,
        categoryId,
        addressId,
        description,
        scheduledDate,
        scheduledTime,
        status,
    },
    client = pool 
) => {
    const { rows } = await client.query(
        `INSERT INTO bookings (
            customer_id,
            artisan_id,
            category_id,
            address_id,
            description,
            scheduled_date,
            scheduled_time,
            status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING
            id,
            status,
            TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
            TO_CHAR(scheduled_time, 'HH24:MI') AS scheduled_time`,
        [
            customerId,
            artisanId,
            categoryId,
            addressId,
            description,
            scheduledDate,
            scheduledTime,
            status,
        ]
    );

    return rows[0];
};

export const findBookingsByParticipant = async (
    { userId, role, status = null }
) => {
    const values = [userId];
    const conditions = []

    if (role === "artisan") {
        conditions.push(`(artisan.user_id = $1 OR b.customer_id = $1)`);
    } else {
        conditions.push(`b.customer_id = $1`);
    };

    if (status) {
        values.push(status);
        conditions.push(`b.status = $${values.length}`);
    };

    const { rows } = await pool.query(
        `SELECT 
            b.id,
            c.name AS category_name,
            b.status,
            TO_CHAR(b.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
            TO_CHAR(b.scheduled_time, 'HH24:MI') AS scheduled_time,
            addr.sub_city,
            addr.neighborhood,
            artisan.id AS artisan_id,
            u_art.name AS artisan_name,
            artisan.rating AS artisan_rating
        FROM bookings b
        JOIN categories c ON c.id = b.category_id
        JOIN addresses addr ON addr.id = b.address_id
        LEFT JOIN artisans artisan ON artisan.id = b.artisan_id
        LEFT JOIN "user" u_art ON u_art.id = artisan.user_id
        WHERE ${conditions.join(" AND ")}
        ORDER BY b.scheduled_date DESC, b.scheduled_time DESC, b.created_at DESC`,
        values
    );

  return rows.map(formatBookingSummary);
};

export const findBookingDetailById = async (bookingId) => {
    const { rows } = await pool.query(
        `SELECT
            b.id,
            b.customer_id,
            artisan.user_id AS artisan_user_id,
            c.name AS category_name,
            b.status,
            b.description,
            TO_CHAR(b.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
            TO_CHAR(b.scheduled_time, 'HH24:MI') AS scheduled_time,
            b.started_at,
            b.completed_at,
            addr.sub_city,
            addr.neighborhood,
            addr.description AS address_description,
            artisan.id AS artisan_id,
            u_art.name AS artisan_name,
            artisan.rating AS artisan_rating
        FROM bookings b
        JOIN categories c ON c.id = b.category_id
        JOIN addresses addr ON addr.id = b.address_id
        LEFT JOIN artisans artisan ON artisan.id = b.artisan_id
        LEFT JOIN "user" u_art ON u_art.id = artisan.user_id
        WHERE b.id = $1`,
        [bookingId]
    );

    if (!rows[0]) return null;

    return {
        customerId: rows[0].customer_id,
        artisanUserId: rows[0].artisan_user_id,
        detail: formatBookingDetail(rows[0]),
    };
};


export const findBookingForUpdate = async (bookingId, client) => {
    const { rows } = await client.query(
        `SELECT
            b.id,
            b.customer_id,
            b.artisan_id,
            b.status,
            b.started_at,
            b.completed_at,
            artisan.user_id AS artisan_user_id,
            artisan.hourly_rate
        FROM bookings b
        LEFT JOIN artisans artisan ON artisan.id = b.artisan_id
        WHERE b.id = $1
        FOR UPDATE OF b`,
        [bookingId]
    );

    return rows[0] || null;
};


export const updateBookingResponse = async (
  { bookingId, status, clearArtisan = false },
  client
) => {
    const { rows } = await client.query(
        `UPDATE bookings
        SET status = $2,
            artisan_id = CASE WHEN $3 THEN NULL ELSE artisan_id END,
            updated_at = NOW()
        WHERE id = $1
        RETURNING id, status, artisan_id`,
        [bookingId, status, clearArtisan]
    );

    return rows[0] || null;
};

export const updateBookingStage = async (
  { bookingId, nextStatus },
  client
) => {
    const { rows } = await client.query(
        `UPDATE bookings
        SET status = $2::varchar,
            started_at = CASE WHEN $2::varchar = 'IN_PROGRESS' THEN COALESCE(started_at, NOW()) ELSE started_at END,
            completed_at = CASE WHEN $2::varchar = 'COMPLETED' THEN NOW() ELSE completed_at END,
            updated_at = NOW()
        WHERE id = $1
        RETURNING id, status, started_at, completed_at`,
        [bookingId, nextStatus]
    );

    return rows[0] || null;
};

export const cancelBooking = async (bookingId, client) => {
    const { rows } = await client.query(
        `UPDATE bookings
        SET status = 'CANCELLED',
            updated_at = NOW()
        WHERE id = $1
        RETURNING id, status`,
        [bookingId]
    );

    return rows[0] || null;
};


export const createPendingSettlement = async (
  { bookingId, laborAmount, platformFee, amount },
  client
) => {
    const { rows } = await client.query(
        `INSERT INTO settlements (
            booking_id,
            labor_amount,
            platform_fee,
            amount,
            payment_method,
            status
        )
        VALUES ($1, $2, $3, $4, NULL, 'pending')
        RETURNING
            id AS "settlementId",
            booking_id AS "bookingId",
            labor_amount AS "laborAmount",
            platform_fee AS "platformFee",
            amount,
            payment_method AS "paymentMethod",
            status`,
        [bookingId, laborAmount, platformFee, amount]
    );

    return rows[0];
};


export const reviewExistsForBooking = async (bookingId, client) => {
  const { rowCount } = await client.query(
    "SELECT 1 FROM reviews WHERE booking_id = $1",
    [bookingId]
  );
  return rowCount > 0;
};

export const lockArtisanForReview = async (artisanId, client) => {
  const { rows } = await client.query(
    "SELECT user_id FROM artisans WHERE id = $1 FOR UPDATE",
    [artisanId]
  );
  return rows[0] || null;
};

export const createReview = async (
  { bookingId, reviewerId, reviewedUserId, rating, comment },
  client
) => {
  const { rows } = await client.query(
    `INSERT INTO reviews (booking_id, reviewer_id, reviewed_user_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, booking_id, reviewer_id, reviewed_user_id, rating, comment, created_at`,
    [bookingId, reviewerId, reviewedUserId, rating, comment]
  );
  return rows[0];
};

export const recalculateArtisanRating = async (artisanUserId, client) => {
  const { rows } = await client.query(
    `UPDATE artisans
     SET rating = stats.average_rating,
         review_count = stats.total_reviews,
         updated_at = NOW()
     FROM (
       SELECT ROUND(AVG(rating)::numeric, 2) AS average_rating,
              COUNT(*)::int AS total_reviews
       FROM reviews
       WHERE reviewed_user_id = $1
     ) AS stats
     WHERE artisans.user_id = $1
     RETURNING artisans.rating, artisans.review_count`,
    [artisanUserId]
  );
  return rows[0];
};

export const createNotification = async (
  { userId, type, title, message },
  client
) => {
    await client.query(
        `INSERT INTO notifications (user_id, type, title, message)
        VALUES ($1, $2, $3, $4)`,
        [userId, type, title, message]
    );
};
