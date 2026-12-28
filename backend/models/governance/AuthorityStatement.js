
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    AuthoritySource,
    AuthorityType
} from "../common/Enums.js";

class AuthorityStatement extends BaseEntity {

    #personId;
    #projectId;
    #source;
    #authorityType;
    #authorityValue;
    #validFrom;
    #validUntil;
    #recordedAt;

    constructor({
        authorityId,
        personId,
        projectId = null,
        source,
        authorityType,
        authorityValue,
        validFrom,
        validUntil = null,
        recordedAt = new Date().toISOString()
    }) {
        super(authorityId);

        this.#personId = Validator.uuid(
            personId, "Person ID"
        );

        this.#projectId = projectId === null
            ? null
            : Validator.uuid(projectId, "Project ID");

        this.#source = Validator.enum(
            source,
            AuthoritySource,
            "Authority source"
        );

        this.#authorityType = Validator.enum(
            authorityType,
            AuthorityType,
            "Authority type"
        );

        this.#authorityValue = Validator.string(
            authorityValue, "Authority value"
        );

        this.#validFrom = Validator.date(
            validFrom, "Valid from"
        );

        this.#validUntil = validUntil === null
            ? null
            : Validator.date(validUntil, "Valid until");

        if (
            this.#validUntil !== null &&
            this.#validUntil < this.#validFrom
        ) {
            throw new DomainError(
                "Authority expiry cannot precede its start",
                "INVALID_AUTHORITY_DATES"
            );
        }

        if (
            this.#authorityType !==
                AuthorityType.EMPLOYMENT_STATUS &&
            this.#projectId === null
        ) {
            throw new DomainError(
                "Project-specific authority requires a project",
                "INVALID_AUTHORITY_SCOPE"
            );
        }

        this.#recordedAt = Validator.date(
            recordedAt, "Recorded date"
        );
    }

    get authorityId() {
        return this.id;
    }

    get personId() {
        return this.#personId;
    }

    get projectId() {
        return this.#projectId;
    }

    get source() {
        return this.#source;
    }

    get authorityType() {
        return this.#authorityType;
    }

    get authorityValue() {
        return this.#authorityValue;
    }

    get validFrom() {
        return this.#validFrom;
    }

    get validUntil() {
        return this.#validUntil;
    }

    get recordedAt() {
        return this.#recordedAt;
    }

    isValidAt(date = new Date()) {

        const time = Validator.date(
            date, "Evaluation date"
        );

        return (
            time >= this.#validFrom &&
            (
                this.#validUntil === null ||
                time <= this.#validUntil
            )
        );
    }

    hasSameScope(other) {

        return (
            other instanceof AuthorityStatement &&
            this.#personId === other.personId &&
            this.#projectId === other.projectId &&
            this.#authorityType === other.authorityType
        );
    }

    conflictsWith(other, date = new Date()) {

        if (!this.hasSameScope(other)) {
            return false;
        }

        if (
            !this.isValidAt(date) ||
            !other.isValidAt(date)
        ) {
            return false;
        }

        return (
            this.#authorityValue !==
            other.authorityValue
        );
    }

    toJSON() {
        return {
            authorityId: this.authorityId,
            personId: this.#personId,
            projectId: this.#projectId,
            source: this.#source,
            authorityType: this.#authorityType,
            authorityValue: this.#authorityValue,
            validFrom: this.#validFrom,
            validUntil: this.#validUntil,
            recordedAt: this.#recordedAt
        };
    }
}

export default AuthorityStatement;
