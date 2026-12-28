
import { randomUUID } from "node:crypto";

import SpecialistProfile from
    "../models/specialists/SpecialistProfile.js";

import Certification from
    "../models/specialists/Certification.js";

import SpecialistReservation from
    "../models/specialists/SpecialistReservation.js";

import ClientAcceptance from
    "../models/specialists/ClientAcceptance.js";

import {
    AcceptanceOutcome
} from "../models/common/Enums.js";

const specialist = new SpecialistProfile({
    personId: randomUUID(),
    expertise: "Structural Engineering",
    experienceYears: 8
});

const certification = new Certification({
    specialistId: specialist.specialistId,
    name: "Structural Engineering Certificate",
    issuedDate: "2025-01-01",
    expiryDate: "2028-12-31"
});

const reservation = new SpecialistReservation({
    specialistId: specialist.specialistId,
    projectId: randomUUID(),
    requestedBy: randomUUID(),
    startTime: "2027-01-04T09:00:00Z",
    endTime: "2027-01-04T13:00:00Z",
    requiresAcceptance: true
});

console.log(
    "Certification valid:",
    certification.isValidThroughout(
        reservation.startTime,
        reservation.endTime
    )
);

console.log(
    "Assignment duration:",
    reservation.getDurationHours(),
    "hours"
);

try {
    reservation.confirm();
} catch (error) {
    console.log(
        "Confirmation rejected:",
        error.message
    );
}

const acceptance = new ClientAcceptance({
    reservationId: reservation.reservationId,
    specialistId: reservation.specialistId,
    reservationRevision: reservation.revisionNumber,
    clientId: randomUUID(),
    decision: AcceptanceOutcome.ACCEPTED
});

console.log(
    "Original acceptance valid:",
    reservation.hasValidAcceptance(acceptance)
);

// Amend the assignment interval.

reservation.amend({
    endTime: "2027-01-04T14:00:00Z"
});

console.log(
    "Reservation revision:",
    reservation.revisionNumber
);

console.log(
    "Previous acceptance valid:",
    reservation.hasValidAcceptance(acceptance)
);

const newAcceptance = new ClientAcceptance({
    reservationId: reservation.reservationId,
    specialistId: reservation.specialistId,
    reservationRevision: reservation.revisionNumber,
    clientId: acceptance.clientId,
    decision: AcceptanceOutcome.ACCEPTED
});

// Domain-level confirmation demonstration only.

reservation.confirm(newAcceptance);

console.log(
    "Reservation status:",
    reservation.status
);

const conflictingReservation =
    new SpecialistReservation({
        specialistId: specialist.specialistId,
        projectId: randomUUID(),
        requestedBy: randomUUID(),
        startTime: "2027-01-04T12:00:00Z",
        endTime: "2027-01-04T16:00:00Z"
    });

console.log(
    "Overlapping reservation:",
    reservation.overlaps(conflictingReservation)
);
