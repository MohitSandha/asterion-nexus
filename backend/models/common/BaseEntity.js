
import { randomUUID } from "node:crypto";
import Validator from "./Validator.js";
import DomainError from "./DomainError.js";

class BaseEntity {

    #id;

    constructor(id = randomUUID()) {

        if (new.target === BaseEntity) {
            throw new DomainError(
                "BaseEntity cannot be instantiated directly",
                "ABSTRACT_CLASS"
            );
        }

        this.#id = Validator.uuid(id, "Entity ID");
    }

    get id() {
        return this.#id;
    }

    equals(other) {

        if (!(other instanceof BaseEntity)) {
            return false;
        }

        return (
            this.constructor === other.constructor &&
            this.id === other.id
        );
    }

    toJSON() {
        return {
            id: this.#id
        };
    }
}

export default BaseEntity;
