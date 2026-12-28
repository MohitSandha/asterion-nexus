
import DomainError from "../models/common/DomainError.js";

class BaseMapper {

    static toCamelCase(value) {
        return value.replace(
            /_([a-z])/g,
            (_, letter) => letter.toUpperCase()
        );
    }

    static toSnakeCase(value) {
        return value.replace(
            /[A-Z]/g,
            letter => `_${letter.toLowerCase()}`
        );
    }

    static toBoolean(value) {

        if (value === 1 || value === true) {
            return true;
        }

        if (value === 0 || value === false) {
            return false;
        }

        throw new DomainError(
            "Invalid persistent Boolean value",
            "MAPPING_ERROR"
        );
    }

    static parseJSON(value) {

        if (value === null) {
            return null;
        }

        try {
            return JSON.parse(value);
        } catch {
            throw new DomainError(
                "Invalid persistent JSON value",
                "MAPPING_ERROR"
            );
        }
    }

    static toDomain(
        row,
        Model,
        {
            booleans = [],
            jsonFields = [],
            requiredFields = []
        } = {}
    ) {

        if (row === null || row === undefined) {
            return null;
        }

        const data = {};

        for (const [key, value] of Object.entries(row)) {

            const property = this.toCamelCase(key);

            if (booleans.includes(property)) {
                data[property] = this.toBoolean(value);
            } else if (jsonFields.includes(property)) {
                data[property] = this.parseJSON(value);
            } else {
                data[property] = value;
            }
        }

        for (const field of requiredFields) {

            if (
                data[field] === undefined ||
                data[field] === null
            ) {
                throw new DomainError(
                    `Missing persistent field: ${field}`,
                    "MAPPING_ERROR"
                );
            }
        }

        return new Model(data);
    }

    static toDomainList(rows, mapper) {

        if (!Array.isArray(rows)) {
            throw new DomainError(
                "Expected an array of database records",
                "MAPPING_ERROR"
            );
        }

        return rows.map(row => mapper(row));
    }

    static toPersistence(data) {

        const record = {};

        for (const [key, value] of Object.entries(data)) {

            const column = this.toSnakeCase(key);

            if (typeof value === "boolean") {
                record[column] = value ? 1 : 0;
            } else if (
                value !== null &&
                typeof value === "object"
            ) {
                record[column] = JSON.stringify(value);
            } else {
                record[column] = value;
            }
        }

        return record;
    }
}

export default BaseMapper;
