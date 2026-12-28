
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    DecisionStatus
} from "../common/Enums.js";

class ProjectDecision extends BaseEntity {

    #projectId;
    #description;
    #recordedBy;
    #status;
    #createdAt;

    constructor({
        decisionId,
        projectId,
        description,
        recordedBy,
        status = DecisionStatus.PENDING,
        createdAt = new Date().toISOString()
    }) {
        super(decisionId);

        this.#projectId = Validator.uuid(
            projectId,
            "Project ID"
        );

        this.#description = Validator.string(
            description,
            "Decision description"
        );

        this.#recordedBy = Validator.uuid(
            recordedBy,
            "Recorded by"
        );

        this.#status = Validator.enum(
            status,
            DecisionStatus,
            "Decision status"
        );

        this.#createdAt = Validator.date(
            createdAt,
            "Creation date"
        );
    }

    get decisionId() {
        return this.id;
    }

    get projectId() {
        return this.#projectId;
    }

    get description() {
        return this.#description;
    }

    get recordedBy() {
        return this.#recordedBy;
    }

    get status() {
        return this.#status;
    }

    get createdAt() {
        return this.#createdAt;
    }

    isPending() {
        return this.#status === DecisionStatus.PENDING;
    }

    isApproved() {
        return this.#status === DecisionStatus.APPROVED;
    }

    isRejected() {
        return this.#status === DecisionStatus.REJECTED;
    }

    #ensurePending() {

        if (!this.isPending()) {
            throw new DomainError(
                "Finalised decisions cannot be modified",
                "DECISION_FINALISED"
            );
        }
    }

    updateDescription(description) {

        this.#ensurePending();

        this.#description = Validator.string(
            description,
            "Decision description"
        );
    }

    approve() {

        this.#ensurePending();

        this.#status = DecisionStatus.APPROVED;
    }

    reject() {

        this.#ensurePending();

        this.#status = DecisionStatus.REJECTED;
    }

    toJSON() {
        return {
            decisionId: this.decisionId,
            projectId: this.#projectId,
            description: this.#description,
            recordedBy: this.#recordedBy,
            status: this.#status,
            createdAt: this.#createdAt
        };
    }
}

export default ProjectDecision;
