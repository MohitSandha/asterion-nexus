
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";

import {
    RestrictionType
} from "../common/Enums.js";

class ResourceRestriction extends BaseEntity {

    #resourceId;
    #restrictionType;
    #reason;
    #imposedBy;
    #isActive;
    #createdAt;

    constructor({
        restrictionId,
        resourceId,
        restrictionType,
        reason,
        imposedBy,
        isActive = true,
        createdAt = new Date().toISOString()
    }) {
        super(restrictionId);

        this.#resourceId = Validator.uuid(
            resourceId, "Resource ID"
        );

        this.#restrictionType = Validator.enum(
            restrictionType,
            RestrictionType,
            "Restriction type"
        );

        this.#reason = Validator.string(
            reason, "Restriction reason"
        );

        this.#imposedBy = Validator.uuid(
            imposedBy, "Imposed by"
        );

        this.#isActive = Validator.boolean(
            isActive, "Restriction status"
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );
    }

    get restrictionId() {
        return this.id;
    }

    get resourceId() {
        return this.#resourceId;
    }

    get restrictionType() {
        return this.#restrictionType;
    }

    get reason() {
        return this.#reason;
    }

    get imposedBy() {
        return this.#imposedBy;
    }

    get isActive() {
        return this.#isActive;
    }

    get createdAt() {
        return this.#createdAt;
    }

    appliesTo(resourceId) {

        return (
            this.#isActive &&
            this.#resourceId === resourceId
        );
    }

    activate() {
        this.#isActive = true;
    }

    deactivate() {
        this.#isActive = false;
    }

    toJSON() {
        return {
            restrictionId: this.restrictionId,
            resourceId: this.#resourceId,
            restrictionType: this.#restrictionType,
            reason: this.#reason,
            imposedBy: this.#imposedBy,
            isActive: this.#isActive,
            createdAt: this.#createdAt
        };
    }
}

export default ResourceRestriction;
