
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

class ClientSignature extends BaseEntity {

    #revisionId;
    #clientId;
    #signatureData;
    #signedContentHash;
    #signedAt;

    constructor({
        signatureId,
        revisionId,
        clientId,
        signatureData,
        signedContentHash,
        signedAt = new Date().toISOString()
    }) {
        super(signatureId);

        this.#revisionId = Validator.uuid(
            revisionId, "Revision ID"
        );

        this.#clientId = Validator.uuid(
            clientId, "Client ID"
        );

        Validator.string(
            signatureData, "Signature data"
        );

        this.#signatureData = signatureData;

        this.#signedContentHash = Validator.string(
            signedContentHash, "Signed content hash"
        );

        if (!/^[a-f0-9]{64}$/.test(this.#signedContentHash)) {
            throw new DomainError(
                "Invalid SHA-256 content hash",
                "INVALID_CONTENT_HASH"
            );
        }

        this.#signedAt = Validator.date(
            signedAt, "Signature date"
        );
    }

    get signatureId() {
        return this.id;
    }

    get revisionId() {
        return this.#revisionId;
    }

    get clientId() {
        return this.#clientId;
    }

    get signatureData() {
        return this.#signatureData;
    }

    get signedContentHash() {
        return this.#signedContentHash;
    }

    get signedAt() {
        return this.#signedAt;
    }

    matchesRevision(revision) {

        return (
            revision != null &&
            this.#revisionId === revision.revisionId &&
            this.#signedContentHash === revision.contentHash
        );
    }

    toJSON() {
        return {
            signatureId: this.signatureId,
            revisionId: this.#revisionId,
            clientId: this.#clientId,
            signatureData: this.#signatureData,
            signedContentHash: this.#signedContentHash,
            signedAt: this.#signedAt
        };
    }
}

export default ClientSignature;
