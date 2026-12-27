
import db from "./connection.js";
import { initialiseDatabase } from "./initialise.js";
import { randomUUID, createHash } from "node:crypto";
import bcrypt from "bcryptjs";

// Generate a unique identifier
const uuid = () => randomUUID();

// Generate a SHA-256 content hash
const hash = (content) => {
    return createHash("sha256")
        .update(content)
        .digest("hex");
};

// Reusable insert helper
function insert(table, data) {
    const columns = Object.keys(data);
    const placeholders = columns.map(() => "?");

    const statement = db.prepare(`
        INSERT INTO ${table} (${columns.join(", ")})
        VALUES (${placeholders.join(", ")})
    `);

    statement.run(...Object.values(data));
}


const seedDatabase = db.transaction(() => {

    // Prevent accidental duplicate seeding
    const existing = db.prepare(`
        SELECT COUNT(*) AS count FROM persons
    `).get();

    if (existing.count > 0) {
        console.log("Database already contains users. Seeding skipped.");
        return;
    }

    // =====================================
    // 1. PERSONS AND USER ACCOUNTS
    // =====================================

    const users = [
        {
            person_id: uuid(),
            name: "James Wilson",
            role: "project_manager",
            email: "james@nexus.example"
        },
        {
            person_id: uuid(),
            name: "Sarah Mitchell",
            role: "field_engineer",
            email: "sarah@nexus.example"
        },
        {
            person_id: uuid(),
            name: "Daniel Brown",
            role: "specialist",
            email: "daniel@nexus.example"
        },
        {
            person_id: uuid(),
            name: "Emily Taylor",
            role: "specialist",
            email: "emily@nexus.example"
        },
        {
            person_id: uuid(),
            name: "David Clark",
            role: "specialist",
            email: "david@nexus.example"
        },
        {
            person_id: uuid(),
            name: "Olivia Thomas",
            role: "knowledge_reviewer",
            email: "olivia@nexus.example"
        },
        {
            person_id: uuid(),
            name: "Michael Evans",
            role: "client_representative",
            email: "michael@nexus.example"
        },
        {
            person_id: uuid(),
            name: "Sophie Roberts",
            role: "administrator",
            email: "sophie@nexus.example"
        }
    ];

    const passwordHash = bcrypt.hashSync(
        "NexusDemo2027!",
        12
    );

    for (const user of users) {
        insert("persons", {
            person_id: user.person_id,
            name: user.name,
            role: user.role
        });

        insert("user_accounts", {
            account_id: uuid(),
            person_id: user.person_id,
            email: user.email,
            password_hash: passwordHash
        });
    }

    console.log("Persons and user accounts created");


    // =====================================
    // 2. PROJECTS
    // =====================================

    const projects = [
        {
            project_id: uuid(),
            name: "London Bridge Structural Assessment",
            description: "Structural assessment and safety inspection",
            status: "active"
        },
        {
            project_id: uuid(),
            name: "Manchester Rail Infrastructure",
            description: "Railway infrastructure modernisation",
            status: "active"
        },
        {
            project_id: uuid(),
            name: "Birmingham Energy Development",
            description: "Renewable energy infrastructure project",
            status: "active"
        }
    ];

    for (const project of projects) {
        insert("projects", project);
    }

    // =====================================
    // 3. PROJECT MEMBERSHIPS
    // =====================================

    const memberships = [
        [0, 0, "project_manager"],
        [1, 0, "field_engineer"],
        [2, 0, "specialist"],
        [6, 0, "client_representative"],

        [0, 1, "project_manager"],
        [3, 1, "specialist"],
        [1, 1, "field_engineer"],

        [0, 2, "project_manager"],
        [4, 2, "specialist"],
        [6, 2, "client_representative"]
    ];

    for (const [user, project, role] of memberships) {
        insert("project_memberships", {
            membership_id: uuid(),
            person_id: users[user].person_id,
            project_id: projects[project].project_id,
            role
        });
    }

    console.log("Projects and memberships created");



    // =====================================
    // 4. KNOWLEDGE RESOURCES
    // =====================================

    const resources = [
        {
            resource_id: uuid(),
            title: "Structural Inspection Guidelines",
            description: "Engineering inspection procedures",
            classification: "internal"
        },
        {
            resource_id: uuid(),
            title: "Railway Safety Standards",
            description: "Safety requirements for railway projects",
            classification: "internal"
        },
        {
            resource_id: uuid(),
            title: "Client Engineering Specifications",
            description: "Confidential client requirements",
            classification: "confidential"
        },
        {
            resource_id: uuid(),
            title: "Environmental Assessment Guide",
            description: "Environmental assessment procedures",
            classification: "internal"
        }
    ];

    for (const resource of resources) {
        insert("knowledge_resources", {
            ...resource,
            owner_id: users[5].person_id
        });
    }

    // =====================================
    // 5. DOCUMENT VERSIONS
    // =====================================

    const versions = [
        [0, 1, "Initial structural inspection guidance"],
        [0, 2, "Updated structural inspection guidance"],
        [1, 1, "Railway safety requirements"],
        [2, 1, "Confidential client specifications"],
        [3, 1, "Environmental assessment procedures"]
    ];

    const versionIds = [];

    for (const [resource, number, content] of versions) {

        const versionId = uuid();
        versionIds.push(versionId);

        insert("document_versions", {
            version_id: versionId,
            resource_id: resources[resource].resource_id,
            version_number: number,
            content,
            content_hash: hash(content),
            status: "draft",
            created_by: users[5].person_id
        });
    }

    // =====================================
    // 6. DOCUMENT REVIEWS
    // =====================================

    for (const index of [0, 2, 4]) {

        insert("review_decisions", {
            review_id: uuid(),
            version_id: versionIds[index],
            reviewer_id: users[5].person_id,
            decision: "approved",
            comments: "Reviewed for demonstration purposes"
        });

        db.prepare(`
            UPDATE document_versions
            SET status = 'published',
                published_at = ?
            WHERE version_id = ?
        `).run(
            new Date().toISOString(),
            versionIds[index]
        );
    }

    // =====================================
    // 7. PROJECT RESOURCES
    // =====================================

    const resourceLinks = [
        [0, 0],
        [0, 2],
        [1, 1],
        [2, 3]
    ];

    for (const [project, resource] of resourceLinks) {
        insert("project_resources", {
            project_id: projects[project].project_id,
            resource_id: resources[resource].resource_id
        });
    }

    console.log("Knowledge resources and versions created");


    // =====================================
    // 8. PROJECT DECISIONS
    // =====================================

    const decisions = [
        "Approve structural inspection schedule",
        "Proceed with railway safety assessment",
        "Approve environmental feasibility study"
    ];

    decisions.forEach((description, index) => {
        insert("project_decisions", {
            decision_id: uuid(),
            project_id: projects[index].project_id,
            description,
            recorded_by: users[0].person_id,
            status: "approved"
        });
    });

    console.log("Project decisions created");


    // =====================================
    // 9. SPECIALIST PROFILES
    // =====================================

    const specialists = [
        {
            specialist_id: uuid(),
            person_id: users[2].person_id,
            expertise: "Structural Engineering",
            experience_years: 8
        },
        {
            specialist_id: uuid(),
            person_id: users[3].person_id,
            expertise: "Railway Engineering",
            experience_years: 6
        },
        {
            specialist_id: uuid(),
            person_id: users[4].person_id,
            expertise: "Environmental Engineering",
            experience_years: 10
        }
    ];

    specialists.forEach(specialist => {
        insert("specialist_profiles", specialist);
    });

    // =====================================
    // 10. CERTIFICATIONS
    // =====================================

    const certifications = [
        [0, "Structural Engineering Certificate",
            "2025-01-01", "2028-12-31"],

        [0, "Site Safety Certificate",
            "2025-06-01", "2028-06-01"],

        [1, "Railway Engineering Certificate",
            "2025-01-01", "2028-12-31"],

        [2, "Environmental Assessment Certificate",
            "2023-01-01", "2026-06-30"]
    ];

    for (const [specialist, name, issued, expiry] of certifications) {

        insert("certifications", {
            certification_id: uuid(),
            specialist_id: specialists[specialist].specialist_id,
            name,
            issued_date: issued,
            expiry_date: expiry,
            issuing_body: "Demo Engineering Authority"
        });
    }

    console.log("Specialists and certifications created");


    // =====================================
    // 11. SPECIALIST RESERVATIONS
    // =====================================

    const reservations = [
        {
            reservation_id: uuid(),
            specialist_id: specialists[0].specialist_id,
            project_id: projects[0].project_id,
            requested_by: users[0].person_id,
            start_time: "2027-01-04T09:00:00.000Z",
            end_time: "2027-01-04T13:00:00.000Z",
            status: "pending",
            requires_acceptance: 1
        },
        {
            reservation_id: uuid(),
            specialist_id: specialists[1].specialist_id,
            project_id: projects[1].project_id,
            requested_by: users[0].person_id,
            start_time: "2027-01-05T09:00:00.000Z",
            end_time: "2027-01-05T17:00:00.000Z",
            status: "pending"
        },
        {
            reservation_id: uuid(),
            specialist_id: specialists[2].specialist_id,
            project_id: projects[2].project_id,
            requested_by: users[0].person_id,
            start_time: "2027-01-06T09:00:00.000Z",
            end_time: "2027-01-06T12:00:00.000Z",
            status: "rejected"
        }
    ];

    reservations.forEach(reservation => {
        insert("specialist_reservations", reservation);
    });

    // =====================================
    // 12. CLIENT ACCEPTANCE
    // =====================================

    insert("client_acceptances", {
        acceptance_id: uuid(),
        reservation_id: reservations[0].reservation_id,
        specialist_id: specialists[0].specialist_id,
        reservation_revision: 1,
        client_id: users[6].person_id,
        decision: "accepted",
        comments: "Specialist approved by client"
    });

    db.prepare(`
        UPDATE specialist_reservations
        SET status = 'confirmed'
        WHERE reservation_id = ?
    `).run(reservations[0].reservation_id);

    console.log("Reservations and client acceptance created");


    // =====================================
    // 13. INSPECTION RECORDS
    // =====================================

    const inspections = [
        {
            inspection_id: uuid(),
            project_id: projects[0].project_id,
            inspector_id: users[1].person_id,
            title: "Bridge Structural Inspection",
            status: "submitted"
        },
        {
            inspection_id: uuid(),
            project_id: projects[1].project_id,
            inspector_id: users[1].person_id,
            title: "Railway Track Inspection",
            status: "draft"
        }
    ];

    inspections.forEach(inspection => {
        insert("inspection_records", inspection);
    });

    // =====================================
    // 14. INSPECTION REVISIONS
    // =====================================

    const revisionId = uuid();

    const revisions = [
        {
            revision_id: revisionId,
            inspection_id: inspections[0].inspection_id,
            revision_number: 1,
            content: "Initial structural inspection findings"
        },
        {
            revision_id: uuid(),
            inspection_id: inspections[0].inspection_id,
            revision_number: 2,
            parent_revision_id: revisionId,
            content: "Updated findings following further assessment"
        },
        {
            revision_id: uuid(),
            inspection_id: inspections[1].inspection_id,
            revision_number: 1,
            content: "Initial railway track observations"
        }
    ];

    for (const revision of revisions) {
        insert("inspection_revisions", {
            ...revision,
            content_hash: hash(revision.content),
            created_by: users[1].person_id
        });
    }

    console.log("Inspection records and revisions created");

    console.log("Database seeding completed successfully");

});


try {

    initialiseDatabase();

    seedDatabase.immediate();

} catch (error) {

    console.error("Database seeding failed:", error.message);

    process.exitCode = 1;

} finally {

    db.close();

}
