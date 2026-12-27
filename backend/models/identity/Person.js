
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import { PersonRole } from "../common/Enums.js";

class Person extends BaseEntity {

    #name;
    #role;
    #createdAt;

    constructor({
        personId,
        name,
        role,
        createdAt = new Date().toISOString()
    }) {
        super(personId);

        this.#name = Validator.string(name, "Person name");

        this.#role = Validator.enum(
            role,
            PersonRole,
            "Person role"
        );

        this.#createdAt = Validator.date(
            createdAt,
            "Creation date"
        );
    }

    get personId() {
        return this.id;
    }

    get name() {
        return this.#name;
    }

    get role() {
        return this.#role;
    }

    get createdAt() {
        return this.#createdAt;
    }

    rename(name) {
        this.#name = Validator.string(
            name,
            "Person name"
        );
    }

    changeRole(role) {
        this.#role = Validator.enum(
            role,
            PersonRole,
            "Person role"
        );
    }

    hasRole(role) {
        return this.#role === role;
    }

    toJSON() {
        return {
            personId: this.personId,
            name: this.#name,
            role: this.#role,
            createdAt: this.#createdAt
        };
    }
}

export default Person;
