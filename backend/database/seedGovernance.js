 
import { randomUUID } from "node:crypto";
import db from "./connection.js";
import { initialiseDatabase } from "./initialise.js";

import {
    PersonRole as Role,
    Permission as P,
    AuthoritySource,
    AuthorityType,
    PolicyEffect
} from "../models/common/Enums.js";

initialiseDatabase();

// Demonstration role permissions
const view = [P.VIEW_PROJECT, P.VIEW_RESOURCE];

const permissions = new Map([

    [Role.ADMINISTRATOR, [
        P.VIEW_PROJECT,
        P.MANAGE_ACCESS
    ]],

    [Role.PROJECT_MANAGER, [
        ...view,
        P.MANAGE_MEMBERS,
        P.RECORD_DECISION,
        P.APPROVE_DECISION,
        P.RESERVE_SPECIALIST,
        P.VIEW_INSPECTION,
        P.VIEW_REPORT,
        P.GENERATE_REPORT
    ]],

    [Role.FIELD_ENGINEER, [
        ...view,
        P.EDIT_RESOURCE,
        P.VIEW_INSPECTION,
        P.EDIT_INSPECTION
    ]],

    [Role.SPECIALIST, [
        ...view,
        P.VIEW_INSPECTION
    ]],

    [Role.KNOWLEDGE_REVIEWER, [
        ...view,
        P.REVIEW_RESOURCE,
        P.PUBLISH_RESOURCE
    ]],

    [Role.CLIENT_REPRESENTATIVE, [
        ...view,
        P.VIEW_INSPECTION,
        P.ACCEPT_RESERVATION,
        P.SIGN_INSPECTION
    ]]
]);

const resourceActions = new Set([
    P.VIEW_RESOURCE,
    P.EDIT_RESOURCE,
    P.REVIEW_RESOURCE,
    P.PUBLISH_RESOURCE
]);

// Insert an authority statement.
const insertAuthority = db.prepare(`
    INSERT INTO authority_statements (
        authority_id,
        person_id,
        project_id,
        source,
        authority_type,
        authority_value,
        valid_from,
        valid_until
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

// Insert an access policy.
const insertPolicy = db.prepare(`
    INSERT INTO access_policies (
        policy_id,
        person_id,
        project_id,
        resource_id,
        permission,
        effect,
        is_active
    )
    VALUES (?, ?, ?, ?, ?, ?, 1)
`);

function addAuthority(
    personId,
    projectId,
    source,
    type,
    value
) {
    insertAuthority.run(
        randomUUID(),
        personId,
        projectId,
        source,
        type,
        value,
        new Date().toISOString(),
        null
    );
}

function addPolicy(
    personId,
    projectId,
    permission,
    resourceId = null
) {
    insertPolicy.run(
        randomUUID(),
        personId,
        projectId,
        resourceId,
        permission,
        PolicyEffect.ALLOW
    );
}

const seedGovernance = db.transaction(() => {

    // Prevent duplicate seeding or modification of existing policies.
    const policyCount = db.prepare(`
        SELECT COUNT(*) AS total
        FROM access_policies
    `).get().total;

    const authorityCount = db.prepare(`
        SELECT COUNT(*) AS total
        FROM authority_statements
    `).get().total;

    if (policyCount > 0 || authorityCount > 0) {
        console.log(
            "Governance data already exists. Seeding skipped."
        );
        return;
    }

    // Find existing active demonstration accounts.
    const people = db.prepare(`
        SELECT p.person_id, p.name, p.role, ua.email
        FROM persons p
        JOIN user_accounts ua
            ON ua.person_id = p.person_id
        WHERE ua.is_active = 1
        AND ua.email IN (
            'james@nexus.example',
            'sarah@nexus.example',
            'daniel@nexus.example',
            'emily@nexus.example',
            'david@nexus.example',
            'olivia@nexus.example',
            'michael@nexus.example',
            'sophie@nexus.example'
        )
    `).all();

    if (people.length !== 8) {
        throw new Error(
            "Expected eight active demonstration accounts."
        );
    }

    // Add Olivia to the London project for document reviews.
    const reviewer = people.find(
        person =>
            person.email === "olivia@nexus.example" &&
            person.role === Role.KNOWLEDGE_REVIEWER
    );

    const londonProject = db.prepare(`
        SELECT project_id
        FROM projects
        WHERE name = ?
        AND status = 'active'
    `).get("London Bridge Structural Assessment");

    if (!reviewer || !londonProject) {
        throw new Error(
            "Demo reviewer or London project not found."
        );
    }

    db.prepare(`
        INSERT INTO project_memberships (
            membership_id,
            person_id,
            project_id,
            role,
            is_active
        )
        VALUES (?, ?, ?, ?, 1)
        ON CONFLICT(person_id, project_id) DO NOTHING
    `).run(
        randomUUID(),
        reviewer.person_id,
        londonProject.project_id,
        Role.KNOWLEDGE_REVIEWER
    );

    for (const person of people) {

        console.log(`Configuring ${person.name}...`);

        // Simulated HR employment authority.
        addAuthority(
            person.person_id,
            null,
            AuthoritySource.HR,
            AuthorityType.EMPLOYMENT_STATUS,
            "active"
        );

        // Retrieve existing active project memberships.
        const memberships = db.prepare(`
            SELECT pm.project_id, pm.role
            FROM project_memberships pm
            JOIN projects p
                ON p.project_id = pm.project_id
            WHERE pm.person_id = ?
            AND pm.is_active = 1
            AND p.status = 'active'
        `).all(person.person_id);

        for (const membership of memberships) {

            const projectId = membership.project_id;

            // Do not grant access where roles disagree.
            if (membership.role !== person.role) {
                console.warn(
                    `Role mismatch for ${person.name}. Skipped.`
                );
                continue;
            }

            // Simulated project-system authority.
            addAuthority(
                person.person_id,
                projectId,
                AuthoritySource.PROJECT_SYSTEM,
                AuthorityType.PROJECT_ROLE,
                membership.role
            );

            // Simulated client-system authority.
            addAuthority(
                person.person_id,
                projectId,
                AuthoritySource.CLIENT_SYSTEM,
                AuthorityType.CLIENT_AUTHORISATION,
                "approved"
            );

            const allowedPermissions =
                permissions.get(membership.role) ?? [];

            // Retrieve non-confidential project resources.
            const resources = db.prepare(`
                SELECT kr.resource_id
                FROM knowledge_resources kr
                JOIN project_resources pr
                    ON pr.resource_id = kr.resource_id
                WHERE pr.project_id = ?
                AND kr.classification IN ('public', 'internal')
                AND NOT EXISTS (
                    SELECT 1
                    FROM resource_restrictions rr
                    WHERE rr.resource_id = kr.resource_id
                    AND rr.is_active = 1
                )
            `).all(projectId);

            for (const permission of allowedPermissions) {

                if (resourceActions.has(permission)) {

                    // Grant access to individual resources.
                    for (const resource of resources) {
                        addPolicy(
                            person.person_id,
                            projectId,
                            permission,
                            resource.resource_id
                        );
                    }

                } else {

                    // Grant project-level permission.
                    addPolicy(
                        person.person_id,
                        projectId,
                        permission
                    );
                }
            }
        }
    }

    console.log(
        "\nDemo governance data seeded successfully."
    );
});

try {

    seedGovernance.immediate();

    console.log("\nDatabase summary:");

    const tables = [
        "persons",
        "projects",
        "project_memberships",
        "access_policies",
        "authority_statements"
    ];

    for (const table of tables) {

        const result = db.prepare(`
            SELECT COUNT(*) AS total FROM ${table}
        `).get();

        console.log(`${table}: ${result.total}`);
    }

} catch (error) {

    console.error(
        "Governance seeding failed:",
        error.message
    );

    process.exitCode = 1;

} finally {

    db.close();
}
