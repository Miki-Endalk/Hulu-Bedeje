--pgcrypto extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- PostGIS extension for geospatial distance calculations
CREATE EXTENSION IF NOT EXISTS postgis;

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    slug VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed Initial 6 Standard Categories
INSERT INTO categories (name, slug, description)
VALUES 
    ('Electrical', 'electrical', 'Wiring, lighting, circuit breakers, and electrical fixtures'),
    ('Plumbing', 'plumbing', 'Pipe leaks, drainage, taps, water heaters, and sanitary fixtures'),
    ('HVAC', 'hvac', 'Heating, ventilation, air conditioning installation and servicing'),
    ('Carpentry', 'carpentry', 'Furniture repair, doors, windows, and custom woodwork'),
    ('Painting', 'painting', 'Interior and exterior wall painting, priming, and finishing'),
    ('Cleaning', 'cleaning', 'Deep house cleaning, move-in/move-out, and commercial sanitation')
ON CONFLICT (slug) DO NOTHING;

-- Addresses Table
CREATE TABLE IF NOT EXISTS addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    sub_city VARCHAR(100) NOT NULL,
    neighborhood VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    latitude DECIMAL(9, 6),
    longitude DECIMAL(9, 6),
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Artisans Table
CREATE TABLE IF NOT EXISTS artisans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    experience_years INTEGER NOT NULL DEFAULT 0,
    service_area VARCHAR(100) NOT NULL,
    bio TEXT,
    rating DECIMAL(2, 1) NOT NULL DEFAULT 0.0 CHECK (rating BETWEEN 0.0 AND 5.0),
    review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    availability_status VARCHAR(20) NOT NULL DEFAULT 'available',
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- KYC Applications Table
CREATE TABLE IF NOT EXISTS kyc_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artisan_id UUID NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
    national_id_number VARCHAR(100) NOT NULL,
    residential_document_url TEXT NOT NULL,
    id_card_front_url TEXT NOT NULL,
    id_card_back_url TEXT,
    certificate_url TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    rejection_reason TEXT,
    reviewed_by TEXT REFERENCES "user"(id) ON DELETE RESTRICT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE
);

-- Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    artisan_id UUID REFERENCES artisans(id) ON DELETE SET NULL, -- NULL until admin assigns an artisan
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    address_id UUID NOT NULL REFERENCES addresses(id) ON DELETE RESTRICT,
    description TEXT NOT NULL,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_booking_status CHECK (
        status IN (
            'REQUESTED', 'ASSIGNED', 'ACCEPTED', 
            'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 
            'COMPLETED', 'SETTLED', 'REVIEWED', 
            'CANCELLED', 'REJECTED', 'DISPUTED'
        )
    )
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE, -- Prevents duplicate reviews
    reviewer_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    reviewed_user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 0 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Settlements Table
CREATE TABLE IF NOT EXISTS settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(50) NOT NULL, -- 'cash', 'telebirr_transfer', 'cbe_transfer', 'bank_transfer'
    status VARCHAR(30) NOT NULL DEFAULT 'pending', -- 'pending', 'reported', 'confirmed', 'disputed', 'resolved'
    confirmed_by TEXT REFERENCES "user"(id) ON DELETE RESTRICT, -- Preserves audit trail
    confirmed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_settlement_status CHECK (
        status IN (
            'pending', 'reported', 'confirmed', 
            'disputed', 'resolved'
        )
    )
);

-- Disputes Table
CREATE TABLE IF NOT EXISTS disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    created_by TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    reason VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'opened', -- 'opened', 'under_review', 'resolved', 'dismissed'
    resolution TEXT,
    resolved_by TEXT REFERENCES "user"(id) ON DELETE RESTRICT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Messages Table
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    receiver_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- e.g. 'BOOKING_ASSIGNED', 'KYC_APPROVED'
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT REFERENCES "user"(id) ON DELETE RESTRICT, -- Preserves accountability
    action VARCHAR(100) NOT NULL, -- e.g. 'APPROVE_KYC', 'ASSIGN_BOOKING'
    entity_type VARCHAR(50) NOT NULL, -- 'kyc_applications', 'bookings', 'users'
    entity_id VARCHAR(100) NOT NULL,
    previous_value TEXT,
    new_value TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add artisan hourly_rate for automatic settlement calculation
ALTER TABLE artisans
ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10, 2) NOT NULL DEFAULT 300.00 CHECK (hourly_rate > 0);

-- Add optional service base coordinates to artisans for PostGIS distance sorting
ALTER TABLE artisans
ADD COLUMN IF NOT EXISTS latitude DECIMAL(9, 6) CHECK (latitude BETWEEN -90 AND 90),
ADD COLUMN IF NOT EXISTS longitude DECIMAL(9, 6) CHECK (longitude BETWEEN -180 AND 180);

-- Spatial expression indexes for PostGIS geography distance queries
CREATE INDEX IF NOT EXISTS idx_artisans_geog
ON artisans USING GIST (
    (ST_SetSRID(ST_MakePoint(longitude::double precision, latitude::double precision), 4326)::geography)
)
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_addresses_geog
ON addresses USING GIST (
    (ST_SetSRID(ST_MakePoint(longitude::double precision, latitude::double precision), 4326)::geography)
)
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Track exact work duration on bookings
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

-- Allow payment_method to be NULL while settlement is 'pending' (set when artisan confirms)
ALTER TABLE settlements
ALTER COLUMN payment_method DROP NOT NULL;

-- Store labor vs. 10% platform fee breakdown on settlements
ALTER TABLE settlements
ADD COLUMN IF NOT EXISTS labor_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 CHECK (labor_amount >= 0),
ADD COLUMN IF NOT EXISTS platform_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00 CHECK (platform_fee >= 0);

-- Specific Services Table (sub-services under each category)
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    typical_rate_range VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (category_id, name)
);

-- Seed Specific Services per Category
INSERT INTO services (category_id, name, description, typical_rate_range)
SELECT c.id, s.name, s.description, s.typical_rate_range
FROM categories c
JOIN (VALUES
    ('electrical', 'Circuit Breaker & Distribution Panel Repair', 'Diagnose tripping breakers, replace faulty MCB units, and balance apartment phase loads.', '350-450 ETB/hr'),
    ('electrical', 'Outlet, Switch & Lighting Installation', 'Install grounded wall sockets, dimmer switches, ceiling fans, and LED fixtures.', '300-400 ETB/hr'),
    ('electrical', 'Inverter & Backup Changeover Setup', 'Connect manual or automatic changeover switches for residential backup power systems.', '450-600 ETB/hr'),
    ('plumbing', 'Sink & Drain Clearing', 'Unblock kitchen sinks, shower traps, and floor drains without damaging PVC joints.', '350-450 ETB/hr'),
    ('plumbing', 'Water Heater Installation & Repair', 'Mount electric geysers, replace heating elements, thermostats, and pressure valves.', '450-550 ETB/hr'),
    ('plumbing', 'Water Tank & Booster Pump Servicing', 'Fix float valves, seal rooftop tank fittings, and service residential pressure pumps.', '400-550 ETB/hr'),
    ('hvac', 'Split AC Cleaning & Filter Service', 'Deep coil wash, drain line flush, and airflow restoration for wall-mounted AC units.', '500-650 ETB/hr'),
    ('hvac', 'Refrigerant Check & Leak Sealing', 'Pressure-test copper lines, seal flare fittings, and restore cooling efficiency.', '550-700 ETB/hr'),
    ('hvac', 'Kitchen & Bath Exhaust Installation', 'Mount range hood ducts and quiet bathroom extractor fans to reduce indoor moisture.', '450-600 ETB/hr'),
    ('carpentry', 'Door Alignment & Lock Replacement', 'Plane sticking wooden doors, reinforce hinges, and install deadbolts or smart locks.', '350-450 ETB/hr'),
    ('carpentry', 'Kitchen Cabinet & Drawer Repair', 'Replace soft-close hinges, drawer runners, and moisture-damaged cabinet panels.', '350-480 ETB/hr'),
    ('carpentry', 'Custom Shelving & Wardrobe Fitting', 'Measure, anchor, and finish wall-mounted bookshelves, closets, and TV consoles.', '400-600 ETB/hr'),
    ('painting', 'Interior Room & Apartment Repainting', 'Mask trim and floors, patch hairline plaster cracks, and apply two smooth finish coats.', '300-450 ETB/hr'),
    ('painting', 'Damp-Seal & Anti-Mold Priming', 'Scrape peeling paint, treat rainy-season damp patches, and seal before topcoating.', '350-480 ETB/hr'),
    ('painting', 'Metal Gate & Window Frame Enamel', 'Wire-brush surface rust, apply anti-corrosive primer, and finish with weather enamel.', '320-420 ETB/hr'),
    ('cleaning', 'Deep Apartment & Villa Cleaning', 'Kitchen degreasing, bathroom descaling, window tracks, and hard-floor scrubbing.', '280-380 ETB/hr'),
    ('cleaning', 'Post-Renovation Dust & Paint Cleanup', 'Remove fine gypsum dust, adhesive residue, and paint splatters after remodeling.', '320-420 ETB/hr'),
    ('cleaning', 'Water Tank Scrubbing & Sanitation', 'Drain, scrub sediment, and sanitize residential polyethylene or concrete water tanks.', '350-450 ETB/hr')
) AS s(category_slug, name, description, typical_rate_range)
ON c.slug = s.category_slug
ON CONFLICT (category_id, name) DO NOTHING;
