
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import DocumentVersion from "../models/knowledge/DocumentVersion.js";
import ReviewDecision from "../models/knowledge/ReviewDecision.js";

import Certification from "../models/specialists/Certification.js";
import SpecialistReservation from "../models/specialists/SpecialistReservation.js";
import ClientAcceptance from "../models/specialists/ClientAcceptance.js";

import ManagementReport from "../models/reporting/ManagementReport.js";
import ReportMetric from "../models/reporting/ReportMetric.js";

import { ReportType } from "../models/common/Enums.js";

function createVersion() {

    return new DocumentVersion({
        resourceId: randomUUID(),
        versionNumber: 1,
        content: "Original engineering document",
        createdBy: randomUUID()
    });
}

function createReservation(overrides = {}) {

    return new SpecialistReservation({
        specialistId: randomUUID(),
        projectId: randomUUID(),
        requestedBy: randomUUID(),
        startTime: "2027-01-04T09:00:00Z",
        endTime: "2027-01-04T13:00:00Z",
        requiresAcceptance: true,
        ...overrides
    });
}

function createAcceptance(reservation, overrides = {}) {

    return new ClientAcceptance({
        reservationId: reservation.reservationId,
        specialistId: reservation.specialistId,
        reservationRevision: reservation.revisionNumber,
        clientId: randomUUID(),
        decision: "accepted",
        ...overrides
    });
}

// BR01: Preserve published document versions.

test("BR01: Published document cannot be edited", () => {

    const version = createVersion();

    version.submitForReview();

    version.applyReview(new ReviewDecision({
        versionId: version.versionId,
        reviewerId: randomUUID(),
        decision: "approved"
    }));

    version.publish();

    const originalHash = version.contentHash;

    assert.throws(() => {

        version.updateContent("Unauthorised modification");

    }, {
        code: "DOCUMENT_IMMUTABLE"
    });

    assert.equal(version.contentHash, originalHash);
    assert.equal(version.verifyIntegrity(), true);
});

test("BR01: New revision preserves published original", () => {

    const original = createVersion();

    original.submitForReview();

    original.applyReview(new ReviewDecision({
        versionId: original.versionId,
        reviewerId: randomUUID(),
        decision: "approved"
    }));

    original.publish();

    const revision = new DocumentVersion({
        resourceId: original.resourceId,
        versionNumber: 2,
        content: "Revised engineering document",
        createdBy: randomUUID()
    });

    assert.notEqual(original.versionId, revision.versionId);
    assert.notEqual(original.contentHash, revision.contentHash);
    assert.equal(original.isPublished(), true);
    assert.equal(revision.status, "draft");
});

// BR02: Publication requires approval.

test("BR02: Unapproved document cannot be published", () => {

    const version = createVersion();

    version.submitForReview();

    assert.throws(() => {
        version.publish();
    });
});

test("BR02: Rejected document cannot be published", () => {

    const version = createVersion();

    version.submitForReview();

    version.applyReview(new ReviewDecision({
        versionId: version.versionId,
        reviewerId: randomUUID(),
        decision: "rejected"
    }));

    assert.throws(() => {
        version.publish();
    });

    assert.equal(version.status, "rejected");
});

test("BR02: Review of another version cannot approve document", () => {

    const version = createVersion();

    version.submitForReview();

    const unrelatedReview = new ReviewDecision({
        versionId: randomUUID(),
        reviewerId: randomUUID(),
        decision: "approved"
    });

    assert.throws(() => {

        version.applyReview(unrelatedReview);

    }, {
        code: "REVIEW_VERSION_MISMATCH"
    });
});

// BR05: Certification validity throughout reservation.

test("BR05: Certification covers entire reservation", () => {

    const reservation = createReservation();

    const certification = new Certification({
        specialistId: reservation.specialistId,
        name: "Engineering Certificate",
        issuedDate: "2025-01-01",
        expiryDate: "2028-12-31"
    });

    assert.equal(
        certification.isValidThroughout(
            reservation.startTime,
            reservation.endTime
        ),
        true
    );
});

test("BR05: Certification expires during assignment", () => {

    const reservation = createReservation({
        startTime: "2027-01-04T09:00:00Z",
        endTime: "2027-01-06T13:00:00Z"
    });

    const certification = new Certification({
        specialistId: reservation.specialistId,
        name: "Engineering Certificate",
        issuedDate: "2025-01-01",
        expiryDate: "2027-01-05"
    });

    assert.equal(
        certification.isValidThroughout(
            reservation.startTime,
            reservation.endTime
        ),
        false
    );
});

// BR06: Overlapping specialist reservations.

test("BR06: Detect overlapping reservations", () => {

    const first = createReservation();

    const second = createReservation({
        specialistId: first.specialistId,
        startTime: "2027-01-04T12:00:00Z",
        endTime: "2027-01-04T16:00:00Z"
    });

    assert.equal(first.overlaps(second), true);
});

test("BR06: Adjacent reservations do not overlap", () => {

    const first = createReservation();

    const second = createReservation({
        specialistId: first.specialistId,
        startTime: "2027-01-04T13:00:00Z",
        endTime: "2027-01-04T17:00:00Z"
    });

    assert.equal(first.overlaps(second), false);
});

test("BR06: Different specialists may work simultaneously", () => {

    const first = createReservation();
    const second = createReservation();

    assert.equal(first.overlaps(second), false);
});

// BR07: Acceptance must match actual reservation.

test("BR07: Missing client acceptance prevents confirmation", () => {

    const reservation = createReservation();

    assert.throws(() => {

        reservation.confirm();

    }, {
        code: "CLIENT_ACCEPTANCE_REQUIRED"
    });
});

test("BR07: Acceptance for another specialist is invalid", () => {

    const reservation = createReservation();

    const acceptance = createAcceptance(reservation, {
        specialistId: randomUUID()
    });

    assert.equal(
        reservation.hasValidAcceptance(acceptance),
        false
    );
});

test("BR07: Amending reservation invalidates old acceptance", () => {

    const reservation = createReservation();

    const acceptance = createAcceptance(reservation);

    assert.equal(
        reservation.hasValidAcceptance(acceptance),
        true
    );

    reservation.amend({
        endTime: "2027-01-04T15:00:00Z"
    });

    assert.equal(reservation.revisionNumber, 2);

    assert.equal(
        reservation.hasValidAcceptance(acceptance),
        false
    );
});

test("BR07: Matching acceptance permits domain confirmation", () => {

    const reservation = createReservation();

    const acceptance = createAcceptance(reservation);

    reservation.confirm(acceptance);

    assert.equal(reservation.isConfirmed(), true);
});

// BR12: Restricted metrics must not be returned.

test("BR12: Restricted metrics excluded from report output", () => {

    const report = new ManagementReport({
        generatedBy: randomUUID(),
        reportType: ReportType.PROJECT_SUMMARY,
        periodStart: "2027-01-01",
        periodEnd: "2027-01-31"
    });

    const visibleMetric = new ReportMetric({
        reportId: report.reportId,
        metricName: "Accessible projects",
        metricValue: 3
    });

    visibleMetric.authorise();

    const restrictedMetric = new ReportMetric({
        reportId: report.reportId,
        metricName: "Confidential projects",
        metricValue: 7
    });

    const result = report.getAuthorisedMetrics([
        visibleMetric,
        restrictedMetric
    ]);

    assert.deepEqual(result, [{
        metricName: "Accessible projects",
        metricValue: 3
    }]);
});
