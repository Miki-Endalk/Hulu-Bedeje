import pool from "../config/db.js";

// Clean table rows before each test suite runs so tests don't conflict
beforeEach(async () => {
    // Query all table names in the 'public' schema
    const { rows } = await pool.query(`
        SELECT t.tablename 
        FROM pg_tables t
        WHERE t.schemaname = 'public'
        AND t.tablename NOT LIKE '%_migrations%' -- Exclude migration tracking tables
        AND t.tablename <> 'spatial_ref_sys'     -- Exclude PostGIS spatial reference table
        AND NOT EXISTS (
            SELECT 1
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            JOIN pg_depend d ON d.objid = c.oid
            WHERE n.nspname = t.schemaname
            AND c.relname = t.tablename
            AND d.classid = 'pg_class'::regclass
            AND d.deptype = 'e'
        );
    `);

    if (rows.length === 0) return;

    const tableNames = rows.map((r) => `"${r.tablename}"`).join(", ");

    // Truncate all application tables together in a single operation
    await pool.query(`TRUNCATE TABLE ${tableNames} RESTART IDENTITY CASCADE;`);
});

afterAll(async () => {
    await pool.end()
})