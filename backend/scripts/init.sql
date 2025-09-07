-- Initial database setup for SuperSocial
-- This file is executed by Docker Compose on first run

-- Create database if it doesn't exist
-- (PostgreSQL Docker image will create the database specified in POSTGRES_DB)

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Enable row level security (for future use)
-- ALTER DATABASE supersocial SET row_security = on;