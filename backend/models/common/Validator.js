
import DomainError from "./DomainError.js";

class Validator {

    static required(value, field) {

        if (
            value === undefined ||
            value === null ||
            (typeof value === "string" &&
                value.trim() === "")
        ) {
            throw new DomainError(
                `${field} is required`,
                "VALIDATION_ERROR"
            );
        }

        return value;
    }

    static string(value, field) {

        this.required(value, field);

        if (typeof value !== "string") {
            throw new DomainError(
                `${field} must be a string`,
                "VALIDATION_ERROR"
            );
        }

        return value.trim();
    }

    static uuid(value, field) {

        this.required(value, field);

        const pattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (
            typeof value !== "string" ||
            !pattern.test(value)
        ) {
            throw new DomainError(
                `${field} must be a valid UUID`,
                "VALIDATION_ERROR"
            );
        }

        return value.toLowerCase();
    }

    static email(value, field = "Email") {

        const email = this.string(value, field);

        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!pattern.test(email)) {
            throw new DomainError(
                `${field} is invalid`,
                "VALIDATION_ERROR"
            );
        }

        return email.toLowerCase();
    }

    static integer(value, field, min = 0) {

        if (
            !Number.isInteger(value) ||
            value < min
        ) {
            throw new DomainError(
                `${field} must be an integer of at least ${min}`,
                "VALIDATION_ERROR"
            );
        }

        return value;
    }

    static number(value, field) {

        if (
            typeof value !== "number" ||
            !Number.isFinite(value)
        ) {
            throw new DomainError(
                `${field} must be a finite number`,
                "VALIDATION_ERROR"
            );
        }

        return value;
    }

    static boolean(value, field) {

        if (typeof value !== "boolean") {
            throw new DomainError(
                `${field} must be a boolean`,
                "VALIDATION_ERROR"
            );
        }

        return value;
    }

    static enum(value, enumeration, field) {

        if (!Object.values(enumeration).includes(value)) {
            throw new DomainError(
                `${field} contains an invalid value`,
                "VALIDATION_ERROR"
            );
        }

        return value;
    }

    static date(value, field) {

        this.required(value, field);

        if (
            typeof value !== "string" &&
            !(value instanceof Date)
        ) {
            throw new DomainError(
                `${field} must be a valid date`,
                "VALIDATION_ERROR"
            );
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            throw new DomainError(
                `${field} must be a valid date`,
                "VALIDATION_ERROR"
            );
        }

        return date.toISOString();
    }

    static dateRange(start, end) {

        const startDate = this.date(start, "Start date");
        const endDate = this.date(end, "End date");

        if (startDate >= endDate) {
            throw new DomainError(
                "End date must be after start date",
                "INVALID_DATE_RANGE"
            );
        }

        return {
            start: startDate,
            end: endDate
        };
    }
}

export default Validator;
