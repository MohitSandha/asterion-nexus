
// Identity

export const PersonRole = Object.freeze({
    ADMINISTRATOR: "administrator",
    PROJECT_MANAGER: "project_manager",
    FIELD_ENGINEER: "field_engineer",
    SPECIALIST: "specialist",
    KNOWLEDGE_REVIEWER: "knowledge_reviewer",
    CLIENT_REPRESENTATIVE: "client_representative"
});

// Project Management

export const ProjectStatus = Object.freeze({
    ACTIVE: "active",
    COMPLETED: "completed",
    ARCHIVED: "archived"
});

// Knowledge Management

export const ResourceClassification = Object.freeze({
    PUBLIC: "public",
    INTERNAL: "internal",
    CONFIDENTIAL: "confidential"
});

export const DocumentStatus = Object.freeze({
    DRAFT: "draft",
    UNDER_REVIEW: "under_review",
    APPROVED: "approved",
    REJECTED: "rejected",
    PUBLISHED: "published"
});

export const ReviewOutcome = Object.freeze({
    APPROVED: "approved",
    REJECTED: "rejected"
});

// Project Collaboration

export const DecisionStatus = Object.freeze({
    PENDING: "pending",
    APPROVED: "approved",
    REJECTED: "rejected"
});

// Specialist Allocation

export const ReservationStatus = Object.freeze({
    PENDING: "pending",
    CONFIRMED: "confirmed",
    REJECTED: "rejected",
    CANCELLED: "cancelled"
});

export const AcceptanceOutcome = Object.freeze({
    ACCEPTED: "accepted",
    REJECTED: "rejected"
});

// Field Inspection

export const InspectionStatus = Object.freeze({
    DRAFT: "draft",
    SUBMITTED: "submitted",
    SIGNED: "signed"
});

export const SyncStatus = Object.freeze({
    PENDING: "pending",
    SYNCED: "synced",
    CONFLICT: "conflict",
    FAILED: "failed"
});

// Access Governance

export const PolicyEffect = Object.freeze({
    ALLOW: "allow",
    DENY: "deny"
});

export const AccessDecision = Object.freeze({
    GRANTED: "granted",
    DENIED: "denied"
});

export const AuthorityStatus = Object.freeze({
    VERIFIED: "verified",
    CONFLICTING: "conflicting",
    UNKNOWN: "unknown"
});

// Management Reporting

export const DisclosureStatus = Object.freeze({
    RESTRICTED: "restricted",
    AUTHORISED: "authorised"
});

export const Permission = Object.freeze({
    VIEW_PROJECT: "view_project",
    VIEW_RESOURCE: "view_resource",
    EDIT_RESOURCE: "edit_resource",
    REVIEW_RESOURCE: "review_resource",
    PUBLISH_RESOURCE: "publish_resource",
    MANAGE_MEMBERS: "manage_members",
    RECORD_DECISION: "record_decision",
    APPROVE_DECISION: "approve_decision",
    RESERVE_SPECIALIST: "reserve_specialist",
    ACCEPT_RESERVATION: "accept_reservation",
    VIEW_INSPECTION: "view_inspection",
    EDIT_INSPECTION: "edit_inspection",
    SIGN_INSPECTION: "sign_inspection",
    VIEW_REPORT: "view_report",
    GENERATE_REPORT: "generate_report",
    MANAGE_ACCESS: "manage_access"
});

export const AuthoritySource = Object.freeze({
    HR: "hr",
    PROJECT_SYSTEM: "project_system",
    CLIENT_SYSTEM: "client_system"
});

export const AuthorityType = Object.freeze({
    EMPLOYMENT_STATUS: "employment_status",
    PROJECT_ROLE: "project_role",
    CLIENT_AUTHORISATION: "client_authorisation"
});

export const RestrictionType = Object.freeze({
    CONFIDENTIAL: "confidential",
    CLIENT_RESTRICTED: "client_restricted",
    WITHDRAWN: "withdrawn",
    LEGAL_HOLD: "legal_hold"
});

export const ReportType = Object.freeze({
    PROJECT_SUMMARY: "project_summary",
    SPECIALIST_UTILISATION: "specialist_utilisation",
    INSPECTION_SUMMARY: "inspection_summary",
    KNOWLEDGE_ACTIVITY: "knowledge_activity",
    ORGANISATIONAL_OVERVIEW: "organisational_overview"
});

export const AuditAction = Object.freeze({
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    LOGIN: "login",
    LOGIN_FAILED: "login_failed",
    ACCESS_GRANTED: "access_granted",
    ACCESS_DENIED: "access_denied",
    APPROVE: "approve",
    REJECT: "reject",
    PUBLISH: "publish",
    RESERVE: "reserve",
    CONFIRM: "confirm",
    CANCEL: "cancel",
    SIGN: "sign",
    SYNC: "sync",
    CONFLICT: "conflict",
    GENERATE_REPORT: "generate_report"
});
