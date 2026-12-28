
import { createHash } from "node:crypto";

import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import ClientSignature from "./ClientSignature.js";

class InspectionRevision extends BaseEntity {

    #inspectionId;
    #revisionNumber;
    #parentRevisionId;
    #content;
    #contentHash;
    #isSigned;
    #createdBy;
    #createdAt;

    constructor({
        revisionId,
        inspectionId,
        revisionNumber,
        parentRevisionId = null,
        content,
        contentHash,
        isSigned = false,
        createdBy,
        createdAt = new Date().toISOString()
    }) {
        super(revisionId);

        this.#inspectionId = Validator.uuid(
            inspectionId, "Inspection ID"
        );

        this.#revisionNumber = Validator.integer(
            revisionNumber, "Revision number", 1
        );

        this.#parentRevisionId = parentRevisionId === null
            ? null
            : Validator.uuid(
                parentRevisionId, "Parent revision ID"
            );

        this.#validateParent();

        this.#content = this.#validateContent(content);

        this.#contentHash = this.#generateHash(
            this.#content
        );

        if (
            contentHash !== undefined &&
            contentHash !== this.#contentHash
        ) {
            throw new DomainError(
                "Inspection content hash mismatch",
                "CONTENT_HASH_MISMATCH"
            );
        }

        this.#isSigned = Validator.boolean(
            isSigned, "Signed status"
        );

        this.#createdBy = Validator.uuid(
            createdBy, "Creator ID"
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );
    }

    #validateParent() {

        if (
            this.#revisionNumber === 1 &&
            this.#parentRevisionId !== null
        ) {
            throw new DomainError(
                "First revision cannot have a parent",
                "INVALID_PARENT_REVISION"
            );
        }

        if (
            this.#revisionNumber > 1 &&
            this.#parentRevisionId === null
        ) {
            throw new DomainError(
                "Subsequent revisions require a parent",
                "INVALID_PARENT_REVISION"
            );
        }

        if (this.#parentRevisionId === this.id) {
            throw new DomainError(
                "Revision cannot be its own parent",
                "INVALID_PARENT_REVISION"
            );
        }
    }

    #validateContent(content) {

        Validator.string(
            content, "Inspection content"
        );

        // Preserve the original content and whitespace.
        return content;
    }

    #generateHash(content) {

        return createHash("sha256")
            .update(content, "utf8")
            .digest("hex");
    }

    #ensureUnsigned() {

        if (this.#isSigned) {
            throw new DomainError(
                "Signed inspection revisions cannot be modified",
                "INSPECTION_IMMUTABLE"
            );
        }
    }

    get revisionId() {
        return this.id;
    }

    get inspectionId() {
        return this.#inspectionId;
    }

    get revisionNumber() {
        return this.#revisionNumber;
    }

    get parentRevisionId() {
        return this.#parentRevisionId;
    }

    get content() {
        return this.#content;
    }

    get contentHash() {
        return this.#contentHash;
    }

    get isSigned() {
        return this.#isSigned;
    }

    get createdBy() {
        return this.#createdBy;
    }

    get createdAt() {
        return this.#createdAt;
    }

    updateContent(content) {

        this.#ensureUnsigned();

        this.#content = this.#validateContent(content);

        this.#contentHash = this.#generateHash(
            this.#content
        );
    }

    sign(signature) {

        this.#ensureUnsigned();

        if (!(signature instanceof ClientSignature)) {
            throw new DomainError(
                "Valid client signature is required",
                "INVALID_SIGNATURE"
            );
        }

        if (!signature.matchesRevision(this)) {
            throw new DomainError(
                "Signature does not match inspection revision",
                "SIGNATURE_MISMATCH"
            );
        }

        if (signature.signedAt < this.#createdAt) {
            throw new DomainError(
                "Signature cannot precede revision creation",
                "INVALID_SIGNATURE_DATE"
            );
        }

        this.#isSigned = true;
    }

    verifyIntegrity() {

        return this.#contentHash ===
            this.#generateHash(this.#content);
    }

    createNextRevision(content, createdBy) {

        return new InspectionRevision({
            inspectionId: this.#inspectionId,
            revisionNumber: this.#revisionNumber + 1,
            parentRevisionId: this.revisionId,
            content,
            createdBy
        });
    }

    toJSON() {
        return {
            revisionId: this.revisionId,
            inspectionId: this.#inspectionId,
            revisionNumber: this.#revisionNumber,
            parentRevisionId: this.#parentRevisionId,
            content: this.#content,
            contentHash: this.#contentHash,
            isSigned: this.#isSigned,
            createdBy: this.#createdBy,
            createdAt: this.#createdAt
        };
    }
}

export default InspectionRevision;
