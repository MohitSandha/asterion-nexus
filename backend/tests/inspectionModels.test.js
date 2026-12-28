
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import InspectionRecord from
    "../models/inspections/InspectionRecord.js";

import InspectionRevision from
    "../models/inspections/InspectionRevision.js";

import ClientSignature from
    "../models/inspections/ClientSignature.js";

import SyncSubmission from
    "../models/inspections/SyncSubmission.js";

import DomainError from
    "../models/common/DomainError.js";

import {
    InspectionStatus,
    SyncStatus
} from "../models/common/Enums.js";

// Test helpers

function createInspection(overrides = {}) {

    return new InspectionRecord({
        projectId: randomUUID(),
        inspectorId: randomUUID(),
        title: "Structural Inspection",
        ...overrides
    });
}

function createRevision(overrides = {}) {

    return new InspectionRevision({
        inspectionId: randomUUID(),
        revisionNumber: 1,
        content: "Original inspection findings",
        createdBy: randomUUID(),
        ...overrides
    });
}

function createSignature(revision, overrides = {}) {

    return new ClientSignature({
        revisionId: revision.revisionId,
        clientId: randomUUID(),
        signatureData: "Test client signature",
        signedContentHash: revision.contentHash,
        ...overrides
    });
}

function createSignedRevision(overrides = {}) {

    const revision = createRevision(overrides);

    revision.sign(createSignature(revision));

    return revision;
}

function createSubmission(overrides = {}) {

    return new SyncSubmission({
        inspectionId: randomUUID(),
        submittedBy: randomUUID(),
        idempotencyKey: randomUUID(),
        baseRevisionId: randomUUID(),
        payload: JSON.stringify({
            content: "Offline inspection findings"
        }),
        ...overrides
    });
}

// InspectionRecord tests

test("Create draft inspection", () => {

    const inspection = createInspection();

    assert.equal(
        inspection.status,
        InspectionStatus.DRAFT
    );
});

test("Reject empty inspection title", () => {

    assert.throws(() => {
        createInspection({ title: "" });
    }, DomainError);
});

test("Rename draft inspection", () => {

    const inspection = createInspection();

    inspection.rename("Updated Inspection");

    assert.equal(
        inspection.title,
        "Updated Inspection"
    );
});

test("Submit draft inspection", () => {

    const inspection = createInspection();

    inspection.submit();

    assert.equal(inspection.isSubmitted(), true);
});

test("Prevent repeated inspection submission", () => {

    const inspection = createInspection();

    inspection.submit();

    assert.throws(() => {
        inspection.submit();
    }, DomainError);
});

test("Prevent renaming submitted inspection", () => {

    const inspection = createInspection();

    inspection.submit();

    assert.throws(() => {
        inspection.rename("Modified title");
    }, DomainError);
});

test("Mark inspection signed using signed revision", () => {

    const inspection = createInspection();

    const revision = createSignedRevision({
        inspectionId: inspection.inspectionId
    });

    inspection.submit();
    inspection.markSigned(revision);

    assert.equal(inspection.isSigned(), true);
});

test("Reject unsigned revision when signing inspection", () => {

    const inspection = createInspection();

    const revision = createRevision({
        inspectionId: inspection.inspectionId
    });

    inspection.submit();

    assert.throws(() => {
        inspection.markSigned(revision);
    }, {
        code: "SIGNATURE_REQUIRED"
    });
});

test("Reject revision belonging to another inspection", () => {

    const inspection = createInspection();
    const revision = createSignedRevision();

    inspection.submit();

    assert.throws(() => {
        inspection.markSigned(revision);
    }, {
        code: "INVALID_INSPECTION_REVISION"
    });
});

test("Reopen signed inspection using new revision", () => {

    const inspection = createInspection();

    const original = createSignedRevision({
        inspectionId: inspection.inspectionId
    });

    inspection.submit();
    inspection.markSigned(original);

    const next = original.createNextRevision(
        "Additional findings",
        randomUUID()
    );

    inspection.reopenForRevision(next);

    assert.equal(inspection.isDraft(), true);
    assert.equal(original.isSigned, true);
    assert.equal(next.isSigned, false);
});

// InspectionRevision tests

test("Create unsigned first revision", () => {

    const revision = createRevision();

    assert.equal(revision.revisionNumber, 1);
    assert.equal(revision.isSigned, false);
    assert.equal(revision.parentRevisionId, null);
});

test("Reject invalid revision number", () => {

    assert.throws(() => {
        createRevision({ revisionNumber: 0 });
    }, DomainError);
});

test("Reject parent on first revision", () => {

    assert.throws(() => {
        createRevision({
            parentRevisionId: randomUUID()
        });
    }, DomainError);
});

test("Require parent for subsequent revisions", () => {

    assert.throws(() => {
        createRevision({ revisionNumber: 2 });
    }, DomainError);
});

test("Prevent self-referencing parent revision", () => {

    const revisionId = randomUUID();

    assert.throws(() => {
        createRevision({
            revisionId,
            revisionNumber: 2,
            parentRevisionId: revisionId
        });
    }, DomainError);
});

test("Generate SHA-256 inspection content hash", () => {

    const revision = createRevision();

    assert.match(
        revision.contentHash,
        /^[a-f0-9]{64}$/
    );

    assert.equal(revision.verifyIntegrity(), true);
});

test("Reject mismatched stored inspection hash", () => {

    assert.throws(() => {
        createRevision({
            contentHash: "invalid-hash"
        });
    }, {
        code: "CONTENT_HASH_MISMATCH"
    });
});

test("Update unsigned revision content", () => {

    const revision = createRevision();
    const originalHash = revision.contentHash;

    revision.updateContent("Updated findings");

    assert.notEqual(
        revision.contentHash,
        originalHash
    );

    assert.equal(revision.verifyIntegrity(), true);
});

test("Preserve inspection content whitespace", () => {

    const revision = createRevision({
        content: "  Inspection findings\n"
    });

    assert.equal(
        revision.content,
        "  Inspection findings\n"
    );
});

test("Sign inspection revision", () => {

    const revision = createRevision();

    revision.sign(createSignature(revision));

    assert.equal(revision.isSigned, true);
});

test("Prevent modification of signed revision", () => {

    const revision = createSignedRevision();

    assert.throws(() => {
        revision.updateContent("Modified findings");
    }, {
        code: "INSPECTION_IMMUTABLE"
    });
});

test("Prevent repeated signing", () => {

    const revision = createSignedRevision();

    assert.throws(() => {
        revision.sign(createSignature(revision));
    }, DomainError);
});

test("Reject signature for another revision", () => {

    const revision = createRevision();

    const signature = createSignature(revision, {
        revisionId: randomUUID()
    });

    assert.throws(() => {
        revision.sign(signature);
    }, {
        code: "SIGNATURE_MISMATCH"
    });
});

test("Reject signature with mismatched content hash", () => {

    const revision = createRevision();

    const signature = createSignature(revision, {
        signedContentHash: "a".repeat(64)
    });

    assert.throws(() => {
        revision.sign(signature);
    }, {
        code: "SIGNATURE_MISMATCH"
    });
});

test("Create next inspection revision", () => {

    const original = createSignedRevision();

    const next = original.createNextRevision(
        "New findings",
        randomUUID()
    );

    assert.equal(next.revisionNumber, 2);

    assert.equal(
        next.parentRevisionId,
        original.revisionId
    );

    assert.equal(
        next.inspectionId,
        original.inspectionId
    );

    assert.equal(original.isSigned, true);
    assert.equal(next.isSigned, false);
});

// ClientSignature tests

test("Create valid client signature", () => {

    const revision = createRevision();
    const signature = createSignature(revision);

    assert.equal(
        signature.revisionId,
        revision.revisionId
    );
});

test("Match signature to inspection revision", () => {

    const revision = createRevision();
    const signature = createSignature(revision);

    assert.equal(
        signature.matchesRevision(revision),
        true
    );
});

test("Detect content changed after signature creation", () => {

    const revision = createRevision();
    const signature = createSignature(revision);

    revision.updateContent("Changed findings");

    assert.equal(
        signature.matchesRevision(revision),
        false
    );
});

test("Reject invalid signature content hash", () => {

    assert.throws(() => {

        createSignature(createRevision(), {
            signedContentHash: "invalid"
        });

    }, DomainError);
});

test("Reject signature predating revision creation", () => {

    const revision = createRevision({
        createdAt: "2027-01-05T09:00:00Z"
    });

    const signature = createSignature(revision, {
        signedAt: "2027-01-04T09:00:00Z"
    });

    assert.throws(() => {
        revision.sign(signature);
    }, {
        code: "INVALID_SIGNATURE_DATE"
    });
});

// SyncSubmission tests

test("Create pending synchronisation submission", () => {

    const submission = createSubmission();

    assert.equal(
        submission.syncStatus,
        SyncStatus.PENDING
    );
});

test("Generate submission payload hash", () => {

    const submission = createSubmission();

    assert.match(
        submission.payloadHash,
        /^[a-f0-9]{64}$/
    );
});

test("Reject incorrect submission payload hash", () => {

    assert.throws(() => {
        createSubmission({
            payloadHash: "incorrect"
        });
    }, {
        code: "PAYLOAD_HASH_MISMATCH"
    });
});

test("Detect identical duplicate submission", () => {

    const original = createSubmission();

    const duplicate = createSubmission(
        original.toJSON()
    );

    assert.equal(
        duplicate.isDuplicateOf(original),
        true
    );
});

test("Detect reused key with different payload", () => {

    const original = createSubmission();

    const changed = createSubmission({
        ...original.toJSON(),
        payload: "Different offline content",
        payloadHash: undefined
    });

    assert.equal(
        changed.hasPayloadConflict(original),
        true
    );
});

test("Detect reused key with different inspection", () => {

    const original = createSubmission();

    const changed = createSubmission({
        ...original.toJSON(),
        inspectionId: randomUUID()
    });

    assert.equal(
        changed.hasPayloadConflict(original),
        true
    );
});

test("Scope idempotency keys to individual users", () => {

    const original = createSubmission();

    const anotherUser = createSubmission({
        ...original.toJSON(),
        submittedBy: randomUUID()
    });

    assert.equal(
        anotherUser.hasSameKey(original),
        false
    );
});

test("Detect outdated base revision", () => {

    const submission = createSubmission();

    assert.equal(
        submission.hasRevisionConflict(randomUUID()),
        true
    );
});

test("Accept matching base revision", () => {

    const submission = createSubmission();

    assert.equal(
        submission.hasRevisionConflict(
            submission.baseRevisionId
        ),
        false
    );
});

test("Mark submission successfully synced", () => {

    const submission = createSubmission();
    const revisionId = randomUUID();

    submission.markSynced(revisionId);

    assert.equal(
        submission.syncStatus,
        SyncStatus.SYNCED
    );

    assert.equal(
        submission.resultRevisionId,
        revisionId
    );
});

test("Mark submission as conflict", () => {

    const submission = createSubmission();

    submission.markConflict();

    assert.equal(
        submission.syncStatus,
        SyncStatus.CONFLICT
    );
});

test("Mark submission as failed", () => {

    const submission = createSubmission();

    submission.markFailed();

    assert.equal(
        submission.syncStatus,
        SyncStatus.FAILED
    );
});

test("Prevent reprocessing completed submission", () => {

    const submission = createSubmission();

    submission.markSynced(randomUUID());

    assert.throws(() => {
        submission.markConflict();
    }, DomainError);
});

test("Require result revision for synced submission", () => {

    assert.throws(() => {
        createSubmission({
            syncStatus: SyncStatus.SYNCED
        });
    }, {
        code: "INVALID_SYNC_RESULT"
    });
});

test("Reject base revision without inspection", () => {

    assert.throws(() => {
        createSubmission({
            inspectionId: null
        });
    }, {
        code: "INVALID_BASE_REVISION"
    });
});
