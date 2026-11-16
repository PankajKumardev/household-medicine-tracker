const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "medicines.db");
const schemaPath = path.join(__dirname, "..", "database", "schema.sql");
const seedPath = path.join(__dirname, "..", "database", "seed.sql");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// SQLite ignores FOREIGN KEY rules unless this is turned on for the connection.
db.pragma("foreign_keys = ON");

db.exec(fs.readFileSync(schemaPath, "utf8"));

// Seed once. If the demo user already exists, keep whatever the user has saved.
const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get().count;

if (userCount === 0) {
  const seedSql = fs.readFileSync(seedPath, "utf8");
  const insertSeed = db.transaction(() => {
    db.exec(seedSql);
  });
  insertSeed();
}

module.exports = db;
