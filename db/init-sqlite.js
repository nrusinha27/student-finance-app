const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const dbPath = path.join(process.cwd(), "finance.db");
const db = new Database(dbPath);

console.log("Initializing SQLite database at:", dbPath);

// Create tables
const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
db.exec(schemaSql);
console.log("Schema applied.");

// Seed grants
const seedSql = fs.readFileSync(path.join(__dirname, "seed_grants.sql"), "utf-8");
db.exec(seedSql);
console.log("Grants seeded.");

console.log("Initialization complete!");
