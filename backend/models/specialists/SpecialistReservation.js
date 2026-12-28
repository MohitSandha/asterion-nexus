
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import ClientAcceptance from "./ClientAcceptance.js";

import {
    ReservationStatus
} from "../common/Enums.js";

class SpecialistReservation extends BaseEntity {

    #specialistId;
    #projectId;
    #requestedBy;
    #startTime;
    #endTime;
    #status;
    #requiresAcceptance;
    #revisionNumber;
    #createdAt;

    constructor({
        reservationId,
        specialistId,
        projectId,
        requestedBy,
        startTime,
        endTime,
        status = ReservationStatus.PENDING,
        requiresAcceptance = false,
        revisionNumber = 1,
        createdAt = new Date().toISOString()
    }) {
        super(reservationId);

        this.#specialistId = Validator.uuid(
            specialistId, "Specialist ID"
        );

        this.#projectId = Validator.uuid(
            projectId, "Project ID"
        );

        this.#requestedBy = Validator.uuid(
            requestedBy, "Requested by"
        );

        const range = Validator.dateRange(
            startTime, endTime
        );

        this.#startTime = range.start;
        this.#endTime = range.end;

        this.#status = Validator.enum(
            status,
            ReservationStatus,
            "Reservation status"
        );

        this.#requiresAcceptance = Validator.boolean(
            requiresAcceptance,
            "Requires client acceptance"
        );

        this.#revisionNumber = Validator.integer(
            revisionNumber,
            "Reservation revision",
            1
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );
    }

    get reservationId() {
        return this.id;
    }

    get specialistId() {
        return this.#specialistId;
    }

    get projectId() {
        return this.#projectId;
    }

    get requestedBy() {
        return this.#requestedBy;
    }

    get startTime() {
        return this.#startTime;
    }

    get endTime() {
        return this.#endTime;
    }

    get status() {
        return this.#status;
    }

    get requiresAcceptance() {
        return this.#requiresAcceptance;
    }

    get revisionNumber() {
        return this.#revisionNumber;
    }

    get createdAt() {
        return this.#createdAt;
    }

    isPending() {
        return this.#status ===
            ReservationStatus.PENDING;
    }

    isConfirmed() {
        return this.#status ===
            ReservationStatus.CONFIRMED;
    }

    #ensurePending() {

        if (!this.isPending()) {
            throw new DomainError(
                "Operation requires a pending reservation",
                "INVALID_RESERVATION_TRANSITION"
            );
        }
    }

    overlaps(other) {

        if (!(other instanceof SpecialistReservation)) {
            throw new DomainError(
                "A valid reservation is required",
                "INVALID_RESERVATION"
            );
        }

        if (
            this.reservationId === other.reservationId ||
            this.#specialistId !== other.specialistId
        ) {
            return false;
        }

        return (
            this.#startTime < other.endTime &&
            this.#endTime > other.startTime
        );
    }

    hasValidAcceptance(acceptance) {

        return (
            acceptance instanceof ClientAcceptance &&
            acceptance.isAccepted() &&
            acceptance.matchesReservation(this)
        );
    }

    amend({
        specialistId = this.#specialistId,
        startTime = this.#startTime,
        endTime = this.#endTime
    } = {}) {

        this.#ensurePending();

        const validatedSpecialist = Validator.uuid(
            specialistId, "Specialist ID"
        );

        const range = Validator.dateRange(
            startTime, endTime
        );

        const changed =
            validatedSpecialist !== this.#specialistId ||
            range.start !== this.#startTime ||
            range.end !== this.#endTime;

        if (!changed) {
            return false;
        }

        this.#specialistId = validatedSpecialist;
        this.#startTime = range.start;
        this.#endTime = range.end;

        this.#revisionNumber += 1;

        return true;
    }

    confirm(acceptance = null) {

        this.#ensurePending();

        if (
            this.#requiresAcceptance &&
            !this.hasValidAcceptance(acceptance)
        ) {
            throw new DomainError(
                "Valid client acceptance is required",
                "CLIENT_ACCEPTANCE_REQUIRED"
            );
        }

        // Eligibility, authorisation and availability
        // must be checked by the business component.

        this.#status = ReservationStatus.CONFIRMED;
    }

    reject() {

        this.#ensurePending();

        this.#status = ReservationStatus.REJECTED;
    }

    cancel() {

        if (!this.isPending() && !this.isConfirmed()) {
            throw new DomainError(
                "Reservation cannot be cancelled",
                "INVALID_RESERVATION_TRANSITION"
            );
        }

        this.#status = ReservationStatus.CANCELLED;
    }

    getDurationHours() {

        return (
            Date.parse(this.#endTime) -
            Date.parse(this.#startTime)
        ) / 3600000;
    }

    toJSON() {
        return {
            reservationId: this.reservationId,
            specialistId: this.#specialistId,
            projectId: this.#projectId,
            requestedBy: this.#requestedBy,
            startTime: this.#startTime,
            endTime: this.#endTime,
            status: this.#status,
            requiresAcceptance: this.#requiresAcceptance,
            revisionNumber: this.#revisionNumber,
            createdAt: this.#createdAt
        };
    }
}

export default SpecialistReservation;
