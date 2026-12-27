
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";
import { ProjectStatus } from "../common/Enums.js";

class Project extends BaseEntity {

    #name;
    #description;
    #status;
    #createdAt;

    constructor({
        projectId,
        name,
        description = null,
        status = ProjectStatus.ACTIVE,
        createdAt = new Date().toISOString()
    }) {
        super(projectId);

        this.#name = Validator.string(
            name,
            "Project name"
        );

        this.#description = description === null
            ? null
            : Validator.string(
                description,
                "Project description"
            );

        this.#status = Validator.enum(
            status,
            ProjectStatus,
            "Project status"
        );

        this.#createdAt = Validator.date(
            createdAt,
            "Creation date"
        );
    }

    get projectId() {
        return this.id;
    }

    get name() {
        return this.#name;
    }

    get description() {
        return this.#description;
    }

    get status() {
        return this.#status;
    }

    get createdAt() {
        return this.#createdAt;
    }

    rename(name) {
        this.#ensureNotArchived();

        this.#name = Validator.string(
            name,
            "Project name"
        );
    }

    updateDescription(description) {
        this.#ensureNotArchived();

        this.#description = description === null
            ? null
            : Validator.string(
                description,
                "Project description"
            );
    }

    isActive() {
        return this.#status === ProjectStatus.ACTIVE;
    }

    complete() {

        if (!this.isActive()) {
            throw new DomainError(
                "Only active projects can be completed",
                "INVALID_PROJECT_TRANSITION"
            );
        }

        this.#status = ProjectStatus.COMPLETED;
    }

    archive() {

        if (this.#status !== ProjectStatus.COMPLETED) {
            throw new DomainError(
                "Only completed projects can be archived",
                "INVALID_PROJECT_TRANSITION"
            );
        }

        this.#status = ProjectStatus.ARCHIVED;
    }

    #ensureNotArchived() {

        if (this.#status === ProjectStatus.ARCHIVED) {
            throw new DomainError(
                "Archived projects cannot be modified",
                "PROJECT_ARCHIVED"
            );
        }
    }

    toJSON() {
        return {
            projectId: this.projectId,
            name: this.#name,
            description: this.#description,
            status: this.#status,
            createdAt: this.#createdAt
        };
    }
}

export default Project;
