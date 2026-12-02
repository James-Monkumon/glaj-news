CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(120) NOT NULL,
 email VARCHAR(255) NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role VARCHAR(20) NOT NULL DEFAULT 'editor' CHECK (role IN ('admin','editor')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS posts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), legacy_id TEXT UNIQUE,
 title VARCHAR(180) NOT NULL, content TEXT NOT NULL, image_url TEXT NOT NULL,
 file_type VARCHAR(20) NOT NULL CHECK(file_type IN ('image','video')),
 category VARCHAR(60) NOT NULL, blog_type VARCHAR(40) NOT NULL DEFAULT 'Normal',
 publish_by VARCHAR(120) NOT NULL, blog_id VARCHAR(80),
 is_eye_witness BOOLEAN NOT NULL DEFAULT FALSE, is_active BOOLEAN NOT NULL DEFAULT TRUE,
 is_approved BOOLEAN NOT NULL DEFAULT TRUE, views INTEGER NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS posts_public_feed_idx ON posts(is_active,is_approved,created_at DESC);
CREATE INDEX IF NOT EXISTS posts_category_idx ON posts(category,created_at DESC);
CREATE TABLE IF NOT EXISTS contact_messages (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(120) NOT NULL,
 email VARCHAR(255) NOT NULL, subject VARCHAR(180), message TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
