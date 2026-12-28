
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import { ReviewOutcome } from "../common/Enums.js";

class ReviewDecision extends BaseEntity {

    #versionId;
    #reviewerId;
    #decision;
    #comments;
    #reviewDate;

    constructor({
        reviewId,
        versionId,
        reviewerId,
        decision,
        comments = null,
        reviewDate = new Date().toISOString()
    }) {
        super(reviewId);

        this.#versionId = Validator.uuid(
            versionId, "Version ID"
        );

        this.#reviewerId = Validator.uuid(
            reviewerId, "Reviewer ID"
        );

        this.#decision = Validator.enum(
            decision,
            ReviewOutcome,
            "Review decision"
        );

        this.#comments = comments === null
            ? null
            : Validator.string(
                comments, "Review comments"
            );

        this.#reviewDate = Validator.date(
            reviewDate, "Review date"
        );
    }

    get reviewId() {
        return this.id;
    }

    get versionId() {
        return this.#versionId;
    }

    get reviewerId() {
        return this.#reviewerId;
    }

    get decision() {
        return this.#decision;
    }

    get comments() {
        return this.#comments;
    }

    get reviewDate() {
        return this.#reviewDate;
    }

    isApproved() {
        return this.#decision === ReviewOutcome.APPROVED;
    }

    toJSON() {
        return {
            reviewId: this.reviewId,
            versionId: this.#versionId,
            reviewerId: this.#reviewerId,
            decision: this.#decision,
            comments: this.#comments,
            reviewDate: this.#reviewDate
        };
    }
}

export default ReviewDecision;
