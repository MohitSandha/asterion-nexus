
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import ProjectDecision from
    "../models/collaboration/ProjectDecision.js";

import DomainError from
    "../models/common/DomainError.js";

import {
    DecisionStatus
} from "../models/common/Enums.js";

function createDecision(overrides = {}) {

    return new ProjectDecision({
        projectId: randomUUID(),
        description: "Approve inspection schedule",
        recordedBy: randomUUID(),
        ...overrides
    });
}

test("Create valid project decision", () => {

    const decision = createDecision();

    assert.ok(decision.decisionId);
    assert.ok(decision.projectId);
    assert.ok(decision.recordedBy);

    assert.equal(
        decision.description,
        "Approve inspection schedule"
    );
});

test("Create pending decision by default", () => {

    const decision = createDecision();

    assert.equal(
        decision.status,
        DecisionStatus.PENDING
    );

    assert.equal(decision.isPending(), true);
});

test("Reject empty decision description", () => {

    assert.throws(() => {

        createDecision({ description: "" });

    }, DomainError);
});

test("Reject invalid project identifier", () => {

    assert.throws(() => {

        createDecision({
            projectId: "invalid-project-id"
        });

    }, DomainError);
});

test("Reject invalid recorder identifier", () => {

    assert.throws(() => {

        createDecision({
            recordedBy: "invalid-person-id"
        });

    }, DomainError);
});

test("Reject invalid decision status", () => {

    assert.throws(() => {

        createDecision({
            status: "unknown"
        });

    }, DomainError);
});

test("Update pending decision description", () => {

    const decision = createDecision();

    decision.updateDescription(
        "Approve revised inspection schedule"
    );

    assert.equal(
        decision.description,
        "Approve revised inspection schedule"
    );
});

test("Approve pending decision", () => {

    const decision = createDecision();

    decision.approve();

    assert.equal(
        decision.status,
        DecisionStatus.APPROVED
    );

    assert.equal(decision.isApproved(), true);
    assert.equal(decision.isPending(), false);
});

test("Reject pending decision", () => {

    const decision = createDecision();

    decision.reject();

    assert.equal(
        decision.status,
        DecisionStatus.REJECTED
    );

    assert.equal(decision.isRejected(), true);
});

test("Prevent modification of approved decision", () => {

    const decision = createDecision();

    decision.approve();

    assert.throws(() => {

        decision.updateDescription("Modified decision");

    }, {
        code: "DECISION_FINALISED"
    });
});

test("Prevent modification of rejected decision", () => {

    const decision = createDecision();

    decision.reject();

    assert.throws(() => {

        decision.updateDescription("Modified decision");

    }, {
        code: "DECISION_FINALISED"
    });
});

test("Prevent rejection of approved decision", () => {

    const decision = createDecision();

    decision.approve();

    assert.throws(() => {

        decision.reject();

    }, DomainError);
});

test("Prevent approval of rejected decision", () => {

    const decision = createDecision();

    decision.reject();

    assert.throws(() => {

        decision.approve();

    }, DomainError);
});

test("Prevent repeated approval", () => {

    const decision = createDecision();

    decision.approve();

    assert.throws(() => {

        decision.approve();

    }, DomainError);
});

test("Hydrate existing approved decision", () => {

    const decision = createDecision({
        status: DecisionStatus.APPROVED
    });

    assert.equal(decision.isApproved(), true);
});

test("Serialise project decision", () => {

    const decision = createDecision();

    const json = JSON.parse(
        JSON.stringify(decision)
    );

    assert.deepEqual(json, {
        decisionId: decision.decisionId,
        projectId: decision.projectId,
        description: decision.description,
        recordedBy: decision.recordedBy,
        status: DecisionStatus.PENDING,
        createdAt: decision.createdAt
    });
});
