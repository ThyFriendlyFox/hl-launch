import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
let db = null;
export function getDb() {
    if (!db) {
        throw new Error('Database not initialized');
    }
    return db;
}
export async function initializeDatabase() {
    const url = process.env.DATABASE_URL || './data/hl-launch.db';
    const fullPath = resolve(process.cwd(), url);
    mkdirSync(dirname(fullPath), { recursive: true });
    db = new Database(fullPath);
    db.pragma('journal_mode = WAL');
    db.exec(`
    CREATE TABLE IF NOT EXISTS launches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      product_type TEXT NOT NULL,
      target_date TEXT,
      integrations_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY,
      launch_id TEXT NOT NULL,
      title TEXT NOT NULL,
      phase TEXT NOT NULL,
      required INTEGER NOT NULL,
      integration TEXT,
      status TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (launch_id) REFERENCES launches(id)
    );
  `);
}
