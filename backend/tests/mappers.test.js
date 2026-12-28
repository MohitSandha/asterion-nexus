
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";

import {
    BaseMapper,
    IdentityMapper,
    ProjectMapper,
    KnowledgeMapper,
    CollaborationMapper,
    SpecialistMapper,
    InspectionMapper,
    GovernanceMapper,
    ReportingMapper
} from "../mappers/index.js";

import Person from "../models/identity/Person.js";
import Project from "../models/projects/Project.js";

import DocumentVersion from
    "../models/knowledge/DocumentVersion.js";

import SpecialistReservation from
    "../models/specialists/SpecialistReservation.js";

const now = "2027-01-01T09:00:00.000Z";

const hash = content =>
    createHash("sha256").update(content).digest("hex");

// BaseMapper tests

test("Convert snake_case to camelCase", () => {

    assert.equal(
        BaseMapper.toCamelCase("person_id"),
        "personId"
    );
});

test("Convert camelCase to snake_case", () => {

    assert.equal(
        BaseMapper.toSnakeCase("personId"),
        "person_id"
    );
});

test("Convert SQLite integer 1 to true", () => {
    assert.equal(BaseMapper.toBoolean(1), true);
});

test("Convert SQLite integer 0 to false", () => {
    assert.equal(BaseMapper.toBoolean(0), false);
});

test("Reject invalid SQLite Boolean", () => {

    assert.throws(() => {
        BaseMapper.toBoolean(2);
    }, {
        code: "MAPPING_ERROR"
    });
});

test("Parse persistent JSON", () => {

    assert.deepEqual(
        BaseMapper.parseJSON('{"status":"approved"}'),
        { status: "approved" }
    );
});

test("Reject invalid persistent JSON", () => {

    assert.throws(() => {
        BaseMapper.parseJSON("invalid");
    }, {
        code: "MAPPING_ERROR"
    });
});

test("Preserve null database results", () => {

    assert.equal(
        IdentityMapper.toPerson(null),
        null
    );
});

test("Convert Boolean properties to SQLite integers", () => {

    assert.deepEqual(
        BaseMapper.toPersistence({
            isActive: true,
            isSigned: false
        }),
        {
            is_active: 1,
            is_signed: 0
        }
    );
});

// IdentityMapper tests

test("Map database person to Person instance", () => {

    const id = randomUUID();

    const person = IdentityMapper.toPerson({
        person_id: id,
        name: "James Wilson",
        role: "project_manager",
        created_at: now
    });

    assert.ok(person instanceof Person);
    assert.equal(person.personId, id);
});

test("Reject persistent person without identity", () => {

    assert.throws(() => {

        IdentityMapper.toPerson({
            name: "James Wilson",
            role: "project_manager",
            created_at: now
        });

    }, {
        code: "MAPPING_ERROR"
    });
});

test("Preserve person identity during round trip", () => {

    const row = {
        person_id: randomUUID(),
        name: "James Wilson",
        role: "project_manager",
        created_at: now
    };

    const person = IdentityMapper.toPerson(row);

    assert.deepEqual(
        IdentityMapper.personToPersistence(person),
        row
    );
});

test("Map account Boolean and preserve internal password hash", () => {

    const row = {
        account_id: randomUUID(),
        person_id: randomUUID(),
        email: "test@nexus.example",
        password_hash: "test-hash",
        is_active: 1,
        created_at: now
    };

    const account = IdentityMapper.toUserAccount(row);

    assert.equal(account.isActive, true);

    assert.equal(
        account.toJSON().passwordHash,
        undefined
    );

    assert.deepEqual(
        IdentityMapper.accountToPersistence(account),
        row
    );
});

// ProjectMapper tests

test("Map project into validated domain object", () => {

    const project = ProjectMapper.toProject({
        project_id: randomUUID(),
        name: "London Bridge",
        description: null,
        status: "active",
        created_at: now
    });

    assert.ok(project instanceof Project);
    assert.equal(project.isActive(), true);
});

test("Map inactive project membership", () => {

    const membership = ProjectMapper.toMembership({
        membership_id: randomUUID(),
        person_id: randomUUID(),
        project_id: randomUUID(),
        role: "field_engineer",
        joined_at: now,
        is_active: 0
    });

    assert.equal(membership.isActive, false);
});

// KnowledgeMapper tests

test("Map document version and verify integrity", () => {

    const content = "Structural inspection guidelines";

    const version = KnowledgeMapper.toVersion({
        version_id: randomUUID(),
        resource_id: randomUUID(),
        version_number: 1,
        content,
        content_hash: hash(content),
        status: "draft",
        created_by: randomUUID(),
        created_at: now,
        published_at: null
    });

    assert.ok(version instanceof DocumentVersion);
    assert.equal(version.verifyIntegrity(), true);
});

test("Reject corrupted persistent document content", () => {

    assert.throws(() => {

        KnowledgeMapper.toVersion({
            version_id: randomUUID(),
            resource_id: randomUUID(),
            version_number: 1,
            content: "Modified content",
            content_hash: hash("Original content"),
            status: "draft",
            created_by: randomUUID(),
            created_at: now,
            published_at: null
        });

    }, {
        code: "CONTENT_HASH_MISMATCH"
    });
});

test("Preserve document content whitespace", () => {

    const content = "  Inspection findings\n";

    const version = KnowledgeMapper.toVersion({
        version_id: randomUUID(),
        resource_id: randomUUID(),
        version_number: 1,
        content,
        content_hash: hash(content),
        status: "draft",
        created_by: randomUUID(),
        created_at: now,
        published_at: null
    });

    assert.equal(version.content, content);
});

// CollaborationMapper tests

test("Map approved project decision", () => {

    const decision = CollaborationMapper.toDecision({
        decision_id: randomUUID(),
        project_id: randomUUID(),
        description: "Approve inspection schedule",
        recorded_by: randomUUID(),
        status: "approved",
        created_at: now
    });

    assert.equal(decision.isApproved(), true);
});

// SpecialistMapper tests

test("Map reservation Boolean and revision number", () => {

    const reservation = SpecialistMapper.toReservation({
        reservation_id: randomUUID(),
        specialist_id: randomUUID(),
        project_id: randomUUID(),
        requested_by: randomUUID(),
        start_time: "2027-01-04T09:00:00.000Z",
        end_time: "2027-01-04T13:00:00.000Z",
        status: "pending",
        requires_acceptance: 1,
        revision_number: 2,
        created_at: now
    });

    assert.ok(
        reservation instanceof SpecialistReservation
    );

    assert.equal(reservation.requiresAcceptance, true);
    assert.equal(reservation.revisionNumber, 2);
});

// InspectionMapper tests

test("Map inspection record", () => {

    const inspection = InspectionMapper.toInspection({
        inspection_id: randomUUID(),
        project_id: randomUUID(),
        inspector_id: randomUUID(),
        title: "Structural inspection",
        status: "draft",
        created_at: now
    });

    assert.equal(inspection.status, "draft");
});

test("Map unsigned inspection revision", () => {

    const content = "Initial inspection findings";

    const revision = InspectionMapper.toRevision({
        revision_id: randomUUID(),
        inspection_id: randomUUID(),
        revision_number: 1,
        parent_revision_id: null,
        content,
        content_hash: hash(content),
        is_signed: 0,
        created_by: randomUUID(),
        created_at: now
    });

    assert.equal(revision.isSigned, false);
});

// GovernanceMapper tests

test("Map active access policy", () => {

    const policy = GovernanceMapper.toPolicy({
        policy_id: randomUUID(),
        person_id: randomUUID(),
        project_id: randomUUID(),
        resource_id: null,
        permission: "view_project",
        effect: "allow",
        is_active: 1,
        created_at: now
    });

    assert.equal(policy.isActive, true);
    assert.equal(policy.isAllow(), true);
});

// ReportingMapper tests

test("Map restricted report metric", () => {

    const metric = ReportingMapper.toMetric({
        metric_id: randomUUID(),
        report_id: randomUUID(),
        metric_name: "Active projects",
        metric_value: 3,
        disclosure_status: "restricted"
    });

    assert.equal(metric.isRestricted(), true);
});

test("Map audit details from JSON", () => {

    const audit = ReportingMapper.toAuditLog({
        audit_id: randomUUID(),
        person_id: randomUUID(),
        action: "create",
        entity_type: "project",
        entity_id: randomUUID(),
        details: '{"outcome":"success"}',
        created_at: now
    });

    assert.deepEqual(
        audit.details,
        { outcome: "success" }
    );
});

test("Preserve audit record during round trip", () => {

    const row = {
        audit_id: randomUUID(),
        person_id: null,
        action: "create",
        entity_type: "project",
        entity_id: randomUUID(),
        details: '{"outcome":"success"}',
        created_at: now
    };

    const audit = ReportingMapper.toAuditLog(row);

    assert.deepEqual(
        ReportingMapper.toPersistence(audit),
        row
    );
});
