
import { createHash } from "node:crypto";

import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";
import ReviewDecision from "./ReviewDecision.js";

import {
    DocumentStatus
} from "../common/Enums.js";

class DocumentVersion extends BaseEntity {

    #resourceId;
    #versionNumber;
    #content;
    #contentHash;
    #status;
    #createdBy;
    #createdAt;
    #publishedAt;

    constructor({
        versionId,
        resourceId,
        versionNumber,
        content,
        contentHash,
        status = DocumentStatus.DRAFT,
        createdBy,
        createdAt = new Date().toISOString(),
        publishedAt = null
    }) {
        super(versionId);

        this.#resourceId = Validator.uuid(
            resourceId, "Resource ID"
        );

        this.#versionNumber = Validator.integer(
            versionNumber, "Version number", 1
        );

        this.#content = this.#validateContent(content);

        this.#contentHash = this.#generateHash(
            this.#content
        );

        if (
            contentHash !== undefined &&
            contentHash !== this.#contentHash
        ) {
            throw new DomainError(
                "Document content hash mismatch",
                "CONTENT_HASH_MISMATCH"
            );
        }

        this.#status = Validator.enum(
            status,
            DocumentStatus,
            "Document status"
        );

        this.#createdBy = Validator.uuid(
            createdBy, "Creator ID"
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );

        this.#publishedAt = publishedAt === null
            ? null
            : Validator.date(
                publishedAt, "Publication date"
            );

        this.#validatePublicationState();
    }

    get versionId() {
        return this.id;
    }

    get resourceId() {
        return this.#resourceId;
    }

    get versionNumber() {
        return this.#versionNumber;
    }

    get content() {
        return this.#content;
    }

    get contentHash() {
        return this.#contentHash;
    }

    get status() {
        return this.#status;
    }

    get createdBy() {
        return this.#createdBy;
    }

    get createdAt() {
        return this.#createdAt;
    }

    get publishedAt() {
        return this.#publishedAt;
    }

    #validateContent(content) {

        // Validate without trimming the original content.
        Validator.string(content, "Document content");

        return content;
    }

    #generateHash(content) {
        return createHash("sha256")
            .update(content, "utf8")
            .digest("hex");
    }

    #validatePublicationState() {

        if (
            this.isPublished() &&
            this.#publishedAt === null
        ) {
            throw new DomainError(
                "Published version requires a publication date",
                "INVALID_PUBLICATION_STATE"
            );
        }

        if (
            !this.isPublished() &&
            this.#publishedAt !== null
        ) {
            throw new DomainError(
                "Unpublished version cannot have a publication date",
                "INVALID_PUBLICATION_STATE"
            );
        }

        if (
            this.#publishedAt !== null &&
            this.#publishedAt < this.#createdAt
        ) {
            throw new DomainError(
                "Publication cannot precede creation",
                "INVALID_PUBLICATION_DATE"
            );
        }
    }

    #requireStatus(expectedStatus) {

        if (this.isPublished()) {
            throw new DomainError(
                "Published document versions cannot be modified",
                "DOCUMENT_IMMUTABLE"
            );
        }

        if (this.#status !== expectedStatus) {
            throw new DomainError(
                `Operation requires status: ${expectedStatus}`,
                "INVALID_DOCUMENT_TRANSITION"
            );
        }
    }

    updateContent(content) {

        this.#requireStatus(DocumentStatus.DRAFT);

        this.#content = this.#validateContent(content);

        this.#contentHash = this.#generateHash(
            this.#content
        );
    }

    submitForReview() {

        this.#requireStatus(DocumentStatus.DRAFT);

        this.#status = DocumentStatus.UNDER_REVIEW;
    }

    applyReview(review) {

        this.#requireStatus(
            DocumentStatus.UNDER_REVIEW
        );

        if (!(review instanceof ReviewDecision)) {
            throw new DomainError(
                "A valid review decision is required",
                "INVALID_REVIEW"
            );
        }

        if (review.versionId !== this.versionId) {
            throw new DomainError(
                "Review belongs to a different document version",
                "REVIEW_VERSION_MISMATCH"
            );
        }

        this.#status = review.isApproved()
            ? DocumentStatus.APPROVED
            : DocumentStatus.REJECTED;
    }

    publish(publishedAt = new Date().toISOString()) {

        this.#requireStatus(DocumentStatus.APPROVED);

        const publicationDate = Validator.date(
            publishedAt, "Publication date"
        );

        if (publicationDate < this.#createdAt) {
            throw new DomainError(
                "Publication cannot precede creation",
                "INVALID_PUBLICATION_DATE"
            );
        }

        this.#publishedAt = publicationDate;
        this.#status = DocumentStatus.PUBLISHED;
    }

    isPublished() {
        return this.#status === DocumentStatus.PUBLISHED;
    }

    verifyIntegrity() {
        return this.#contentHash ===
            this.#generateHash(this.#content);
    }

    toJSON() {
        return {
            versionId: this.versionId,
            resourceId: this.#resourceId,
            versionNumber: this.#versionNumber,
            content: this.#content,
            contentHash: this.#contentHash,
            status: this.#status,
            createdBy: this.#createdBy,
            createdAt: this.#createdAt,
            publishedAt: this.#publishedAt
        };
    }
}

export default DocumentVersion;
