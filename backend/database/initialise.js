
import fs from "node:fs";
import db from "./connection.js";

export function initialiseDatabase() {
    try {
        const schema = fs.readFileSync(
            new URL("./schema.sql", import.meta.url),
            "utf8"
        );

        const initialise = db.transaction(() => {
            db.exec(schema);
        });

        initialise();

        console.log("Database initialised successfully");

        const tables = db.prepare(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
              AND name NOT LIKE 'sqlite_%'
            ORDER BY name
        `).all();

        console.log(`Total database tables: ${tables.length}`);

    } catch (error) {
        console.error(
            "Database initialisation failed:",
            error.message
        );

        throw error;
    }
}
