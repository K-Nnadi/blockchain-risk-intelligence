-- Optional bootstrap for local PostgreSQL (extensions, roles).
-- Schema is managed by TypeORM migrations in production.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
