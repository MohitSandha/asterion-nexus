
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import KnowledgeResource from "../models/knowledge/KnowledgeResource.js";
import DocumentVersion from "../models/knowledge/DocumentVersion.js";
import ReviewDecision from "../models/knowledge/ReviewDecision.js";
import ProjectResource from "../models/knowledge/ProjectResource.js";
import ResourceRestriction from "../models/knowledge/ResourceRestriction.js";
import DomainError from "../models/common/DomainError.js";

import {
    ResourceClassification,
    DocumentStatus,
    ReviewOutcome
} from "../models/common/Enums.js";

// Test helpers

function createResource() {
    return new KnowledgeResource({
        title: "Engineering Guidelines",
        ownerId: randomUUID()
    });
}

function createVersion(overrides = {}) {
    return new DocumentVersion({
        resourceId: createResource().resourceId,
        versionNumber: 1,
        content: "Original document content",
        createdBy: randomUUID(),
        ...overrides
    });
}

function createReview(
    version,
    decision = ReviewOutcome.APPROVED
) {
    return new ReviewDecision({
        versionId: version.versionId,
        reviewerId: randomUUID(),
        decision
    });
}

function createPublishedVersion() {

    const version = createVersion();

    version.submitForReview();
    version.applyReview(createReview(version));
    version.publish();

    return version;
}

function createRestriction() {
    return new ResourceRestriction({
        resourceId: createResource().resourceId,
        restrictionType: "confidentiality",
        reason: "Contains restricted information",
        imposedBy: randomUUID()
    });
}

// KnowledgeResource tests

test("Create valid knowledge resource", () => {

    const resource = createResource();

    assert.equal(resource.title, "Engineering Guidelines");

    assert.equal(
        resource.classification,
        ResourceClassification.INTERNAL
    );
});

test("Reject empty resource title", () => {

    assert.throws(() => {

        new KnowledgeResource({
            title: "",
            ownerId: randomUUID()
        });

    }, DomainError);
});

test("Rename knowledge resource", () => {

    const resource = createResource();

    resource.rename("Updated Guidelines");

    assert.equal(resource.title, "Updated Guidelines");
});

test("Identify confidential resource", () => {

    const resource = createResource();

    resource.changeClassification(
        ResourceClassification.CONFIDENTIAL
    );

    assert.equal(resource.isConfidential(), true);
});

// DocumentVersion tests

test("Create draft document version", () => {

    const version = createVersion();

    assert.equal(version.status, DocumentStatus.DRAFT);
    assert.equal(version.versionNumber, 1);
});

test("Reject invalid version number", () => {

    assert.throws(() => {

        createVersion({ versionNumber: 0 });

    }, DomainError);
});

test("Generate SHA-256 content hash", () => {

    const version = createVersion();

    assert.match(version.contentHash, /^[a-f0-9]{64}$/);
    assert.equal(version.verifyIntegrity(), true);
});

test("Reject mismatched stored content hash", () => {

    assert.throws(() => {

        createVersion({
            contentHash: "incorrect-hash"
        });

    }, {
        code: "CONTENT_HASH_MISMATCH"
    });
});

test("Update draft content and regenerate hash", () => {

    const version = createVersion();
    const oldHash = version.contentHash;

    version.updateContent("Updated content");

    assert.notEqual(version.contentHash, oldHash);
    assert.equal(version.verifyIntegrity(), true);
});

test("Preserve original document whitespace", () => {

    const version = createVersion({
        content: "  Document content\n"
    });

    assert.equal(
        version.content,
        "  Document content\n"
    );
});

test("Submit draft document for review", () => {

    const version = createVersion();

    version.submitForReview();

    assert.equal(
        version.status,
        DocumentStatus.UNDER_REVIEW
    );
});

test("Prevent editing document under review", () => {

    const version = createVersion();

    version.submitForReview();

    assert.throws(() => {

        version.updateContent("Changed content");

    }, DomainError);
});

test("Approve document under review", () => {

    const version = createVersion();

    version.submitForReview();
    version.applyReview(createReview(version));

    assert.equal(
        version.status,
        DocumentStatus.APPROVED
    );
});

test("Reject document under review", () => {

    const version = createVersion();

    version.submitForReview();

    version.applyReview(
        createReview(version, ReviewOutcome.REJECTED)
    );

    assert.equal(
        version.status,
        DocumentStatus.REJECTED
    );
});

test("Reject review for another document version", () => {

    const version = createVersion();
    const anotherVersion = createVersion();

    version.submitForReview();

    assert.throws(() => {

        version.applyReview(
            createReview(anotherVersion)
        );

    }, {
        code: "REVIEW_VERSION_MISMATCH"
    });
});

test("Publish approved document", () => {

    const version = createPublishedVersion();

    assert.equal(version.isPublished(), true);
    assert.ok(version.publishedAt);
});

test("Prevent publication of draft document", () => {

    const version = createVersion();

    assert.throws(() => {

        version.publish();

    }, DomainError);
});

test("Prevent publication of rejected document", () => {

    const version = createVersion();

    version.submitForReview();

    version.applyReview(
        createReview(version, ReviewOutcome.REJECTED)
    );

    assert.throws(() => {

        version.publish();

    }, DomainError);
});

test("Prevent modification of published document", () => {

    const version = createPublishedVersion();

    assert.throws(() => {

        version.updateContent("Modified content");

    }, {
        code: "DOCUMENT_IMMUTABLE"
    });
});

test("Prevent repeated publication", () => {

    const version = createPublishedVersion();

    assert.throws(() => {

        version.publish();

    }, DomainError);
});

test("Require publication date for published version", () => {

    assert.throws(() => {

        createVersion({
            status: DocumentStatus.PUBLISHED
        });

    }, {
        code: "INVALID_PUBLICATION_STATE"
    });
});

test("Preserve published version when creating new revision", () => {

    const original = createPublishedVersion();

    const revision = createVersion({
        resourceId: original.resourceId,
        versionNumber: 2,
        content: "New revision"
    });

    assert.equal(original.isPublished(), true);
    assert.equal(original.versionNumber, 1);
    assert.equal(revision.versionNumber, 2);
    assert.equal(revision.status, DocumentStatus.DRAFT);
});

// ReviewDecision tests

test("Identify approved review decision", () => {

    const review = createReview(createVersion());

    assert.equal(review.isApproved(), true);
});

test("Identify rejected review decision", () => {

    const review = createReview(
        createVersion(),
        ReviewOutcome.REJECTED
    );

    assert.equal(review.isApproved(), false);
});

test("Reject invalid review outcome", () => {

    assert.throws(() => {

        createReview(createVersion(), "unknown");

    }, DomainError);
});

// ProjectResource tests

test("Create project-resource association", () => {

    const link = new ProjectResource({
        projectId: randomUUID(),
        resourceId: randomUUID()
    });

    assert.ok(link.projectId);
    assert.ok(link.resourceId);
});

test("Compare associations using composite identity", () => {

    const first = new ProjectResource({
        projectId: randomUUID(),
        resourceId: randomUUID()
    });

    const second = new ProjectResource({
        projectId: first.projectId,
        resourceId: first.resourceId
    });

    assert.equal(first.equals(second), true);
});

// ResourceRestriction tests

test("Create active resource restriction", () => {

    const restriction = createRestriction();

    assert.equal(restriction.isActive, true);
});

test("Deactivate resource restriction", () => {

    const restriction = createRestriction();

    restriction.deactivate();

    assert.equal(restriction.isActive, false);
});

test("Reactivate resource restriction", () => {

    const restriction = createRestriction();

    restriction.deactivate();
    restriction.activate();

    assert.equal(restriction.isActive, true);
});
