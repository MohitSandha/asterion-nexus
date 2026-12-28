import IKnowledgeManagement
    from "../../interfaces/business/IKnowledgeManagement.js";

import DocumentVersion
    from "../../models/knowledge/DocumentVersion.js";

import ReviewDecision
    from "../../models/knowledge/ReviewDecision.js";

import DomainError
    from "../../models/common/DomainError.js";

import {
    Permission,
    AccessDecision
} from "../../models/common/Enums.js";


class KnowledgeManagement extends IKnowledgeManagement {

    constructor(repository, governance, audit) {

        super();

        this.repository = repository;
        this.governance = governance;
        this.audit = audit;
    }


    // Verify resource permissions
    checkAccess(user, projectId, resourceId, permission) {

        const decision = this.governance.evaluateAccess(
            user,
            projectId,
            permission,
            resourceId
        );

        if (decision !== AccessDecision.GRANTED) {

            throw new DomainError(
                "Access denied",
                "ACCESS_DENIED"
            );
        }
    }


    // Check permissions without throwing an error
    hasAccess(user, projectId, resourceId, permission) {

        return this.governance.evaluateAccess(
            user,
            projectId,
            permission,
            resourceId
        ) === AccessDecision.GRANTED;
    }


    // Search authorised resources
    async searchResources(keyword, context) {

        const resources = this.repository.search(
            keyword ?? ""
        );

        return resources.filter(resource =>

            this.hasAccess(
                context.user,
                context.projectId,
                resource.resource_id,
                Permission.VIEW_RESOURCE
            )
        );
    }


    // Convert database record into domain model
    toVersion(row) {

        return new DocumentVersion({
            versionId: row.version_id,
            resourceId: row.resource_id,
            versionNumber: row.version_number,
            content: row.content,
            contentHash: row.content_hash,
            status: row.status,
            createdBy: row.created_by,
            createdAt: row.created_at,
            publishedAt: row.published_at
        });
    }


    // Retrieve a document version
    getVersion(versionId) {

        const row = this.repository.findVersion(
            versionId
        );

        if (!row) {

            throw new DomainError(
                "Document version not found",
                "NOT_FOUND"
            );
        }

        return this.toVersion(row);
    }


    // Retrieve authorised version history
    async getVersions(resourceId, context) {

        this.checkAccess(
            context.user,
            context.projectId,
            resourceId,
            Permission.VIEW_RESOURCE
        );

        const canViewDrafts = [
            Permission.EDIT_RESOURCE,
            Permission.REVIEW_RESOURCE,
            Permission.PUBLISH_RESOURCE
        ].some(permission =>

            this.hasAccess(
                context.user,
                context.projectId,
                resourceId,
                permission
            )
        );

        return this.repository
            .findVersions(resourceId)
            .filter(row =>
                row.status === "published" ||
                canViewDrafts
            );
    }


    // Create a new document revision
    async submitRevision(resourceId, context) {

        return this.repository.transaction(() => {

            this.checkAccess(
                context.user,
                context.projectId,
                resourceId,
                Permission.EDIT_RESOURCE
            );

            const versions = this.repository.findVersions(
                resourceId
            );

            const nextVersion = Math.max(
                0,
                ...versions.map(row => row.version_number)
            ) + 1;

            const version = new DocumentVersion({
                resourceId,
                versionNumber: nextVersion,
                content: context.data.content,
                createdBy: context.user.personId
            });

            this.repository.createVersion(
                version.toJSON()
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: "create",
                entityType: "document_version",
                entityId: version.versionId
            });

            return version.versionId;
        });
    }


    // Submit a draft for review
    async submitForReview(versionId, context) {

        return this.repository.transaction(() => {

            const version = this.getVersion(versionId);

            this.checkAccess(
                context.user,
                context.projectId,
                version.resourceId,
                Permission.EDIT_RESOURCE
            );

            version.submitForReview();

            this.repository.updateVersionStatus(
                versionId,
                version.status
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: "update",
                entityType: "document_version",
                entityId: versionId,
                details: {
                    status: version.status
                }
            });

            return version.toJSON();
        });
    }


    // Approve or reject a document
    async reviewVersion(versionId, data, context) {

        return this.repository.transaction(() => {

            const version = this.getVersion(versionId);

            this.checkAccess(
                context.user,
                context.projectId,
                version.resourceId,
                Permission.REVIEW_RESOURCE
            );

            if (version.createdBy === context.user.personId) {

                throw new DomainError(
                    "Authors cannot review their own revisions",
                    "SELF_REVIEW_DENIED"
                );
            }

            const review = new ReviewDecision({
                versionId,
                reviewerId: context.user.personId,
                decision: data.decision,
                comments: data.comments ?? null
            });

            version.applyReview(review);

            this.repository.addReview(
                review.toJSON()
            );

            this.repository.updateVersionStatus(
                versionId,
                version.status
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: review.isApproved()
                    ? "approve"
                    : "reject",
                entityType: "document_version",
                entityId: versionId
            });

            return version.toJSON();
        });
    }


    // Publish an approved document
    async publishVersion(versionId, context) {

        return this.repository.transaction(() => {

            const version = this.getVersion(versionId);

            this.checkAccess(
                context.user,
                context.projectId,
                version.resourceId,
                Permission.PUBLISH_RESOURCE
            );

            version.publish();

            this.repository.updateVersionStatus(
                versionId,
                version.status
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: "publish",
                entityType: "document_version",
                entityId: versionId
            });

            return true;
        });
    }

}

export default KnowledgeManagement;