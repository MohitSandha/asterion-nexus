
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import SpecialistProfile from
    "../models/specialists/SpecialistProfile.js";

import Certification from
    "../models/specialists/Certification.js";

import SpecialistReservation from
    "../models/specialists/SpecialistReservation.js";

import ClientAcceptance from
    "../models/specialists/ClientAcceptance.js";

import DomainError from
    "../models/common/DomainError.js";

import {
    ReservationStatus,
    AcceptanceOutcome
} from "../models/common/Enums.js";

// Test helpers

function createSpecialist(overrides = {}) {
    return new SpecialistProfile({
        personId: randomUUID(),
        expertise: "Structural Engineering",
        experienceYears: 8,
        ...overrides
    });
}

function createCertification(overrides = {}) {
    return new Certification({
        specialistId: randomUUID(),
        name: "Engineering Certificate",
        issuedDate: "2025-01-01",
        expiryDate: "2027-01-06",
        ...overrides
    });
}

function createReservation(overrides = {}) {
    return new SpecialistReservation({
        specialistId: randomUUID(),
        projectId: randomUUID(),
        requestedBy: randomUUID(),
        startTime: "2027-01-04T09:00:00Z",
        endTime: "2027-01-04T13:00:00Z",
        ...overrides
    });
}

function createAcceptance(
    reservation,
    overrides = {}
) {
    return new ClientAcceptance({
        reservationId: reservation.reservationId,
        specialistId: reservation.specialistId,
        reservationRevision: reservation.revisionNumber,
        clientId: randomUUID(),
        decision: AcceptanceOutcome.ACCEPTED,
        ...overrides
    });
}

// SpecialistProfile tests

test("Create active specialist profile", () => {

    const specialist = createSpecialist();

    assert.equal(specialist.isActive, true);
    assert.equal(specialist.experienceYears, 8);
});

test("Reject negative experience", () => {

    assert.throws(() => {
        createSpecialist({ experienceYears: -1 });
    }, DomainError);
});

test("Reject empty specialist expertise", () => {

    assert.throws(() => {
        createSpecialist({ expertise: "" });
    }, DomainError);
});

test("Update specialist expertise", () => {

    const specialist = createSpecialist();

    specialist.updateExpertise("Civil Engineering");

    assert.equal(
        specialist.expertise,
        "Civil Engineering"
    );
});

test("Deactivate and reactivate specialist", () => {

    const specialist = createSpecialist();

    specialist.deactivate();
    assert.equal(specialist.isActive, false);

    specialist.activate();
    assert.equal(specialist.isActive, true);
});

// Certification tests

test("Create valid certification", () => {

    const certification = createCertification();

    assert.equal(
        certification.name,
        "Engineering Certificate"
    );
});

test("Reject reversed certification dates", () => {

    assert.throws(() => {
        createCertification({
            expiryDate: "2024-01-01"
        });
    }, DomainError);
});

test("Reject invalid calendar date", () => {

    assert.throws(() => {
        createCertification({
            expiryDate: "2027-02-30"
        });
    }, DomainError);
});

test("Certification valid on assignment date", () => {

    const certification = createCertification();

    assert.equal(
        certification.isValid("2027-01-04"),
        true
    );
});

test("Certification invalid before issue date", () => {

    const certification = createCertification();

    assert.equal(
        certification.isValid("2024-12-31"),
        false
    );
});

test("Certification invalid after expiry date", () => {

    const certification = createCertification();

    assert.equal(
        certification.isValid("2027-01-07"),
        false
    );
});

test("Certification valid on expiry date", () => {

    const certification = createCertification();

    assert.equal(
        certification.isValid("2027-01-06T17:00:00Z"),
        true
    );
});

test("Certification covers entire assignment", () => {

    const certification = createCertification();

    assert.equal(
        certification.isValidThroughout(
            "2027-01-04T09:00:00Z",
            "2027-01-06T17:00:00Z"
        ),
        true
    );
});

test("Certification expires during assignment", () => {

    const certification = createCertification();

    assert.equal(
        certification.isValidThroughout(
            "2027-01-04T09:00:00Z",
            "2027-01-08T17:00:00Z"
        ),
        false
    );
});

// SpecialistReservation tests

test("Create pending reservation", () => {

    const reservation = createReservation();

    assert.equal(
        reservation.status,
        ReservationStatus.PENDING
    );

    assert.equal(reservation.revisionNumber, 1);
});

test("Reject reversed reservation interval", () => {

    assert.throws(() => {
        createReservation({
            endTime: "2027-01-04T08:00:00Z"
        });
    }, DomainError);
});

test("Reject zero-duration reservation", () => {

    assert.throws(() => {
        createReservation({
            endTime: "2027-01-04T09:00:00Z"
        });
    }, DomainError);
});

test("Calculate reservation duration", () => {

    const reservation = createReservation();

    assert.equal(
        reservation.getDurationHours(),
        4
    );
});

test("Detect overlapping reservations", () => {

    const first = createReservation();

    const second = createReservation({
        specialistId: first.specialistId,
        startTime: "2027-01-04T11:00:00Z",
        endTime: "2027-01-04T15:00:00Z"
    });

    assert.equal(first.overlaps(second), true);
});

test("Permit adjacent reservation intervals", () => {

    const first = createReservation();

    const second = createReservation({
        specialistId: first.specialistId,
        startTime: "2027-01-04T13:00:00Z",
        endTime: "2027-01-04T17:00:00Z"
    });

    assert.equal(first.overlaps(second), false);
});

test("Different specialists do not conflict", () => {

    const first = createReservation();
    const second = createReservation();

    assert.equal(first.overlaps(second), false);
});

test("Reservation does not conflict with itself", () => {

    const reservation = createReservation();

    assert.equal(
        reservation.overlaps(reservation),
        false
    );
});

test("Confirm reservation without required acceptance", () => {

    const reservation = createReservation({
        requiresAcceptance: false
    });

    reservation.confirm();

    assert.equal(reservation.isConfirmed(), true);
});

test("Prevent confirmation without required acceptance", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    assert.throws(() => {
        reservation.confirm();
    }, {
        code: "CLIENT_ACCEPTANCE_REQUIRED"
    });
});

test("Confirm reservation with matching acceptance", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    reservation.confirm(
        createAcceptance(reservation)
    );

    assert.equal(reservation.isConfirmed(), true);
});

test("Reject acceptance for another specialist", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    const acceptance = createAcceptance(
        reservation,
        { specialistId: randomUUID() }
    );

    assert.throws(() => {
        reservation.confirm(acceptance);
    }, DomainError);
});

test("Reject acceptance for another reservation", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    const acceptance = createAcceptance(
        reservation,
        { reservationId: randomUUID() }
    );

    assert.equal(
        reservation.hasValidAcceptance(acceptance),
        false
    );
});

test("Reject negative client decision", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    const acceptance = createAcceptance(
        reservation,
        { decision: AcceptanceOutcome.REJECTED }
    );

    assert.throws(() => {
        reservation.confirm(acceptance);
    }, DomainError);
});

test("Amend reservation and increment revision", () => {

    const reservation = createReservation();

    reservation.amend({
        endTime: "2027-01-04T15:00:00Z"
    });

    assert.equal(reservation.revisionNumber, 2);
    assert.equal(reservation.getDurationHours(), 6);
});

test("Amendment invalidates previous acceptance", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    const acceptance = createAcceptance(reservation);

    reservation.amend({
        specialistId: randomUUID()
    });

    assert.equal(
        reservation.hasValidAcceptance(acceptance),
        false
    );
});

test("Date amendment invalidates previous acceptance", () => {

    const reservation = createReservation({
        requiresAcceptance: true
    });

    const acceptance = createAcceptance(reservation);

    reservation.amend({
        endTime: "2027-01-04T16:00:00Z"
    });

    assert.equal(
        reservation.hasValidAcceptance(acceptance),
        false
    );
});

test("Unchanged amendment preserves revision", () => {

    const reservation = createReservation();

    assert.equal(reservation.amend(), false);
    assert.equal(reservation.revisionNumber, 1);
});

test("Prevent amendment of confirmed reservation", () => {

    const reservation = createReservation();

    reservation.confirm();

    assert.throws(() => {
        reservation.amend({
            specialistId: randomUUID()
        });
    }, DomainError);
});

test("Reject pending reservation", () => {

    const reservation = createReservation();

    reservation.reject();

    assert.equal(
        reservation.status,
        ReservationStatus.REJECTED
    );
});

test("Cancel confirmed reservation", () => {

    const reservation = createReservation();

    reservation.confirm();
    reservation.cancel();

    assert.equal(
        reservation.status,
        ReservationStatus.CANCELLED
    );
});

test("Prevent confirmation of cancelled reservation", () => {

    const reservation = createReservation();

    reservation.cancel();

    assert.throws(() => {
        reservation.confirm();
    }, DomainError);
});

// ClientAcceptance tests

test("Identify accepted client decision", () => {

    const acceptance = createAcceptance(
        createReservation()
    );

    assert.equal(acceptance.isAccepted(), true);
});

test("Identify rejected client decision", () => {

    const acceptance = createAcceptance(
        createReservation(),
        { decision: AcceptanceOutcome.REJECTED }
    );

    assert.equal(acceptance.isAccepted(), false);
});

test("Reject invalid acceptance revision", () => {

    assert.throws(() => {
        createAcceptance(
            createReservation(),
            { reservationRevision: 0 }
        );
    }, DomainError);
});

test("Match acceptance to reservation identity", () => {

    const reservation = createReservation();
    const acceptance = createAcceptance(reservation);

    assert.equal(
        acceptance.matchesReservation(reservation),
        true
    );
});
