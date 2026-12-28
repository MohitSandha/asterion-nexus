
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import AccessPolicy from
    "../models/governance/AccessPolicy.js";

import AuthorityStatement from
    "../models/governance/AuthorityStatement.js";

import ResourceRestriction from
    "../models/governance/ResourceRestriction.js";

import AccessEvaluation from
    "../models/governance/AccessEvaluation.js";

import DomainError from
    "../models/common/DomainError.js";

import {
    Permission,
    PolicyEffect,
    AuthoritySource,
    AuthorityType,
    AuthorityStatus,
    AccessDecision,
    RestrictionType
} from "../models/common/Enums.js";

// Test helpers

function createPolicy(overrides = {}) {
    return new AccessPolicy({
        personId: randomUUID(),
        projectId: randomUUID(),
        permission: Permission.VIEW_RESOURCE,
        effect: PolicyEffect.ALLOW,
        ...overrides
    });
}

function createAuthority(overrides = {}) {
    return new AuthorityStatement({
        personId: randomUUID(),
        source: AuthoritySource.HR,
        authorityType: AuthorityType.EMPLOYMENT_STATUS,
        authorityValue: "active",
        validFrom: "2026-01-01T00:00:00Z",
        validUntil: "2027-12-31T23:59:59Z",
        ...overrides
    });
}

function createRestriction(overrides = {}) {
    return new ResourceRestriction({
        resourceId: randomUUID(),
        restrictionType: RestrictionType.CONFIDENTIAL,
        reason: "Confidential client information",
        imposedBy: randomUUID(),
        ...overrides
    });
}

function requestFor(policy, overrides = {}) {
    return {
        personId: policy.personId,
        projectId: policy.projectId,
        resourceId: policy.resourceId,
        permission: policy.permission,
        ...overrides
    };
}

const evaluationDate = "2027-01-04T09:00:00Z";

// AccessPolicy tests

test("Create active allow policy", () => {
    const policy = createPolicy();

    assert.equal(policy.isActive, true);
    assert.equal(policy.isAllow(), true);
});

test("Create explicit deny policy", () => {
    const policy = createPolicy({
        effect: PolicyEffect.DENY
    });

    assert.equal(policy.isDeny(), true);
});

test("Reject policy without project or resource", () => {
    assert.throws(() => {
        createPolicy({
            projectId: null,
            resourceId: null
        });
    }, {
        code: "INVALID_POLICY_SCOPE"
    });
});

test("Reject invalid permission", () => {
    assert.throws(() => {
        createPolicy({ permission: "unknown" });
    }, DomainError);
});

test("Reject invalid policy effect", () => {
    assert.throws(() => {
        createPolicy({ effect: "unknown" });
    }, DomainError);
});

test("Match project-scoped policy", () => {
    const policy = createPolicy();

    assert.equal(
        policy.appliesTo(requestFor(policy)),
        true
    );
});

test("Reject policy for another person", () => {
    const policy = createPolicy();

    assert.equal(
        policy.appliesTo(requestFor(policy, {
            personId: randomUUID()
        })),
        false
    );
});

test("Reject policy for another project", () => {
    const policy = createPolicy();

    assert.equal(
        policy.appliesTo(requestFor(policy, {
            projectId: randomUUID()
        })),
        false
    );
});

test("Reject policy for another permission", () => {
    const policy = createPolicy();

    assert.equal(
        policy.appliesTo(requestFor(policy, {
            permission: Permission.EDIT_RESOURCE
        })),
        false
    );
});

test("Match resource-scoped policy", () => {
    const policy = createPolicy({
        projectId: null,
        resourceId: randomUUID()
    });

    assert.equal(
        policy.appliesTo(requestFor(policy)),
        true
    );
});

test("Reject policy for another resource", () => {
    const policy = createPolicy({
        resourceId: randomUUID()
    });

    assert.equal(
        policy.appliesTo(requestFor(policy, {
            resourceId: randomUUID()
        })),
        false
    );
});

test("Inactive policy does not apply", () => {
    const policy = createPolicy();

    policy.deactivate();

    assert.equal(
        policy.appliesTo(requestFor(policy)),
        false
    );
});

test("Reactivate access policy", () => {
    const policy = createPolicy();

    policy.deactivate();
    policy.activate();

    assert.equal(policy.isActive, true);
});

// AuthorityStatement tests

test("Create valid authority statement", () => {
    const authority = createAuthority();

    assert.equal(
        authority.authorityValue,
        "active"
    );
});

test("Reject invalid authority source", () => {
    assert.throws(() => {
        createAuthority({ source: "unknown" });
    }, DomainError);
});

test("Reject reversed authority dates", () => {
    assert.throws(() => {
        createAuthority({
            validUntil: "2025-01-01T00:00:00Z"
        });
    }, {
        code: "INVALID_AUTHORITY_DATES"
    });
});

test("Require project for project role authority", () => {
    assert.throws(() => {
        createAuthority({
            authorityType: AuthorityType.PROJECT_ROLE
        });
    }, {
        code: "INVALID_AUTHORITY_SCOPE"
    });
});

test("Identify currently valid authority", () => {
    const authority = createAuthority();

    assert.equal(
        authority.isValidAt(evaluationDate),
        true
    );
});

test("Identify expired authority", () => {
    const authority = createAuthority();

    assert.equal(
        authority.isValidAt("2028-01-01T00:00:00Z"),
        false
    );
});

test("Identify authority not yet valid", () => {
    const authority = createAuthority();

    assert.equal(
        authority.isValidAt("2025-01-01T00:00:00Z"),
        false
    );
});

test("Support authority without expiry", () => {
    const authority = createAuthority({
        validUntil: null
    });

    assert.equal(
        authority.isValidAt("2030-01-01T00:00:00Z"),
        true
    );
});

test("Detect conflicting authority values", () => {
    const first = createAuthority();

    const second = createAuthority({
        personId: first.personId,
        source: AuthoritySource.PROJECT_SYSTEM,
        authorityValue: "inactive"
    });

    assert.equal(
        first.conflictsWith(second, evaluationDate),
        true
    );
});

test("Matching authority values do not conflict", () => {
    const first = createAuthority();

    const second = createAuthority({
        personId: first.personId,
        source: AuthoritySource.PROJECT_SYSTEM
    });

    assert.equal(
        first.conflictsWith(second, evaluationDate),
        false
    );
});

test("Different persons do not create authority conflict", () => {
    const first = createAuthority();

    const second = createAuthority({
        authorityValue: "inactive"
    });

    assert.equal(
        first.conflictsWith(second, evaluationDate),
        false
    );
});

test("Expired statement does not create current conflict", () => {
    const first = createAuthority();

    const second = createAuthority({
        personId: first.personId,
        authorityValue: "inactive",
        validUntil: "2026-06-01T00:00:00Z"
    });

    assert.equal(
        first.conflictsWith(second, evaluationDate),
        false
    );
});

test("Different project scopes do not conflict", () => {
    const first = createAuthority({
        projectId: randomUUID(),
        authorityType: AuthorityType.PROJECT_ROLE,
        authorityValue: "project_manager"
    });

    const second = createAuthority({
        personId: first.personId,
        projectId: randomUUID(),
        authorityType: AuthorityType.PROJECT_ROLE,
        authorityValue: "field_engineer"
    });

    assert.equal(
        first.conflictsWith(second, evaluationDate),
        false
    );
});

// ResourceRestriction tests

test("Create active resource restriction", () => {
    const restriction = createRestriction();

    assert.equal(restriction.isActive, true);
});

test("Reject invalid restriction type", () => {
    assert.throws(() => {
        createRestriction({
            restrictionType: "unknown"
        });
    }, DomainError);
});

test("Reject empty restriction reason", () => {
    assert.throws(() => {
        createRestriction({ reason: "" });
    }, DomainError);
});

test("Match restriction to correct resource", () => {
    const restriction = createRestriction();

    assert.equal(
        restriction.appliesTo(restriction.resourceId),
        true
    );
});

test("Restriction does not apply to another resource", () => {
    const restriction = createRestriction();

    assert.equal(
        restriction.appliesTo(randomUUID()),
        false
    );
});

test("Inactive restriction does not apply", () => {
    const restriction = createRestriction();

    restriction.deactivate();

    assert.equal(
        restriction.appliesTo(restriction.resourceId),
        false
    );
});

test("Reactivate resource restriction", () => {
    const restriction = createRestriction();

    restriction.deactivate();
    restriction.activate();

    assert.equal(restriction.isActive, true);
});

// AccessEvaluation tests

test("Create granted access evaluation", () => {
    const evaluation = AccessEvaluation.grant();

    assert.equal(evaluation.isGranted(), true);

    assert.equal(
        evaluation.authorityStatus,
        AuthorityStatus.VERIFIED
    );
});

test("Create denied access evaluation", () => {
    const evaluation = AccessEvaluation.deny();

    assert.equal(evaluation.isDenied(), true);
});

test("Prevent grant with conflicting authority", () => {
    assert.throws(() => {
        new AccessEvaluation({
            decision: AccessDecision.GRANTED,
            reason: "Test evaluation",
            authorityStatus: AuthorityStatus.CONFLICTING
        });
    }, {
        code: "UNVERIFIED_AUTHORITY"
    });
});

test("Prevent grant with unknown authority", () => {
    assert.throws(() => {
        new AccessEvaluation({
            decision: AccessDecision.GRANTED,
            reason: "Test evaluation",
            authorityStatus: AuthorityStatus.UNKNOWN
        });
    }, {
        code: "UNVERIFIED_AUTHORITY"
    });
});

test("Preserve conflicting authority in denied result", () => {
    const evaluation = AccessEvaluation.deny(
        "Authority conflict",
        AuthorityStatus.CONFLICTING
    );

    assert.equal(evaluation.isDenied(), true);

    assert.equal(
        evaluation.authorityStatus,
        AuthorityStatus.CONFLICTING
    );
});

test("Access evaluation is immutable", () => {
    const evaluation = AccessEvaluation.deny();

    assert.equal(Object.isFrozen(evaluation), true);

    assert.throws(() => {
        evaluation.decision = AccessDecision.GRANTED;
    }, TypeError);
});

test("Serialise access evaluation", () => {
    const evaluation = AccessEvaluation.grant();

    assert.deepEqual(
        JSON.parse(JSON.stringify(evaluation)),
        {
            decision: AccessDecision.GRANTED,
            reason: evaluation.reason,
            authorityStatus: AuthorityStatus.VERIFIED,
            evaluatedAt: evaluation.evaluatedAt
        }
    );
});
