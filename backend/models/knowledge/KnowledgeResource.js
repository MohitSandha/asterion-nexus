
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";

import {
    ResourceClassification
} from "../common/Enums.js";

class KnowledgeResource extends BaseEntity {

    #title;
    #description;
    #ownerId;
    #classification;
    #createdAt;

    constructor({
        resourceId,
        title,
        description = null,
        ownerId,
        classification = ResourceClassification.INTERNAL,
        createdAt = new Date().toISOString()
    }) {
        super(resourceId);

        this.#title = Validator.string(
            title, "Resource title"
        );

        this.#description = description === null
            ? null
            : Validator.string(
                description, "Resource description"
            );

        this.#ownerId = Validator.uuid(
            ownerId, "Owner ID"
        );

        this.#classification = Validator.enum(
            classification,
            ResourceClassification,
            "Resource classification"
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );
    }

    get resourceId() {
        return this.id;
    }

    get title() {
        return this.#title;
    }

    get description() {
        return this.#description;
    }

    get ownerId() {
        return this.#ownerId;
    }

    get classification() {
        return this.#classification;
    }

    get createdAt() {
        return this.#createdAt;
    }

    rename(title) {
        this.#title = Validator.string(
            title, "Resource title"
        );
    }

    updateDescription(description) {
        this.#description = description === null
            ? null
            : Validator.string(
                description, "Resource description"
            );
    }

    changeClassification(classification) {
        this.#classification = Validator.enum(
            classification,
            ResourceClassification,
            "Resource classification"
        );
    }

    isConfidential() {
        return this.#classification ===
            ResourceClassification.CONFIDENTIAL;
    }

    toJSON() {
        return {
            resourceId: this.resourceId,
            title: this.#title,
            description: this.#description,
            ownerId: this.#ownerId,
            classification: this.#classification,
            createdAt: this.#createdAt
        };
    }
}

export default KnowledgeResource;
