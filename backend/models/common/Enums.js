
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
