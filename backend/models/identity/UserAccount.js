
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";

class UserAccount extends BaseEntity {

    #personId;
    #email;
    #passwordHash;
    #isActive;
    #createdAt;

    constructor({
        accountId,
        personId,
        email,
        passwordHash,
        isActive = true,
        createdAt = new Date().toISOString()
    }) {
        super(accountId);

        this.#personId = Validator.uuid(
            personId,
            "Person ID"
        );

        this.#email = Validator.email(email);

        this.#passwordHash = Validator.string(
            passwordHash,
            "Password hash"
        );

        this.#isActive = Validator.boolean(
            isActive,
            "Account status"
        );

        this.#createdAt = Validator.date(
            createdAt,
            "Creation date"
        );
    }

    get accountId() {
        return this.id;
    }

    get personId() {
        return this.#personId;
    }

    get email() {
        return this.#email;
    }

    get passwordHash() {
        return this.#passwordHash;
    }

    get isActive() {
        return this.#isActive;
    }

    get createdAt() {
        return this.#createdAt;
    }

    changeEmail(email) {
        this.#email = Validator.email(email);
    }

    changePasswordHash(passwordHash) {
        this.#passwordHash = Validator.string(
            passwordHash,
            "Password hash"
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
            accountId: this.accountId,
            personId: this.#personId,
            email: this.#email,
            isActive: this.#isActive,
            createdAt: this.#createdAt
        };
    }
}

export default UserAccount;
