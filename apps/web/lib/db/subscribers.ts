// Subscriber database for the newsletter flow (Phase 26 Week 1 P1).
//
// Single-file sqlite store at apps/web/data/subscribers.db. Tracks:
//   - email + source page
//   - confirmation state (double opt-in)
//   - send history (so we can de-dupe and respect unsubscribes)
//
// The API route /api/subscribe owns the writes. This module is the
// only place that opens the connection.

import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "subscribers.db");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

let _db: Database.Database | null = null;

export function getSubscribersDb(): Database.Database {
  if (_db) return _db;
  ensureDir();
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscribers (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      email           TEXT NOT NULL UNIQUE,
      source          TEXT NOT NULL DEFAULT 'unknown',
      confirm_token   TEXT,
      confirmed_at    TEXT,
      unsubscribed_at TEXT,
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      sent_count      INTEGER NOT NULL DEFAULT 0,
      last_sent_at    TEXT,
      referrer        TEXT,
      user_agent      TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers(email);
    CREATE INDEX IF NOT EXISTS idx_subscribers_confirmed ON subscribers(confirmed_at);
    CREATE INDEX IF NOT EXISTS idx_subscribers_unsubscribed ON subscribers(unsubscribed_at);
  `);
  _db = db;
  return db;
}

export interface SubscriberRow {
  id: number;
  email: string;
  source: string;
  confirmed_at: string | null;
  unsubscribed_at: string | null;
  created_at: string;
  sent_count: number;
}

export interface SubscriberStats {
  total: number;
  confirmed: number;
  unsubscribed: number;
  netActive: number;
  sentLast30d: number;
}
