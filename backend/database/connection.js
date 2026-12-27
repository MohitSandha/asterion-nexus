
import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";

// Database file location
const dbPath = fileURLToPath(
    new URL("./asterion_nexus.db", import.meta.url)
);

// Establish database connection
const db = new Database(dbPath);

// Enable foreign key constraints
db.pragma("foreign_keys = ON");

// Enable Write-Ahead Logging
db.pragma("journal_mode = WAL");

console.log("SQLite database connected successfully");

export default db;
