-- Enable useful extensions for OmniStock
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Create read-only user for reporting
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'omnistock_readonly') THEN
        CREATE ROLE omnistock_readonly WITH LOGIN PASSWORD 'readonly_password';
    END IF;
END
$$;

-- Grant read-only access to all tables in public schema
GRANT USAGE ON SCHEMA public TO omnistock_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO omnistock_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO omnistock_readonly;

-- Create indexes for better query performance (these will be created by Drizzle migrations)
-- But we can add some additional ones here if needed