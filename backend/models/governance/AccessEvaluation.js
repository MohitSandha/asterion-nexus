
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    AccessDecision,
    AuthorityStatus
} from "../common/Enums.js";

class AccessEvaluation {

    #decision;
    #reason;
    #authorityStatus;
    #evaluatedAt;

    constructor({
        decision,
        reason,
        authorityStatus = AuthorityStatus.UNKNOWN,
        evaluatedAt = new Date().toISOString()
    }) {

        this.#decision = Validator.enum(
            decision,
            AccessDecision,
            "Access decision"
        );

        this.#reason = Validator.string(
            reason, "Decision reason"
        );

        this.#authorityStatus = Validator.enum(
            authorityStatus,
            AuthorityStatus,
            "Authority status"
        );

        this.#evaluatedAt = Validator.date(
            evaluatedAt, "Evaluation date"
        );

        if (
            this.#decision === AccessDecision.GRANTED &&
            this.#authorityStatus !== AuthorityStatus.VERIFIED
        ) {
            throw new DomainError(
                "Access requires verified authority",
                "UNVERIFIED_AUTHORITY"
            );
        }

        Object.freeze(this);
    }

    get decision() {
        return this.#decision;
    }

    get reason() {
        return this.#reason;
    }

    get authorityStatus() {
        return this.#authorityStatus;
    }

    get evaluatedAt() {
        return this.#evaluatedAt;
    }

    isGranted() {
        return this.#decision === AccessDecision.GRANTED;
    }

    isDenied() {
        return this.#decision === AccessDecision.DENIED;
    }

    static grant(reason = "Permission verified") {

        return new AccessEvaluation({
            decision: AccessDecision.GRANTED,
            reason,
            authorityStatus: AuthorityStatus.VERIFIED
        });
    }

    static deny(
        reason = "Access denied",
        authorityStatus = AuthorityStatus.UNKNOWN
    ) {

        return new AccessEvaluation({
            decision: AccessDecision.DENIED,
            reason,
            authorityStatus
        });
    }

    toJSON() {
        return {
            decision: this.#decision,
            reason: this.#reason,
            authorityStatus: this.#authorityStatus,
            evaluatedAt: this.#evaluatedAt
        };
    }
}

export default AccessEvaluation;
