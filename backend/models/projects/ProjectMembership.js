
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import { PersonRole } from "../common/Enums.js";

class ProjectMembership extends BaseEntity {

    #personId;
    #projectId;
    #role;
    #joinedAt;
    #isActive;

    constructor({
        membershipId,
        personId,
        projectId,
        role,
        joinedAt = new Date().toISOString(),
        isActive = true
    }) {
        super(membershipId);

        this.#personId = Validator.uuid(
            personId,
            "Person ID"
        );

        this.#projectId = Validator.uuid(
            projectId,
            "Project ID"
        );

        this.#role = Validator.enum(
            role,
            PersonRole,
            "Membership role"
        );

        this.#joinedAt = Validator.date(
            joinedAt,
            "Joining date"
        );

        this.#isActive = Validator.boolean(
            isActive,
            "Membership status"
        );
    }

    get membershipId() {
        return this.id;
    }

    get personId() {
        return this.#personId;
    }

    get projectId() {
        return this.#projectId;
    }

    get role() {
        return this.#role;
    }

    get joinedAt() {
        return this.#joinedAt;
    }

    get isActive() {
        return this.#isActive;
    }

    changeRole(role) {
        this.#role = Validator.enum(
            role,
            PersonRole,
            "Membership role"
        );
    }

    activate() {
        this.#isActive = true;
    }

    deactivate() {
        this.#isActive = false;
    }

    hasRole(role) {
        return this.#isActive && this.#role === role;
    }

    toJSON() {
        return {
            membershipId: this.membershipId,
            personId: this.#personId,
            projectId: this.#projectId,
            role: this.#role,
            joinedAt: this.#joinedAt,
            isActive: this.#isActive
        };
    }
}

export default ProjectMembership;
