import {
    PersonRole as Role, Permission as P, PolicyEffect,
    AccessDecision as Decision, AuthorityStatus as Status
} from "../models/common/Enums.js";
import IdentityAdapter from "../adapters/IdentityAdapter.js";

// Proposed project permissions. A role alone never grants access.
const view = [P.VIEW_PROJECT, P.VIEW_RESOURCE];
const permissions = new Map([
    [Role.ADMINISTRATOR, [P.VIEW_PROJECT, P.MANAGE_ACCESS]],
    [Role.PROJECT_MANAGER, [...view, P.MANAGE_MEMBERS, P.RECORD_DECISION,
        P.APPROVE_DECISION, P.RESERVE_SPECIALIST, P.VIEW_INSPECTION,
        P.VIEW_REPORT, P.GENERATE_REPORT]],
    [Role.FIELD_ENGINEER, [...view, P.EDIT_RESOURCE, P.VIEW_INSPECTION,
        P.EDIT_INSPECTION, P.SIGN_INSPECTION]],
    [Role.SPECIALIST, [...view, P.ACCEPT_RESERVATION, P.VIEW_INSPECTION]],
    [Role.KNOWLEDGE_REVIEWER, [...view, P.REVIEW_RESOURCE, P.PUBLISH_RESOURCE]],
    [Role.CLIENT_REPRESENTATIVE, [...view, P.VIEW_INSPECTION]]
]);
const resourceActions = new Set([P.VIEW_RESOURCE, P.EDIT_RESOURCE,
    P.REVIEW_RESOURCE, P.PUBLISH_RESOURCE]);

// Use half-open validity periods. Invalid dates cannot establish authority.
function checkStatements(records, expected, now) {
    const values = new Set();
    for (const record of records) {
        const start = Date.parse(record.validFrom);
        const end = record.validUntil == null ? Infinity : Date.parse(record.validUntil);
        if (!(start < end)) return Status.UNKNOWN;
        if (start <= now && now < end) values.add(record.authorityValue);
    }
    if (!values.size) return Status.UNKNOWN;
    return values.size === 1 && values.has(expected)
        ? Status.VERIFIED : Status.CONFLICTING;
}

export default class AccessGovernanceService {
    constructor(repository) {
        this.repository = repository;
        this.adapter = new IdentityAdapter(repository);
    }

    // user must come from authenticate(), never from the request body.
    reconcileAuthority(user, projectId) {
        const role = this.adapter.mapRole(user?.role);
        if (!user?.personId || !projectId || !role) return Status.UNKNOWN;

        const data = this.adapter.getAuthority(user.personId, projectId);
        const now = Date.now();
        const checks = [
            checkStatements(data.employment, "active", now),
            checkStatements(data.projectRoles, role, now),
            checkStatements(data.client, "approved", now)
        ];
        if (checks.includes(Status.CONFLICTING)) return Status.CONFLICTING;
        if (!data.membership || checks.includes(Status.UNKNOWN)) return Status.UNKNOWN;
        return Status.VERIFIED;
    }

    evaluateAccess(user, projectId, permission, resourceId = null) {
        if (!permission || !permissions.get(user?.role)?.includes(permission)) {
            return Decision.DENIED;
        }
        const resourceAction = resourceActions.has(permission);
        if (resourceAction ? !resourceId : resourceId !== null) return Decision.DENIED;
        if (this.reconcileAuthority(user, projectId) !== Status.VERIFIED) {
            return Decision.DENIED;
        }

        if (resourceAction) {
            const links = this.repository.findResourceProjects(resourceId);
            if (!links.some(row => row.project_id === projectId)) return Decision.DENIED;

            // Conservative prototype rule until restriction-specific rules exist.
            const restricted = this.repository.findOne(
                "SELECT 1 FROM resource_restrictions WHERE resource_id = ? AND is_active = 1 LIMIT 1",
                [resourceId]
            );
            if (restricted) return Decision.DENIED;
        }

        const matching = this.repository.findPolicies(user.personId).filter(p =>
            p.permission === permission &&
            (p.project_id === null || p.project_id === projectId) &&
            (p.resource_id === null || p.resource_id === resourceId)
        );
        if (matching.some(p => p.effect !== PolicyEffect.ALLOW)) return Decision.DENIED;

        // Require a positive policy scoped to this project or this exact resource.
        const allowed = matching.some(p =>
            p.project_id === projectId || (resourceAction && p.resource_id === resourceId)
        );
        return allowed ? Decision.GRANTED : Decision.DENIED;
    }
}
