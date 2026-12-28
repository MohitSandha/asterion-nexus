
import Validator from "../common/Validator.js";

class ProjectResource {

    #projectId;
    #resourceId;
    #linkedAt;

    constructor({
        projectId,
        resourceId,
        linkedAt = new Date().toISOString()
    }) {

        this.#projectId = Validator.uuid(
            projectId, "Project ID"
        );

        this.#resourceId = Validator.uuid(
            resourceId, "Resource ID"
        );

        this.#linkedAt = Validator.date(
            linkedAt, "Linked date"
        );
    }

    get projectId() {
        return this.#projectId;
    }

    get resourceId() {
        return this.#resourceId;
    }

    get linkedAt() {
        return this.#linkedAt;
    }

    equals(other) {

        return (
            other instanceof ProjectResource &&
            this.#projectId === other.projectId &&
            this.#resourceId === other.resourceId
        );
    }

    toJSON() {
        return {
            projectId: this.#projectId,
            resourceId: this.#resourceId,
            linkedAt: this.#linkedAt
        };
    }
}

export default ProjectResource;
