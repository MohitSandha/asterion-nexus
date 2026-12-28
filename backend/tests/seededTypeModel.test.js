
import { test, after } from "node:test";
import assert from "node:assert/strict";

import db from "../database/connection.js";

import {
    IdentityMapper,
    ProjectMapper,
    KnowledgeMapper,
    CollaborationMapper,
    SpecialistMapper,
    InspectionMapper,
    GovernanceMapper,
    ReportingMapper
} from "../mappers/index.js";

const mappings = [

    ["persons", IdentityMapper.toPerson],
    ["user_accounts", IdentityMapper.toUserAccount],

    ["projects", ProjectMapper.toProject],
    ["project_memberships", ProjectMapper.toMembership],

    ["knowledge_resources", KnowledgeMapper.toResource],
    ["document_versions", KnowledgeMapper.toVersion],
    ["review_decisions", KnowledgeMapper.toReview],
    ["project_resources", KnowledgeMapper.toProjectResource],
    ["resource_restrictions", KnowledgeMapper.toRestriction],

    ["project_decisions", CollaborationMapper.toDecision],

    ["specialist_profiles", SpecialistMapper.toProfile],
    ["certifications", SpecialistMapper.toCertification],
    ["specialist_reservations", SpecialistMapper.toReservation],
    ["client_acceptances", SpecialistMapper.toAcceptance],

    ["inspection_records", InspectionMapper.toInspection],
    ["inspection_revisions", InspectionMapper.toRevision],
    ["client_signatures", InspectionMapper.toSignature],
    ["sync_submissions", InspectionMapper.toSubmission],

    ["access_policies", GovernanceMapper.toPolicy],
    ["authority_statements", GovernanceMapper.toAuthority],

    ["management_reports", ReportingMapper.toReport],
    ["report_metrics", ReportingMapper.toMetric],
    ["audit_logs", ReportingMapper.toAuditLog]
];

const populatedTables = new Set([
    "persons",
    "user_accounts",
    "projects",
    "project_memberships",
    "knowledge_resources",
    "document_versions",
    "review_decisions",
    "project_resources",
    "project_decisions",
    "specialist_profiles",
    "certifications",
    "specialist_reservations",
    "client_acceptances",
    "inspection_records",
    "inspection_revisions"
]);

for (const [table, mapper] of mappings) {

    test(`${table}: validate persistent records`, () => {

        // Table names come from the fixed mapping list.
        const rows = db.prepare(
            `SELECT * FROM ${table}`
        ).all();

        if (populatedTables.has(table)) {
            assert.ok(
                rows.length > 0,
                `${table} should contain seeded records`
            );
        }

        for (const row of rows) {

            const model = mapper(row);

            assert.ok(model !== null);
            assert.equal(typeof model.toJSON, "function");
        }

        console.log(
            `${table}: ${rows.length} records validated`
        );
    });
}

test("All persistent tables have mapping definitions", () => {

    const tables = db.prepare(`
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        AND name NOT LIKE 'sqlite_%'
    `).all();

    const actual = tables.map(row => row.name).sort();

    const expected = mappings
        .map(([table]) => table)
        .sort();

    assert.deepEqual(actual, expected);
});

test("SQLite database integrity is valid", () => {

    assert.equal(
        db.pragma("integrity_check", { simple: true }),
        "ok"
    );
});

test("No foreign key violations exist", () => {

    assert.deepEqual(
        db.pragma("foreign_key_check"),
        []
    );
});

after(() => {
    db.close();
});
