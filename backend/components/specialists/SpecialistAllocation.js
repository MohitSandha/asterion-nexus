import ISpecialistAllocation
    from "../../interfaces/business/ISpecialistAllocation.js";

import Certification
    from "../../models/specialists/Certification.js";

import SpecialistReservation
    from "../../models/specialists/SpecialistReservation.js";

import ClientAcceptance
    from "../../models/specialists/ClientAcceptance.js";

import DomainError
    from "../../models/common/DomainError.js";

import {
    Permission,
    AccessDecision
} from "../../models/common/Enums.js";


class SpecialistAllocation extends ISpecialistAllocation {

    constructor(repository, governance, audit) {

        super();

        this.repository = repository;
        this.governance = governance;
        this.audit = audit;
    }


    checkAccess(user, projectId, permission) {

        const decision = this.governance.evaluateAccess(
            user,
            projectId,
            permission
        );

        if (decision !== AccessDecision.GRANTED) {

            throw new DomainError(
                "Access denied",
                "ACCESS_DENIED"
            );
        }
    }


    // Internal eligibility checking
    isEligible(
        specialistId,
        startTime,
        endTime,
        excludedReservationId = null
    ) {

        const start = new Date(startTime);
        const end = new Date(endTime);

        if (
            !Number.isFinite(start.getTime()) ||
            !Number.isFinite(end.getTime()) ||
            start >= end
        ) {
            return false;
        }

        const specialist = this.repository
            .findById(specialistId);

        if (!specialist || specialist.is_active !== 1) {
            return false;
        }

        const certifications = this.repository
            .findCertifications(specialistId)
            .map(row => new Certification({

                certificationId: row.certification_id,
                specialistId: row.specialist_id,
                name: row.name,
                issuedDate: row.issued_date,
                expiryDate: row.expiry_date,
                issuingBody: row.issuing_body

            }));

        if (certifications.length === 0) {
            return false;
        }

        const qualified = certifications.every(
            certification =>
                certification.isValidThroughout(
                    start.toISOString(),
                    end.toISOString()
                )
        );

        if (!qualified) {
            return false;
        }

        const overlaps = this.repository
            .findOverlappingReservations(
                specialistId,
                start.toISOString(),
                end.toISOString(),
                excludedReservationId
            );

        return overlaps.length === 0;
    }


    // Public eligibility operation
    async checkEligibility(
        specialistId,
        startTime,
        endTime,
        context
    ) {

        this.checkAccess(
            context.user,
            context.projectId,
            Permission.RESERVE_SPECIALIST
        );

        return this.isEligible(
            specialistId,
            startTime,
            endTime
        );
    }
    async findSpecialists(context) {

    this.checkAccess(
        context.user,
        context.projectId,
        Permission.RESERVE_SPECIALIST
    );

    return this.repository.findAll().map(row => ({
        specialistId: row.specialist_id,
        name: row.name,
        expertise: row.expertise
    }));
}
async getReservations(context) {

    const { user, projectId } = context;

    // Only project managers and client representatives
    // can retrieve project reservations.
    if (
        user.role !== "project_manager" &&
        user.role !== "client_representative"
    ) {
        throw new DomainError(
            "Access denied",
            "ACCESS_DENIED"
        );
    }

    const permission =
        user.role === "project_manager"
            ? Permission.RESERVE_SPECIALIST
            : Permission.ACCEPT_RESERVATION;

    // Verify project access.
    if (
        this.governance.evaluateAccess(
            user,
            projectId,
            Permission.VIEW_PROJECT
        ) !== "granted"
    ) {
        throw new DomainError(
            "Project access denied",
            "ACCESS_DENIED"
        );
    }

    // Verify reservation permissions.
    if (
        this.governance.evaluateAccess(
            user,
            projectId,
            permission
        ) !== "granted"
    ) {
        throw new DomainError(
            "Reservation access denied",
            "ACCESS_DENIED"
        );
    }

    return this.repository.findReservationsByProject(
        projectId
    );
}
async createReservation(data, context) {

    return this.repository.transaction(() => {

        this.checkAccess(
            context.user,
            context.projectId,
            Permission.RESERVE_SPECIALIST
        );

        const reservation = new SpecialistReservation({
            specialistId: data.specialistId,
            projectId: context.projectId,
            requestedBy: context.user.personId,
            startTime: data.startTime,
            endTime: data.endTime,
            requiresAcceptance: true
        });

        if (!this.isEligible(
            reservation.specialistId,
            reservation.startTime,
            reservation.endTime
        )) {
            throw new DomainError(
                "Specialist is not eligible or available",
                "SPECIALIST_UNAVAILABLE"
            );
        }

        this.repository.createReservation(
            reservation.toJSON()
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: "reserve",
            entityType: "specialist_reservation",
            entityId: reservation.reservationId
        });

        return reservation.toJSON();
    });
}

getReservation(reservationId) {

    const row = this.repository
        .findReservationById(reservationId);

    if (!row) {
        throw new DomainError(
            "Reservation not found",
            "NOT_FOUND"
        );
    }

    return new SpecialistReservation({
        reservationId: row.reservation_id,
        specialistId: row.specialist_id,
        projectId: row.project_id,
        requestedBy: row.requested_by,
        startTime: row.start_time,
        endTime: row.end_time,
        status: row.status,
        requiresAcceptance: row.requires_acceptance === 1,
        revisionNumber: row.revision_number,
        createdAt: row.created_at
    });
}

async recordAcceptance(reservationId, data, context) {

    return this.repository.transaction(() => {

        const reservation = this.getReservation(
            reservationId
        );

        this.checkAccess(
            context.user,
            reservation.projectId,
            Permission.ACCEPT_RESERVATION
        );

        if (context.user.role !== "client_representative") {
            throw new DomainError(
                "Client representative required",
                "ACCESS_DENIED"
            );
        }

        if (!reservation.isPending()) {
            throw new DomainError(
                "Reservation is not pending",
                "INVALID_STATUS"
            );
        }

        const acceptance = new ClientAcceptance({
            reservationId: reservation.reservationId,
            specialistId: reservation.specialistId,
            reservationRevision: reservation.revisionNumber,
            clientId: context.user.personId,
            decision: data.decision,
            comments: data.comments ?? null
        });

        this.repository.addAcceptance(
            acceptance.toJSON()
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: acceptance.isAccepted()
                ? "approve"
                : "reject",
            entityType: "specialist_reservation",
            entityId: reservationId
        });

        return acceptance.toJSON();
    });
}

async confirmReservation(reservationId, context) {

    return this.repository.transaction(() => {

        const reservation = this.getReservation(
            reservationId
        );

        this.checkAccess(
            context.user,
            reservation.projectId,
            Permission.RESERVE_SPECIALIST
        );

        if (!reservation.isPending()) {
            throw new DomainError(
                "Reservation is not pending",
                "INVALID_STATUS"
            );
        }

        // Recheck eligibility before confirmation
        if (!this.isEligible(
            reservation.specialistId,
            reservation.startTime,
            reservation.endTime,
            reservationId
        )) {
            return false;
        }

        let acceptance = null;

        if (reservation.requiresAcceptance) {

            const rows = this.repository
                .findAcceptances(reservationId);

            const latest = rows.find(row =>
                row.specialist_id ===
                    reservation.specialistId &&
                row.reservation_revision ===
                    reservation.revisionNumber
            );

            if (!latest) {
                return false;
            }

            acceptance = new ClientAcceptance({
                acceptanceId: latest.acceptance_id,
                reservationId: latest.reservation_id,
                specialistId: latest.specialist_id,
                reservationRevision:
                    latest.reservation_revision,
                clientId: latest.client_id,
                decision: latest.decision,
                comments: latest.comments,
                decisionDate: latest.decision_date
            });

            if (!reservation.hasValidAcceptance(acceptance)) {
                return false;
            }

            // Recheck the client's current authority
            const clientDecision =
                this.governance.evaluateAccess(
                    {
                        personId: acceptance.clientId,
                        role: "client_representative"
                    },
                    reservation.projectId,
                    Permission.ACCEPT_RESERVATION
                );

            if (clientDecision !== AccessDecision.GRANTED) {
                return false;
            }
        }

        // Validate domain state transition
        reservation.confirm(acceptance);

        // Atomic database confirmation
        const confirmed = this.repository.tryConfirm(
            reservationId,
            reservation.revisionNumber
        );

        if (!confirmed) {
            return false;
        }

        this.audit.recordAction({
            personId: context.user.personId,
            action: "confirm",
            entityType: "specialist_reservation",
            entityId: reservationId
        });

        return true;
    });
}
async cancelReservation(reservationId, context) {

    return this.repository.transaction(() => {

        const reservation = this.getReservation(
            reservationId
        );

        this.checkAccess(
            context.user,
            reservation.projectId,
            Permission.RESERVE_SPECIALIST
        );

        reservation.cancel();

        this.repository.cancelReservation(
            reservationId
        );

        this.audit.recordAction({
            personId: context.user.personId,
            action: "cancel",
            entityType: "specialist_reservation",
            entityId: reservationId
        });

        return reservation.toJSON();
    });
}
}

export default SpecialistAllocation;