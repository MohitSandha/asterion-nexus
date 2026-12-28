
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

class Certification extends BaseEntity {

    #specialistId;
    #name;
    #issuedDate;
    #expiryDate;
    #issuingBody;

    constructor({
        certificationId,
        specialistId,
        name,
        issuedDate,
        expiryDate,
        issuingBody = null
    }) {
        super(certificationId);

        this.#specialistId = Validator.uuid(
            specialistId, "Specialist ID"
        );

        this.#name = Validator.string(
            name, "Certification name"
        );

        this.#issuedDate = this.#validateDateOnly(
            issuedDate, "Issue date"
        );

        this.#expiryDate = this.#validateDateOnly(
            expiryDate, "Expiry date"
        );

        if (this.#expiryDate <= this.#issuedDate) {
            throw new DomainError(
                "Expiry date must follow issue date",
                "INVALID_CERTIFICATION_DATES"
            );
        }

        this.#issuingBody = issuingBody === null
            ? null
            : Validator.string(
                issuingBody, "Issuing body"
            );
    }

    #validateDateOnly(value, field) {

        if (
            typeof value !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(value)
        ) {
            throw new DomainError(
                `${field} must use YYYY-MM-DD format`,
                "VALIDATION_ERROR"
            );
        }

        const normalised = Validator.date(
            value, field
        ).slice(0, 10);

        if (normalised !== value) {
            throw new DomainError(
                `${field} is not a valid calendar date`,
                "VALIDATION_ERROR"
            );
        }

        return normalised;
    }

    get certificationId() {
        return this.id;
    }

    get specialistId() {
        return this.#specialistId;
    }

    get name() {
        return this.#name;
    }

    get issuedDate() {
        return this.#issuedDate;
    }

    get expiryDate() {
        return this.#expiryDate;
    }

    get issuingBody() {
        return this.#issuingBody;
    }

    isValid(date = new Date()) {

        const day = Validator.date(
            date, "Validation date"
        ).slice(0, 10);

        return (
            day >= this.#issuedDate &&
            day <= this.#expiryDate
        );
    }

    isValidThroughout(start, end) {

        const range = Validator.dateRange(start, end);

        return (
            this.isValid(range.start) &&
            this.isValid(range.end)
        );
    }

    toJSON() {
        return {
            certificationId: this.certificationId,
            specialistId: this.#specialistId,
            name: this.#name,
            issuedDate: this.#issuedDate,
            expiryDate: this.#expiryDate,
            issuingBody: this.#issuingBody
        };
    }
}

export default Certification;
