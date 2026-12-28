
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    Permission,
    PolicyEffect
} from "../common/Enums.js";

class AccessPolicy extends BaseEntity {

    #personId;
    #projectId;
    #resourceId;
    #permission;
    #effect;
    #isActive;
    #createdAt;

    constructor({
        policyId,
        personId,
        projectId = null,
        resourceId = null,
        permission,
        effect,
        isActive = true,
        createdAt = new Date().toISOString()
    }) {
        super(policyId);

        this.#personId = Validator.uuid(
            personId, "Person ID"
        );

        this.#projectId = projectId === null
            ? null
            : Validator.uuid(projectId, "Project ID");

        this.#resourceId = resourceId === null
            ? null
            : Validator.uuid(resourceId, "Resource ID");

        if (
            this.#projectId === null &&
            this.#resourceId === null
        ) {
            throw new DomainError(
                "Access policy requires a project or resource",
                "INVALID_POLICY_SCOPE"
            );
        }

        this.#permission = Validator.enum(
            permission,
            Permission,
            "Permission"
        );

        this.#effect = Validator.enum(
            effect,
            PolicyEffect,
            "Policy effect"
        );

        this.#isActive = Validator.boolean(
            isActive, "Policy status"
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );
    }

    get policyId() {
        return this.id;
    }

    get personId() {
        return this.#personId;
    }

    get projectId() {
        return this.#projectId;
    }

    get resourceId() {
        return this.#resourceId;
    }

    get permission() {
        return this.#permission;
    }

    get effect() {
        return this.#effect;
    }

    get isActive() {
        return this.#isActive;
    }

    get createdAt() {
        return this.#createdAt;
    }

    isAllow() {
        return this.#effect === PolicyEffect.ALLOW;
    }

    isDeny() {
        return this.#effect === PolicyEffect.DENY;
    }

    appliesTo({
        personId,
        projectId = null,
        resourceId = null,
        permission
    }) {

        if (!this.#isActive) {
            return false;
        }

        if (
            this.#personId !== personId ||
            this.#permission !== permission
        ) {
            return false;
        }

        if (
            this.#projectId !== null &&
            this.#projectId !== projectId
        ) {
            return false;
        }

        if (
            this.#resourceId !== null &&
            this.#resourceId !== resourceId
        ) {
            return false;
        }

        return true;
    }

    activate() {
        this.#isActive = true;
    }

    deactivate() {
        this.#isActive = false;
    }

    toJSON() {
        return {
            policyId: this.policyId,
            personId: this.#personId,
            projectId: this.#projectId,
            resourceId: this.#resourceId,
            permission: this.#permission,
            effect: this.#effect,
            isActive: this.#isActive,
            createdAt: this.#createdAt
        };
    }
}

export default AccessPolicy;
