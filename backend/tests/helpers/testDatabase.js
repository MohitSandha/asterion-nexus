
import Database from "better-sqlite3";
import fs from "node:fs";
import { createHash } from "node:crypto";

export function createTestDatabase() {

    const db = new Database(":memory:");

    db.pragma("foreign_keys = ON");

    const schema = fs.readFileSync(
        new URL(
            "../../database/schema.sql",
            import.meta.url
        ),
        "utf8"
    );

    db.exec(schema);

    const seed = db.transaction(() => {

        // Persons

        const insertPerson = db.prepare(`
            INSERT INTO persons (
                person_id, name, role
            )
            VALUES (?, ?, ?)
        `);

        insertPerson.run(
            "person-1", "Test Manager", "project_manager"
        );

        insertPerson.run(
            "person-2", "Test Specialist", "specialist"
        );

        insertPerson.run(
            "person-3", "Test Engineer", "field_engineer"
        );

        insertPerson.run(
            "person-4", "Test Client", "client_representative"
        );

        // Project

        db.prepare(`
            INSERT INTO projects (
                project_id, name
            )
            VALUES (?, ?)
        `).run("project-1", "Test Engineering Project");

        // Project membership

        db.prepare(`
            INSERT INTO project_memberships (
                membership_id,
                person_id,
                project_id,
                role
            )
            VALUES (?, ?, ?, ?)
        `).run(
            "membership-1",
            "person-1",
            "project-1",
            "project_manager"
        );

        // Specialist

        db.prepare(`
            INSERT INTO specialist_profiles (
                specialist_id,
                person_id,
                expertise
            )
            VALUES (?, ?, ?)
        `).run(
            "specialist-1",
            "person-2",
            "Structural Engineering"
        );

        // Knowledge resource

        db.prepare(`
            INSERT INTO knowledge_resources (
                resource_id, title, owner_id
            )
            VALUES (?, ?, ?)
        `).run(
            "resource-1",
            "Test Engineering Guidelines",
            "person-1"
        );

        // Inspection record

        db.prepare(`
            INSERT INTO inspection_records (
                inspection_id,
                project_id,
                inspector_id,
                title
            )
            VALUES (?, ?, ?, ?)
        `).run(
            "inspection-1",
            "project-1",
            "person-3",
            "Test Inspection"
        );

    });

    seed();

    return db;
}

export function hashContent(content) {
    return createHash("sha256")
        .update(content)
        .digest("hex");
}
