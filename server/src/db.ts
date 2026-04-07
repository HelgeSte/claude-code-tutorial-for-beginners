import { createClient } from '@libsql/client';
import path from 'path';

const dbPath = path.join(__dirname, '..', '..', 'chores.db');
const url = `file:${dbPath}`;

export const db = createClient({ url });

export async function initDb(): Promise<void> {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS team_members (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      name  TEXT UNIQUE NOT NULL,
      color TEXT NOT NULL DEFAULT '#4f86f7'
    );

    CREATE TABLE IF NOT EXISTS chores (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      title               TEXT NOT NULL,
      color               TEXT NOT NULL DEFAULT '#4f86f7',
      assigned_to         INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
      recurrence          TEXT NOT NULL DEFAULT 'once',
      recurrence_interval INTEGER,
      start_date          TEXT NOT NULL,
      end_date            TEXT
    );

    CREATE TABLE IF NOT EXISTS completions (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      chore_id     INTEGER NOT NULL REFERENCES chores(id) ON DELETE CASCADE,
      due_date     TEXT NOT NULL,
      completed_by INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
      completed_at TEXT NOT NULL,
      UNIQUE(chore_id, due_date)
    );
  `);

  // Migration: add color column to team_members if it doesn't exist yet
  try {
    await db.execute(`ALTER TABLE team_members ADD COLUMN color TEXT NOT NULL DEFAULT '#4f86f7'`);
  } catch {
    // Column already exists — ignore
  }

  // Migration: add time column to chores if it doesn't exist yet
  try {
    await db.execute(`ALTER TABLE chores ADD COLUMN time TEXT NOT NULL DEFAULT '12:00'`);
  } catch {
    // Column already exists — ignore
  }
}
