import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");
const DB_PATH = process.env.WANDERLY_DB_PATH || join(DATA_DIR, "wanderly.db");

mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS countries (
    id            TEXT PRIMARY KEY,   -- ISO alpha-3, e.g. ARE
    code          TEXT NOT NULL,      -- ISO alpha-2, lowercase, e.g. ae
    name          TEXT NOT NULL,
    official_name TEXT,
    capital       TEXT,
    region        TEXT,
    subregion     TEXT,
    population    INTEGER,
    currency      TEXT,
    languages     TEXT,               -- JSON array of names
    flag          TEXT,               -- emoji
    flag_url      TEXT,
    search_text   TEXT                -- normalized text used for search
  );

  CREATE TABLE IF NOT EXISTS destinations (
    id               TEXT PRIMARY KEY, -- slug, e.g. dubai
    name             TEXT NOT NULL,
    country_id       TEXT NOT NULL,
    lat              REAL NOT NULL,
    lon              REAL NOT NULL,
    airport          TEXT,             -- nearest major airport (IATA)
    tags             TEXT NOT NULL,    -- JSON array: beach, city, culture...
    best_months      TEXT NOT NULL,    -- JSON array of month numbers 1-12
    budget           INTEGER NOT NULL, -- 1 = $, 2 = $$, 3 = $$$
    blurb            TEXT,
    aliases          TEXT,             -- JSON array of other names
    wiki_title       TEXT,
    popularity       INTEGER NOT NULL, -- lower is more popular
    search_text      TEXT,
    image_url        TEXT,
    wiki_url         TEXT,
    image_checked_at INTEGER
  );

  CREATE INDEX IF NOT EXISTS destinations_country ON destinations(country_id);

  CREATE TABLE IF NOT EXISTS api_cache (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL,
    expires_at INTEGER              -- epoch ms, NULL = never expires
  );

  CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT
  );
`);

/* ---------- Small helpers ---------- */

export function normalizeText(...values) {
  return values
    .flat()
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function getMeta(key) {
  return db.prepare("SELECT value FROM meta WHERE key = ?").get(key)?.value;
}

export function setMeta(key, value) {
  db.prepare(
    "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, String(value));
}

export function transaction(work) {
  db.exec("BEGIN");

  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/* ---------- API response cache ---------- */

export function cacheGet(key) {
  const row = db
    .prepare("SELECT value, expires_at FROM api_cache WHERE key = ?")
    .get(key);

  if (!row) return undefined;

  if (row.expires_at != null && row.expires_at < Date.now()) {
    db.prepare("DELETE FROM api_cache WHERE key = ?").run(key);
    return undefined;
  }

  return JSON.parse(row.value);
}

export function cacheSet(key, value, ttlMs) {
  db.prepare(
    `INSERT INTO api_cache (key, value, expires_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, expires_at = excluded.expires_at`,
  ).run(key, JSON.stringify(value), ttlMs == null ? null : Date.now() + ttlMs);
}

export function pruneCache() {
  db.prepare("DELETE FROM api_cache WHERE expires_at IS NOT NULL AND expires_at < ?").run(
    Date.now(),
  );
}
