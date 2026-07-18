import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dbPath = path.join(process.cwd(), "finance.db");
const schemaPath = path.join(process.cwd(), "db", "schema.sql");

declare global {
  // eslint-disable-next-line no-var
  var _sqliteDb: ReturnType<typeof Database> | undefined;
}

export const db = global._sqliteDb ?? new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON'); // Must be set per-connection — OFF by default in SQLite

// Auto-initialize schema on first run (idempotent — uses CREATE TABLE IF NOT EXISTS)
if (fs.existsSync(schemaPath)) {
  const schema = fs.readFileSync(schemaPath, "utf-8");
  db.exec(schema);
}

if (process.env.NODE_ENV !== "production") {
  global._sqliteDb = db;
}
