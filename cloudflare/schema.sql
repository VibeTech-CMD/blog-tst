-- Schema Cloudflare D1 (SQLite) — Portal blog-tst
-- Executar com: wrangler d1 execute blog-tst-db --file=cloudflare/schema.sql

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  category_id TEXT NOT NULL,
  category_label TEXT NOT NULL,
  post_format TEXT DEFAULT 'Artigo Técnico',
  badge TEXT,
  image_url TEXT,
  image_caption TEXT,
  video_url TEXT,
  summary_json TEXT,
  practical_tip TEXT,
  content_html TEXT NOT NULL,
  scheduled_for TEXT,
  featured INTEGER DEFAULT 0,
  published_date TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  about_headline TEXT,
  bio TEXT,
  history TEXT,
  short_bio TEXT,
  avatar_url TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT UNIQUE NOT NULL,
  source TEXT DEFAULT 'newsletter',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
