
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    AuditAction
} from "../common/Enums.js";

class AuditLog extends BaseEntity {

    #personId;
    #action;
    #entityType;
    #entityId;
    #details;
    #createdAt;

    constructor({
        auditId,
        personId = null,
        action,
        entityType,
        entityId = null,
        details = null,
        createdAt = new Date().toISOString()
    }) {
        super(auditId);

        this.#personId = personId === null
            ? null
            : Validator.uuid(personId, "Person ID");

        this.#action = Validator.enum(
            action,
            AuditAction,
            "Audit action"
        );

        this.#entityType = Validator.string(
            entityType, "Entity type"
        );

        this.#entityId = entityId === null
            ? null
            : Validator.uuid(entityId, "Entity ID");

        this.#details = this.#validateDetails(details);

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );

        Object.freeze(this);
    }

    #validateDetails(details) {

        if (details === null) {
            return null;
        }

        if (
            typeof details !== "object" ||
            Array.isArray(details)
        ) {
            throw new DomainError(
                "Audit details must be an object",
                "INVALID_AUDIT_DETAILS"
            );
        }

        try {

            const serialised = JSON.stringify(details);
            const copy = JSON.parse(serialised);

            if (
                copy === null ||
                typeof copy !== "object" ||
                Array.isArray(copy)
            ) {
                throw new Error("Invalid audit object");
            }

            return copy;

        } catch {

            throw new DomainError(
                "Audit details must be JSON serialisable",
                "INVALID_AUDIT_DETAILS"
            );
        }
    }

    get auditId() {
        return this.id;
    }

    get personId() {
        return this.#personId;
    }

    get action() {
        return this.#action;
    }

    get entityType() {
        return this.#entityType;
    }

    get entityId() {
        return this.#entityId;
    }

    get details() {
        return structuredClone(this.#details);
    }

    get createdAt() {
        return this.#createdAt;
    }

    matchesEntity(entityType, entityId) {

        return (
            this.#entityType === entityType &&
            this.#entityId === entityId
        );
    }

    performedBy(personId) {
        return this.#personId === personId;
    }

    isSystemAction() {
        return this.#personId === null;
    }

    toJSON() {
        return {
            auditId: this.auditId,
            personId: this.#personId,
            action: this.#action,
            entityType: this.#entityType,
            entityId: this.#entityId,
            details: this.details,
            createdAt: this.#createdAt
        };
    }
}

export default AuditLog;
