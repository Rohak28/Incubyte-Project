import fs from 'fs';
import path from 'path';
import type { DatabaseSync } from 'node:sqlite';

const { DatabaseSync: SqliteDatabase } = require('node:sqlite') as typeof import('node:sqlite');

/**
 * Initializes a file-backed SQLite database and ensures all required tables exist.
 * Uses Node.js built-in `node:sqlite` (DatabaseSync) for zero native build dependencies.
 */
export function createDatabase(dbPath: string): DatabaseSync {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new SqliteDatabase(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      interests TEXT NOT NULL DEFAULT '[]',
      whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
      notify_upcoming INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL,
      date_time TEXT NOT NULL,
      ticket_price REAL NOT NULL CHECK (ticket_price >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      performers TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      event_id INTEGER NOT NULL,
      tickets INTEGER NOT NULL CHECK (tickets >= 1),
      total_price REAL NOT NULL CHECK (total_price >= 0),
      attendee_name TEXT NOT NULL DEFAULT '',
      attendee_phone TEXT NOT NULL DEFAULT '',
      booked_at TEXT NOT NULL DEFAULT (datetime('now')),
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );
  `);

  ensureColumns(db, 'users', [
    { name: 'phone', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'city', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'interests', definition: "TEXT NOT NULL DEFAULT '[]'" },
    { name: 'whatsapp_opt_in', definition: 'INTEGER NOT NULL DEFAULT 1' },
    { name: 'notify_upcoming', definition: 'INTEGER NOT NULL DEFAULT 1' },
  ]);

  ensureColumns(db, 'events', [
    { name: 'performers', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'description', definition: "TEXT NOT NULL DEFAULT ''" },
  ]);

  ensureColumns(db, 'bookings', [
    { name: 'attendee_name', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'attendee_phone', definition: "TEXT NOT NULL DEFAULT ''" },
  ]);

  return db;
}

function ensureColumns(
  db: DatabaseSync,
  table: string,
  columns: Array<{ name: string; definition: string }>
): void {
  const existingRows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  const existingNames = new Set(existingRows.map((col) => col.name));

  for (const col of columns) {
    if (!existingNames.has(col.name)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col.name} ${col.definition};`);
    }
  }
}
