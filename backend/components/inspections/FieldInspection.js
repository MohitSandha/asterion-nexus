import IFieldInspection
    from "../../interfaces/business/IFieldInspection.js";

import InspectionRecord
    from "../../models/inspections/InspectionRecord.js";

import InspectionRevision
    from "../../models/inspections/InspectionRevision.js";

import ClientSignature
    from "../../models/inspections/ClientSignature.js";

import DomainError
    from "../../models/common/DomainError.js";

import {
    Permission,
    AccessDecision
} from "../../models/common/Enums.js";
import SyncSubmission
    from "../../models/inspections/SyncSubmission.js";

class FieldInspection extends IFieldInspection {

    constructor(repository, governance, audit) {

        super();

        this.repository = repository;
        this.governance = governance;
        this.audit = audit;
    }


    checkAccess(user, projectId, permission) {

        const decision = this.governance.evaluateAccess(
            user,
            projectId,
            permission
        );

        if (decision !== AccessDecision.GRANTED) {

            throw new DomainError(
                "Access denied",
                "ACCESS_DENIED"
            );
        }
    }


    getInspection(inspectionId) {

        const row = this.repository.findById(
            inspectionId
        );

        if (!row) {
            throw new DomainError(
                "Inspection not found",
                "NOT_FOUND"
            );
        }

        return new InspectionRecord({
            inspectionId: row.inspection_id,
            projectId: row.project_id,
            inspectorId: row.inspector_id,
            title: row.title,
            status: row.status,
            createdAt: row.created_at
        });
    }


    toRevision(row) {

        return new InspectionRevision({
            revisionId: row.revision_id,
            inspectionId: row.inspection_id,
            revisionNumber: row.revision_number,
            parentRevisionId: row.parent_revision_id,
            content: row.content,
            contentHash: row.content_hash,
            isSigned: row.is_signed === 1,
            createdBy: row.created_by,
            createdAt: row.created_at
        });
    }


    async getInspections(projectId, context) {

        this.checkAccess(
            context.user,
            projectId,
            Permission.VIEW_INSPECTION
        );

        return this.repository.findByProject(projectId);
    }


    async createInspection(data, context) {

        return this.repository.transaction(() => {

            this.checkAccess(
                context.user,
                context.projectId,
                Permission.EDIT_INSPECTION
            );

            const inspection = new InspectionRecord({
                projectId: context.projectId,
                inspectorId: context.user.personId,
                title: data.title
            });

            this.repository.createInspection(
                inspection.toJSON()
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: "create",
                entityType: "inspection",
                entityId: inspection.inspectionId
            });

            return inspection.toJSON();
        });
    }
    async saveRevision(inspectionId, context) {

    return this.repository.transaction(() => {

        const inspection = this.getInspection(
            inspectionId
        );

        this.checkAccess(
            context.user,
            inspection.projectId,
            Permission.EDIT_INSPECTION
        );

        if (inspection.status === "submitted") {

            throw new DomainError(
                "Submitted inspection cannot be edited",
                "INVALID_STATUS"
            );
        }

        const latest = this.repository.findLatestRevision(
            inspectionId
        );

        let revision;

        if (latest) {

            revision = this.toRevision(latest)
                .createNextRevision(
                    context.data.content,
                    context.user.personId
                );

        } else {

            revision = new InspectionRevision({
                inspectionId,
                revisionNumber: 1,
                content: context.data.content,
                createdBy: context.user.personId
            });
        }

        if (inspection.status === "signed") {

            inspection.reopenForRevision(revision);

            this.repository.updateInspectionStatus(
                inspectionId,
                inspection.status
            );
        }

        this.repository.createRevision(
            revision.toJSON()
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: "create",
            entityType: "inspection_revision",
            entityId: revision.revisionId
        });

        return revision.revisionId;
    });
}
async getRevisions(inspectionId, context) {

    const inspection = this.getInspection(
        inspectionId
    );

    this.checkAccess(
        context.user,
        inspection.projectId,
        Permission.VIEW_INSPECTION
    );

    return this.repository.findRevisions(
        inspectionId
    );
}

async submitInspection(inspectionId, context) {

    return this.repository.transaction(() => {

        const inspection = this.getInspection(
            inspectionId
        );

        this.checkAccess(
            context.user,
            inspection.projectId,
            Permission.EDIT_INSPECTION
        );

        const latest = this.repository.findLatestRevision(
            inspectionId
        );

        if (!latest || latest.is_signed === 1) {

            throw new DomainError(
                "Unsigned inspection revision required",
                "INVALID_REVISION"
            );
        }

        inspection.submit();

        this.repository.updateInspectionStatus(
            inspectionId,
            inspection.status
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: "update",
            entityType: "inspection",
            entityId: inspectionId
        });

        return inspection.toJSON();
    });
}
async signInspection(inspectionId, data, context) {

    return this.repository.transaction(() => {

        const inspection = this.getInspection(
            inspectionId
        );

        this.checkAccess(
            context.user,
            inspection.projectId,
            Permission.SIGN_INSPECTION
        );

        if (context.user.role !== "client_representative") {

            throw new DomainError(
                "Client representative required",
                "ACCESS_DENIED"
            );
        }

        if (inspection.status !== "submitted") {

            throw new DomainError(
                "Inspection must be submitted",
                "INVALID_STATUS"
            );
        }

        const latest = this.repository.findLatestRevision(
            inspectionId
        );

        if (!latest) {
            throw new DomainError(
                "Revision not found",
                "NOT_FOUND"
            );
        }

        const revision = this.toRevision(latest);

        // Ensure the client signs the revision they reviewed
        if (
            data.revisionId !== revision.revisionId ||
            data.contentHash !== revision.contentHash
        ) {
            throw new DomainError(
                "Inspection revision has changed",
                "REVISION_CONFLICT"
            );
        }

        const signature = new ClientSignature({
            revisionId: revision.revisionId,
            clientId: context.user.personId,
            signatureData: data.signatureData,
            signedContentHash: revision.contentHash
        });

        revision.sign(signature);

        inspection.markSigned(revision);

        const saved = this.repository.saveSignature(
            signature.toJSON()
        );

        if (!saved) {
            throw new DomainError(
                "Signature could not be saved",
                "SIGNATURE_FAILED"
            );
        }

        this.repository.updateInspectionStatus(
            inspectionId,
            inspection.status
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: "sign",
            entityType: "inspection_revision",
            entityId: revision.revisionId
        });

        return signature.toJSON();
    });
}

async syncSubmission(submissionId, context) {

    return this.repository.transaction(() => {

        const data = context.data;

        const inspection = this.getInspection(
            data.inspectionId
        );

        this.checkAccess(
            context.user,
            inspection.projectId,
            Permission.EDIT_INSPECTION
        );

        // Create submission domain model
        const submission = new SyncSubmission({
            submissionId,
            inspectionId: inspection.inspectionId,
            submittedBy: context.user.personId,
            idempotencyKey: data.idempotencyKey,
            baseRevisionId: data.baseRevisionId ?? null,
            payload: JSON.stringify({
                content: data.content
            })
        });

        // Check for duplicate submission
        const existing = this.repository.findSyncSubmission(
            context.user.personId,
            submission.idempotencyKey
        );

        if (existing) {

            const sameSubmission =
                existing.payload_hash === submission.payloadHash &&
                existing.inspection_id === submission.inspectionId &&
                existing.base_revision_id === submission.baseRevisionId;

            if (!sameSubmission) {

                throw new DomainError(
                    "Idempotency key already used",
                    "SUBMISSION_CONFLICT"
                );
            }

            return {
                submissionId: existing.submission_id,
                status: existing.sync_status,
                revisionId: existing.result_revision_id
            };
        }

        // Store new submission
        this.repository.createSyncSubmission(
            submission.toJSON()
        );

        // Retrieve current revision
        const latest = this.repository.findLatestRevision(
            inspection.inspectionId
        );

        const latestRevisionId =
            latest?.revision_id ?? null;

        // Detect conflicting changes
        if (
            submission.hasRevisionConflict(latestRevisionId) ||
            inspection.status === "submitted"
        ) {

            submission.markConflict();

            this.repository.updateSyncStatus(
                submission.submissionId,
                submission.syncStatus
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: "conflict",
                entityType: "sync_submission",
                entityId: submission.submissionId
            });

            return {
                submissionId: submission.submissionId,
                status: submission.syncStatus,
                revisionId: null
            };
        }

        // Create a new inspection revision
        let revision;

        if (latest) {

            revision = this.toRevision(latest)
                .createNextRevision(
                    data.content,
                    context.user.personId
                );

        } else {

            revision = new InspectionRevision({
                inspectionId: inspection.inspectionId,
                revisionNumber: 1,
                content: data.content,
                createdBy: context.user.personId
            });
        }

        // Preserve previously signed revisions
        if (inspection.status === "signed") {

            inspection.reopenForRevision(revision);

            this.repository.updateInspectionStatus(
                inspection.inspectionId,
                inspection.status
            );
        }

        this.repository.createRevision(
            revision.toJSON()
        );

        // Mark submission as synchronised
        submission.markSynced(revision.revisionId);

        this.repository.updateSyncStatus(
            submission.submissionId,
            submission.syncStatus,
            revision.revisionId
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: "sync",
            entityType: "sync_submission",
            entityId: submission.submissionId
        });

        return {
            submissionId: submission.submissionId,
            status: submission.syncStatus,
            revisionId: revision.revisionId
        };
    });
}
}
export default FieldInspection;