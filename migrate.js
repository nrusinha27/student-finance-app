const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'finance.db');
const db = new Database(dbPath);

try {
  db.exec(`
    ALTER TABLE transactions ADD COLUMN tags TEXT;
    ALTER TABLE transactions ADD COLUMN is_split BOOLEAN NOT NULL DEFAULT 0;
    ALTER TABLE transactions ADD COLUMN split_with TEXT;
    ALTER TABLE transactions ADD COLUMN split_amount REAL;
    ALTER TABLE transactions ADD COLUMN split_settled BOOLEAN NOT NULL DEFAULT 0;
  `);
  console.log("Migration successful");
} catch (e) {
  if (e.message.includes('duplicate column name')) {
    console.log("Migration already applied");
  } else {
    console.error("Migration failed:", e);
  }
}
