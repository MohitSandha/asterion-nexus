
import { randomUUID } from "node:crypto";

import AccessPolicy from
    "../models/governance/AccessPolicy.js";

import AuthorityStatement from
    "../models/governance/AuthorityStatement.js";

import ResourceRestriction from
    "../models/governance/ResourceRestriction.js";

import AccessEvaluation from
    "../models/governance/AccessEvaluation.js";

import {
    Permission,
    PolicyEffect,
    AuthoritySource,
    AuthorityType,
    AuthorityStatus,
    RestrictionType
} from "../models/common/Enums.js";

const personId = randomUUID();
const projectId = randomUUID();
const resourceId = randomUUID();

const policy = new AccessPolicy({
    personId,
    projectId,
    resourceId,
    permission: Permission.VIEW_RESOURCE,
    effect: PolicyEffect.ALLOW
});

const request = {
    personId,
    projectId,
    resourceId,
    permission: Permission.VIEW_RESOURCE
};

console.log(
    "Policy applies:",
    policy.appliesTo(request)
);

const hrAuthority = new AuthorityStatement({
    personId,
    source: AuthoritySource.HR,
    authorityType: AuthorityType.EMPLOYMENT_STATUS,
    authorityValue: "active",
    validFrom: "2026-01-01T00:00:00Z"
});

const projectAuthority = new AuthorityStatement({
    personId,
    source: AuthoritySource.PROJECT_SYSTEM,
    authorityType: AuthorityType.EMPLOYMENT_STATUS,
    authorityValue: "inactive",
    validFrom: "2026-01-01T00:00:00Z"
});

const conflict = hrAuthority.conflictsWith(
    projectAuthority,
    "2027-01-04T09:00:00Z"
);

console.log(
    "Authority conflict:", conflict
);

const restriction = new ResourceRestriction({
    resourceId,
    restrictionType: RestrictionType.CONFIDENTIAL,
    reason: "Contains confidential client specifications",
    imposedBy: randomUUID()
});

console.log(
    "Resource restricted:",
    restriction.appliesTo(resourceId)
);

// Demonstration of a denied access result.

const evaluation = AccessEvaluation.deny(
    "Conflicting employment authority",
    AuthorityStatus.CONFLICTING
);

console.log(
    "Access decision:", evaluation.decision
);

console.log(
    "Access granted:", evaluation.isGranted()
);

console.log(
    "Evaluation reason:", evaluation.reason
);

policy.deactivate();

console.log(
    "Inactive policy applies:",
    policy.appliesTo(request)
);
