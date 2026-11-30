import pool from "../config/db.js";

const mapAddressRow = (row) => {
    if (!row) return null;

    return {
        id: row.id,
        userId: row.user_id,
        subCity: row.sub_city,
        neighborhood: row.neighborhood,
        description: row.description,
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        createdAt: row.created_at,
    };
};

export const createAddress = async ({
    userId,
    subCity,
    neighborhood,
    description,
    latitude,
    longitude
}) => {
    const query = `
        INSERT INTO addresses (user_id, sub_city, neighborhood, description, latitude, longitude)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, user_id, sub_city, neighborhood, description, latitude, longitude, created_at
    `;

    const values = [userId, subCity, neighborhood, description, latitude, longitude];
    const { rows } = await pool.query(query, values);

    return mapAddressRow(rows[0]);
};

export const findAddressesByUserId = async (userId) => {
    const query = `
        SELECT id, user_id, sub_city, neighborhood, description, latitude, longitude FROM addresses
        WHERE user_id = $1 AND is_deleted = FALSE
        ORDER BY created_at DESC
    `;

    const { rows } = await pool.query(query, [userId]);

    return rows.map(mapAddressRow);
};

export const findAddressById = async (id) => {
    const query = `
        SELECT id, user_id, sub_city, neighborhood, description, latitude, longitude FROM addresses
        WHERE id = $1 AND is_deleted = FALSE
    `;

    const { rows } = await pool.query(query, [id]);

    return mapAddressRow(rows[0]);
};

export const softDeleteAddress = async (id, userId) => {
    const query = `
        UPDATE addresses
        SET is_deleted = TRUE, updated_at = NOW()
        WHERE id = $1 
            AND user_id = $2
            AND is_deleted = FALSE
        RETURNING id
    `;

    const { rows } = await pool.query(query, [id, userId]);

    return rows[0] || null;
}