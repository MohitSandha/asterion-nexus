
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";

import {
    AcceptanceOutcome
} from "../common/Enums.js";

class ClientAcceptance extends BaseEntity {

    #reservationId;
    #specialistId;
    #reservationRevision;
    #clientId;
    #decision;
    #comments;
    #decisionDate;

    constructor({
        acceptanceId,
        reservationId,
        specialistId,
        reservationRevision,
        clientId,
        decision,
        comments = null,
        decisionDate = new Date().toISOString()
    }) {
        super(acceptanceId);

        this.#reservationId = Validator.uuid(
            reservationId, "Reservation ID"
        );

        this.#specialistId = Validator.uuid(
            specialistId, "Specialist ID"
        );

        this.#reservationRevision = Validator.integer(
            reservationRevision,
            "Reservation revision",
            1
        );

        this.#clientId = Validator.uuid(
            clientId, "Client ID"
        );

        this.#decision = Validator.enum(
            decision,
            AcceptanceOutcome,
            "Client decision"
        );

        this.#comments = comments === null
            ? null
            : Validator.string(
                comments, "Client comments"
            );

        this.#decisionDate = Validator.date(
            decisionDate, "Decision date"
        );
    }

    get acceptanceId() {
        return this.id;
    }

    get reservationId() {
        return this.#reservationId;
    }

    get specialistId() {
        return this.#specialistId;
    }

    get reservationRevision() {
        return this.#reservationRevision;
    }

    get clientId() {
        return this.#clientId;
    }

    get decision() {
        return this.#decision;
    }

    get comments() {
        return this.#comments;
    }

    get decisionDate() {
        return this.#decisionDate;
    }

    isAccepted() {
        return this.#decision ===
            AcceptanceOutcome.ACCEPTED;
    }

    matchesReservation(reservation) {

        return (
            reservation != null &&
            this.#reservationId === reservation.reservationId &&
            this.#specialistId === reservation.specialistId &&
            this.#reservationRevision === reservation.revisionNumber
        );
    }

    toJSON() {
        return {
            acceptanceId: this.acceptanceId,
            reservationId: this.#reservationId,
            specialistId: this.#specialistId,
            reservationRevision: this.#reservationRevision,
            clientId: this.#clientId,
            decision: this.#decision,
            comments: this.#comments,
            decisionDate: this.#decisionDate
        };
    }
}

export default ClientAcceptance;
