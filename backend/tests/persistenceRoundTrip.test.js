
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";

import {
    IdentityMapper,
    ProjectMapper,
    KnowledgeMapper,
    CollaborationMapper,
    SpecialistMapper,
    InspectionMapper,
    GovernanceMapper,
    ReportingMapper
} from "../mappers/index.js";

import {
    ReportType,
    AuditAction
} from "../models/common/Enums.js";

const now = "2027-01-01T09:00:00.000Z";

const personId = randomUUID();
const projectId = randomUUID();
const resourceId = randomUUID();
const specialistId = randomUUID();
const reservationId = randomUUID();
const inspectionId = randomUUID();
const revisionId = randomUUID();
const reportId = randomUUID();
const versionId = randomUUID();

const content = "Engineering inspection content";

const hash = value =>
    createHash("sha256")
        .update(value)
        .digest("hex");

const payload = JSON.stringify({
    content: "Offline inspection findings"
});

const cases = [

    {
        name: "Person",
        load: IdentityMapper.toPerson,
        save: IdentityMapper.personToPersistence,
        row: {
            person_id: personId,
            name: "Test Manager",
            role: "project_manager",
            created_at: now
        }
    },

    {
        name: "UserAccount",
        load: IdentityMapper.toUserAccount,
        save: IdentityMapper.accountToPersistence,
        row: {
            account_id: randomUUID(),
            person_id: personId,
            email: "test@nexus.example",
            password_hash: "test-hash",
            is_active: 1,
            created_at: now
        }
    },

    {
        name: "Project",
        load: ProjectMapper.toProject,
        save: ProjectMapper.toPersistence,
        row: {
            project_id: projectId,
            name: "Engineering Project",
            description: null,
            status: "active",
            created_at: now
        }
    },

    {
        name: "ProjectMembership",
        load: ProjectMapper.toMembership,
        save: ProjectMapper.toPersistence,
        row: {
            membership_id: randomUUID(),
            person_id: personId,
            project_id: projectId,
            role: "project_manager",
            joined_at: now,
            is_active: 1
        }
    },

    {
        name: "KnowledgeResource",
        load: KnowledgeMapper.toResource,
        save: KnowledgeMapper.toPersistence,
        row: {
            resource_id: resourceId,
            title: "Engineering Guidelines",
            description: null,
            owner_id: personId,
            classification: "internal",
            created_at: now
        }
    },

    {
        name: "DocumentVersion",
        load: KnowledgeMapper.toVersion,
        save: KnowledgeMapper.toPersistence,
        row: {
            version_id: versionId,
            resource_id: resourceId,
            version_number: 1,
            content,
            content_hash: hash(content),
            status: "draft",
            created_by: personId,
            created_at: now,
            published_at: null
        }
    },

    {
        name: "ReviewDecision",
        load: KnowledgeMapper.toReview,
        save: KnowledgeMapper.toPersistence,
        row: {
            review_id: randomUUID(),
            version_id: versionId,
            reviewer_id: personId,
            decision: "approved",
            comments: null,
            review_date: now
        }
    },

    {
        name: "ProjectResource",
        load: KnowledgeMapper.toProjectResource,
        save: KnowledgeMapper.toPersistence,
        row: {
            project_id: projectId,
            resource_id: resourceId,
            linked_at: now
        }
    },

    {
        name: "ResourceRestriction",
        load: KnowledgeMapper.toRestriction,
        save: KnowledgeMapper.toPersistence,
        row: {
            restriction_id: randomUUID(),
            resource_id: resourceId,
            restriction_type: "confidentiality",
            reason: "Restricted engineering information",
            imposed_by: personId,
            is_active: 1,
            created_at: now
        }
    },

    {
        name: "ProjectDecision",
        load: CollaborationMapper.toDecision,
        save: CollaborationMapper.toPersistence,
        row: {
            decision_id: randomUUID(),
            project_id: projectId,
            description: "Approve inspection",
            recorded_by: personId,
            status: "pending",
            created_at: now
        }
    },

    {
        name: "SpecialistProfile",
        load: SpecialistMapper.toProfile,
        save: SpecialistMapper.toPersistence,
        row: {
            specialist_id: specialistId,
            person_id: personId,
            expertise: "Structural Engineering",
            experience_years: 8,
            is_active: 1
        }
    },

    {
        name: "Certification",
        load: SpecialistMapper.toCertification,
        save: SpecialistMapper.toPersistence,
        row: {
            certification_id: randomUUID(),
            specialist_id: specialistId,
            name: "Engineering Certificate",
            issued_date: "2025-01-01",
            expiry_date: "2028-12-31",
            issuing_body: "Test Engineering Authority"
        }
    },

    {
        name: "SpecialistReservation",
        load: SpecialistMapper.toReservation,
        save: SpecialistMapper.toPersistence,
        row: {
            reservation_id: reservationId,
            specialist_id: specialistId,
            project_id: projectId,
            requested_by: personId,
            start_time: "2027-01-04T09:00:00.000Z",
            end_time: "2027-01-04T13:00:00.000Z",
            status: "pending",
            requires_acceptance: 1,
            revision_number: 1,
            created_at: now
        }
    },

    {
        name: "ClientAcceptance",
        load: SpecialistMapper.toAcceptance,
        save: SpecialistMapper.toPersistence,
        row: {
            acceptance_id: randomUUID(),
            reservation_id: reservationId,
            specialist_id: specialistId,
            reservation_revision: 1,
            client_id: personId,
            decision: "accepted",
            comments: null,
            decision_date: now
        }
    },

    {
        name: "InspectionRecord",
        load: InspectionMapper.toInspection,
        save: InspectionMapper.toPersistence,
        row: {
            inspection_id: inspectionId,
            project_id: projectId,
            inspector_id: personId,
            title: "Structural Inspection",
            status: "draft",
            created_at: now
        }
    },

    {
        name: "InspectionRevision",
        load: InspectionMapper.toRevision,
        save: InspectionMapper.toPersistence,
        row: {
            revision_id: revisionId,
            inspection_id: inspectionId,
            revision_number: 1,
            parent_revision_id: null,
            content,
            content_hash: hash(content),
            is_signed: 0,
            created_by: personId,
            created_at: now
        }
    },

    {
        name: "ClientSignature",
        load: InspectionMapper.toSignature,
        save: InspectionMapper.toPersistence,
        row: {
            signature_id: randomUUID(),
            revision_id: revisionId,
            client_id: personId,
            signature_data: "test-signature",
            signed_content_hash: hash(content),
            signed_at: now
        }
    },

    {
        name: "SyncSubmission",
        load: InspectionMapper.toSubmission,
        save: InspectionMapper.toPersistence,
        row: {
            submission_id: randomUUID(),
            inspection_id: inspectionId,
            submitted_by: personId,
            idempotency_key: randomUUID(),
            base_revision_id: revisionId,
            payload,
            payload_hash: hash(payload),
            sync_status: "pending",
            result_revision_id: null,
            submitted_at: now
        }
    },

    {
        name: "AccessPolicy",
        load: GovernanceMapper.toPolicy,
        save: GovernanceMapper.toPersistence,
        row: {
            policy_id: randomUUID(),
            person_id: personId,
            project_id: projectId,
            resource_id: null,
            permission: "view_project",
            effect: "allow",
            is_active: 1,
            created_at: now
        }
    },

    {
        name: "AuthorityStatement",
        load: GovernanceMapper.toAuthority,
        save: GovernanceMapper.toPersistence,
        row: {
            authority_id: randomUUID(),
            person_id: personId,
            project_id: projectId,
            source: "hr",
            authority_type: "employment_status",
            authority_value: "active",
            valid_from: now,
            valid_until: null,
            recorded_at: now
        }
    },

    {
        name: "ManagementReport",
        load: ReportingMapper.toReport,
        save: ReportingMapper.toPersistence,
        row: {
            report_id: reportId,
            generated_by: personId,
            report_type: ReportType.PROJECT_SUMMARY,
            period_start: "2027-01-01",
            period_end: "2027-01-31",
            generated_at: now
        }
    },

    {
        name: "ReportMetric",
        load: ReportingMapper.toMetric,
        save: ReportingMapper.toPersistence,
        row: {
            metric_id: randomUUID(),
            report_id: reportId,
            metric_name: "Active projects",
            metric_value: 3,
            disclosure_status: "restricted"
        }
    },

    {
        name: "AuditLog",
        load: ReportingMapper.toAuditLog,
        save: ReportingMapper.toPersistence,
        row: {
            audit_id: randomUUID(),
            person_id: personId,
            action: AuditAction.CREATE,
            entity_type: "project",
            entity_id: projectId,
            details: '{"outcome":"success"}',
            created_at: now
        }
    }
];

for (const { name, load, save, row } of cases) {

    test(`${name}: persistence round trip`, () => {

        const original = load(row);

        assert.equal(original.constructor.name, name);

        const persistent = save(original);

        assert.deepEqual(persistent, row);

        const reconstructed = load(persistent);

        assert.deepEqual(
            reconstructed.toJSON(),
            original.toJSON()
        );
    });
}
