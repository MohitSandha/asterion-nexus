
import { createHash } from "node:crypto";

import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    SyncStatus
} from "../common/Enums.js";

class SyncSubmission extends BaseEntity {

    #inspectionId;
    #submittedBy;
    #idempotencyKey;
    #baseRevisionId;
    #payload;
    #payloadHash;
    #syncStatus;
    #resultRevisionId;
    #submittedAt;

    constructor({
        submissionId,
        inspectionId = null,
        submittedBy,
        idempotencyKey,
        baseRevisionId = null,
        payload,
        payloadHash,
        syncStatus = SyncStatus.PENDING,
        resultRevisionId = null,
        submittedAt = new Date().toISOString()
    }) {
        super(submissionId);

        this.#inspectionId = inspectionId === null
            ? null
            : Validator.uuid(
                inspectionId, "Inspection ID"
            );

        this.#submittedBy = Validator.uuid(
            submittedBy, "Submitted by"
        );

        this.#idempotencyKey = Validator.string(
            idempotencyKey, "Idempotency key"
        );

        this.#baseRevisionId = baseRevisionId === null
            ? null
            : Validator.uuid(
                baseRevisionId, "Base revision ID"
            );

        if (
            this.#baseRevisionId !== null &&
            this.#inspectionId === null
        ) {
            throw new DomainError(
                "Base revision requires an inspection",
                "INVALID_BASE_REVISION"
            );
        }

        Validator.string(payload, "Submission payload");

        this.#payload = payload;

        this.#payloadHash = createHash("sha256")
            .update(this.#payload, "utf8")
            .digest("hex");

        if (
            payloadHash !== undefined &&
            payloadHash !== this.#payloadHash
        ) {
            throw new DomainError(
                "Submission payload hash mismatch",
                "PAYLOAD_HASH_MISMATCH"
            );
        }

        this.#syncStatus = Validator.enum(
            syncStatus,
            SyncStatus,
            "Synchronisation status"
        );

        this.#resultRevisionId = resultRevisionId === null
            ? null
            : Validator.uuid(
                resultRevisionId, "Result revision ID"
            );

        this.#submittedAt = Validator.date(
            submittedAt, "Submission date"
        );

        this.#validateResult();
    }

    #validateResult() {

        if (
            this.#syncStatus === SyncStatus.SYNCED &&
            this.#resultRevisionId === null
        ) {
            throw new DomainError(
                "Synced submission requires a result revision",
                "INVALID_SYNC_RESULT"
            );
        }

        if (
            this.#syncStatus !== SyncStatus.SYNCED &&
            this.#resultRevisionId !== null
        ) {
            throw new DomainError(
                "Unsuccessful submission cannot have a result revision",
                "INVALID_SYNC_RESULT"
            );
        }
    }

    #ensurePending() {

        if (this.#syncStatus !== SyncStatus.PENDING) {
            throw new DomainError(
                "Submission has already been processed",
                "INVALID_SYNC_TRANSITION"
            );
        }
    }

    get submissionId() {
        return this.id;
    }

    get inspectionId() {
        return this.#inspectionId;
    }

    get submittedBy() {
        return this.#submittedBy;
    }

    get idempotencyKey() {
        return this.#idempotencyKey;
    }

    get baseRevisionId() {
        return this.#baseRevisionId;
    }

    get payload() {
        return this.#payload;
    }

    get payloadHash() {
        return this.#payloadHash;
    }

    get syncStatus() {
        return this.#syncStatus;
    }

    get resultRevisionId() {
        return this.#resultRevisionId;
    }

    get submittedAt() {
        return this.#submittedAt;
    }

    hasSameKey(other) {

        return (
            other instanceof SyncSubmission &&
            this.#submittedBy === other.submittedBy &&
            this.#idempotencyKey === other.idempotencyKey
        );
    }

    isDuplicateOf(other) {

        return (
            this.hasSameKey(other) &&
            this.#inspectionId === other.inspectionId &&
            this.#baseRevisionId === other.baseRevisionId &&
            this.#payloadHash === other.payloadHash
        );
    }

    hasPayloadConflict(other) {

        return (
            this.hasSameKey(other) &&
            !this.isDuplicateOf(other)
        );
    }

    hasRevisionConflict(latestRevisionId) {

        const latest = latestRevisionId === null
            ? null
            : Validator.uuid(
                latestRevisionId, "Latest revision ID"
            );

        return this.#baseRevisionId !== latest;
    }

    markSynced(revisionId) {

        this.#ensurePending();

        this.#resultRevisionId = Validator.uuid(
            revisionId, "Result revision ID"
        );

        this.#syncStatus = SyncStatus.SYNCED;
    }

    markConflict() {

        this.#ensurePending();

        this.#syncStatus = SyncStatus.CONFLICT;
    }

    markFailed() {

        this.#ensurePending();

        this.#syncStatus = SyncStatus.FAILED;
    }

    toJSON() {
        return {
            submissionId: this.submissionId,
            inspectionId: this.#inspectionId,
            submittedBy: this.#submittedBy,
            idempotencyKey: this.#idempotencyKey,
            baseRevisionId: this.#baseRevisionId,
            payload: this.#payload,
            payloadHash: this.#payloadHash,
            syncStatus: this.#syncStatus,
            resultRevisionId: this.#resultRevisionId,
            submittedAt: this.#submittedAt
        };
    }
}

export default SyncSubmission;
