
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";

class SpecialistProfile extends BaseEntity {

    #personId;
    #expertise;
    #experienceYears;
    #isActive;

    constructor({
        specialistId,
        personId,
        expertise,
        experienceYears = null,
        isActive = true
    }) {
        super(specialistId);

        this.#personId = Validator.uuid(
            personId, "Person ID"
        );

        this.#expertise = Validator.string(
            expertise, "Specialist expertise"
        );

        this.#experienceYears = experienceYears === null
            ? null
            : Validator.integer(
                experienceYears, "Experience years"
            );

        this.#isActive = Validator.boolean(
            isActive, "Specialist status"
        );
    }

    get specialistId() {
        return this.id;
    }

    get personId() {
        return this.#personId;
    }

    get expertise() {
        return this.#expertise;
    }

    get experienceYears() {
        return this.#experienceYears;
    }

    get isActive() {
        return this.#isActive;
    }

    updateExpertise(expertise) {

        this.#expertise = Validator.string(
            expertise, "Specialist expertise"
        );
    }

    updateExperience(years) {

        this.#experienceYears = Validator.integer(
            years, "Experience years"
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
            specialistId: this.specialistId,
            personId: this.#personId,
            expertise: this.#expertise,
            experienceYears: this.#experienceYears,
            isActive: this.#isActive
        };
    }
}

export default SpecialistProfile;
