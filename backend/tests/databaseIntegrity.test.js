
import {
    test,
    beforeEach,
    afterEach
} from "node:test";

import assert from "node:assert/strict";

import {
    createTestDatabase,
    hashContent
} from "./helpers/testDatabase.js";

let db;

beforeEach(() => {
    db = createTestDatabase();
});

afterEach(() => {
    db.close();
});


test("Reject invalid foreign key reference", () => {

    assert.throws(() => {

        db.prepare(`
            INSERT INTO project_memberships (
                membership_id,
                person_id,
                project_id,
                role
            )
            VALUES (?, ?, ?, ?)
        `).run(
            "membership-2",
            "non-existent-person",
            "project-1",
            "specialist"
        );

    }, {
        code: "SQLITE_CONSTRAINT_FOREIGNKEY"
    });

});


test("Reject duplicate project membership", () => {

    assert.throws(() => {

        db.prepare(`
            INSERT INTO project_memberships (
                membership_id,
                person_id,
                project_id,
                role
            )
            VALUES (?, ?, ?, ?)
        `).run(
            "membership-2",
            "person-1",
            "project-1",
            "project_manager"
        );

    }, {
        code: "SQLITE_CONSTRAINT_UNIQUE"
    });

});


function createReservation(
    reservationId,
    startTime,
    endTime,
    status = "confirmed"
) {
    return db.prepare(`
        INSERT INTO specialist_reservations (
            reservation_id,
            specialist_id,
            project_id,
            requested_by,
            start_time,
            end_time,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        reservationId,
        "specialist-1",
        "project-1",
        "person-1",
        startTime,
        endTime,
        status
    );
}

test("Reject invalid reservation interval", () => {

    assert.throws(() => {

        createReservation(
            "reservation-1",
            "2027-01-04T15:00:00.000Z",
            "2027-01-04T09:00:00.000Z"
        );

    }, {
        code: "SQLITE_CONSTRAINT_CHECK"
    });

});

test("Reject overlapping confirmed reservations", () => {

    createReservation(
        "reservation-1",
        "2027-01-04T09:00:00.000Z",
        "2027-01-04T13:00:00.000Z"
    );

    assert.throws(() => {

        createReservation(
            "reservation-2",
            "2027-01-04T11:00:00.000Z",
            "2027-01-04T15:00:00.000Z"
        );

    }, /Specialist reservation overlaps/);

});

test("Allow adjacent reservations", () => {

    createReservation(
        "reservation-1",
        "2027-01-04T09:00:00.000Z",
        "2027-01-04T13:00:00.000Z"
    );

    assert.doesNotThrow(() => {

        createReservation(
            "reservation-2",
            "2027-01-04T13:00:00.000Z",
            "2027-01-04T17:00:00.000Z"
        );

    });

    const result = db.prepare(`
        SELECT COUNT(*) AS total
        FROM specialist_reservations
    `).get();

    assert.equal(result.total, 2);

});

test("Reject confirmation of overlapping reservation", () => {

    createReservation(
        "reservation-1",
        "2027-01-04T09:00:00.000Z",
        "2027-01-04T13:00:00.000Z"
    );

    createReservation(
        "reservation-2",
        "2027-01-04T11:00:00.000Z",
        "2027-01-04T15:00:00.000Z",
        "pending"
    );

    assert.throws(() => {

        db.prepare(`
            UPDATE specialist_reservations
            SET status = 'confirmed'
            WHERE reservation_id = ?
        `).run("reservation-2");

    }, /Specialist reservation overlaps/);

    const reservation = db.prepare(`
        SELECT status
        FROM specialist_reservations
        WHERE reservation_id = ?
    `).get("reservation-2");

    assert.equal(reservation.status, "pending");

});

function createPublishedDocument() {

    const content = "Original engineering guidelines";

    db.prepare(`
        INSERT INTO document_versions (
            version_id,
            resource_id,
            version_number,
            content,
            content_hash,
            status,
            created_by,
            published_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        "version-1",
        "resource-1",
        1,
        content,
        hashContent(content),
        "published",
        "person-1",
        "2027-01-01T09:00:00.000Z"
    );
}

test("Prevent modification of published documents", () => {

    createPublishedDocument();

    assert.throws(() => {

        db.prepare(`
            UPDATE document_versions
            SET content = ?
            WHERE version_id = ?
        `).run(
            "Modified engineering guidelines",
            "version-1"
        );

    }, /Published document versions cannot be modified/);

});

test("Prevent deletion of published documents", () => {

    createPublishedDocument();

    assert.throws(() => {

        db.prepare(`
            DELETE FROM document_versions
            WHERE version_id = ?
        `).run("version-1");

    }, /Published document versions cannot be deleted/);

});

function createSignedRevision() {

    const content = "Approved structural inspection";
    const contentHash = hashContent(content);

    const sign = db.transaction(() => {

        db.prepare(`
            INSERT INTO inspection_revisions (
                revision_id,
                inspection_id,
                revision_number,
                content,
                content_hash,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            "revision-1",
            "inspection-1",
            1,
            content,
            contentHash,
            "person-3"
        );

        db.prepare(`
            INSERT INTO client_signatures (
                signature_id,
                revision_id,
                client_id,
                signature_data,
                signed_content_hash
            )
            VALUES (?, ?, ?, ?, ?)
        `).run(
            "signature-1",
            "revision-1",
            "person-4",
            "Test signature",
            contentHash
        );

        db.prepare(`
            UPDATE inspection_revisions
            SET is_signed = 1
            WHERE revision_id = ?
        `).run("revision-1");

    });

    sign();
}

test("Prevent modification of signed inspection", () => {

    createSignedRevision();

    assert.throws(() => {

        db.prepare(`
            UPDATE inspection_revisions
            SET content = ?
            WHERE revision_id = ?
        `).run(
            "Modified inspection findings",
            "revision-1"
        );

    }, /Signed inspection revisions cannot be modified/);

});

test("Prevent deletion of signed inspection", () => {

    createSignedRevision();

    assert.throws(() => {

        db.prepare(`
            DELETE FROM inspection_revisions
            WHERE revision_id = ?
        `).run("revision-1");

    }, /Signed inspection revisions cannot be deleted/);

});

test("Prevent modification of client signature", () => {

    createSignedRevision();

    assert.throws(() => {

        db.prepare(`
            UPDATE client_signatures
            SET signature_data = ?
            WHERE signature_id = ?
        `).run(
            "Replacement signature",
            "signature-1"
        );

    }, /Signatures cannot be modified/);

});

test("Reject duplicate offline submission key", () => {

    const payload = JSON.stringify({
        content: "Offline inspection findings"
    });

    const statement = db.prepare(`
        INSERT INTO sync_submissions (
            submission_id,
            inspection_id,
            submitted_by,
            idempotency_key,
            payload,
            payload_hash
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    statement.run(
        "submission-1",
        "inspection-1",
        "person-3",
        "offline-key-001",
        payload,
        hashContent(payload)
    );

    assert.throws(() => {

        statement.run(
            "submission-2",
            "inspection-1",
            "person-3",
            "offline-key-001",
            payload,
            hashContent(payload)
        );

    }, {
        code: "SQLITE_CONSTRAINT_UNIQUE"
    });

});

test("Rollback transaction when an operation fails", () => {

    const transaction = db.transaction(() => {

        db.prepare(`
            INSERT INTO projects (
                project_id, name
            )
            VALUES (?, ?)
        `).run(
            "project-2",
            "Temporary Project"
        );

        // This operation deliberately fails

        db.prepare(`
            INSERT INTO project_memberships (
                membership_id,
                person_id,
                project_id,
                role
            )
            VALUES (?, ?, ?, ?)
        `).run(
            "membership-2",
            "invalid-person",
            "project-2",
            "specialist"
        );

    });

    assert.throws(() => {
        transaction();
    }, {
        code: "SQLITE_CONSTRAINT_FOREIGNKEY"
    });

    const project = db.prepare(`
        SELECT *
        FROM projects
        WHERE project_id = ?
    `).get("project-2");

    assert.equal(project, undefined);

});

test("Prevent modification of audit records", () => {

    db.prepare(`
        INSERT INTO audit_logs (
            audit_id,
            person_id,
            action,
            entity_type,
            entity_id
        )
        VALUES (?, ?, ?, ?, ?)
    `).run(
        "audit-1",
        "person-1",
        "CREATE",
        "project",
        "project-1"
    );

    assert.throws(() => {

        db.prepare(`
            UPDATE audit_logs
            SET action = ?
            WHERE audit_id = ?
        `).run("DELETE", "audit-1");

    }, /Audit records cannot be modified/);

});

test("Verify SQLite database integrity", () => {

    const result = db.pragma("integrity_check");

    assert.equal(result[0].integrity_check, "ok");

});

test("Verify no foreign key violations exist", () => {

    const violations = db.pragma(
        "foreign_key_check"
    );

    assert.equal(violations.length, 0);

});

test("Verify all 23 database tables exist", () => {

    const result = db.prepare(`
        SELECT COUNT(*) AS total
        FROM sqlite_master
        WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
    `).get();

    assert.equal(result.total, 23);

});
