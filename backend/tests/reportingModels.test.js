
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import ManagementReport from
    "../models/reporting/ManagementReport.js";

import ReportMetric from
    "../models/reporting/ReportMetric.js";

import AuditLog from
    "../models/reporting/AuditLog.js";

import DomainError from
    "../models/common/DomainError.js";

import {
    ReportType,
    DisclosureStatus,
    AuditAction
} from "../models/common/Enums.js";

// Test helpers

function createReport(overrides = {}) {
    return new ManagementReport({
        generatedBy: randomUUID(),
        reportType: ReportType.PROJECT_SUMMARY,
        periodStart: "2027-01-01",
        periodEnd: "2027-01-31",
        ...overrides
    });
}

function createMetric(overrides = {}) {
    return new ReportMetric({
        reportId: randomUUID(),
        metricName: "Active projects",
        metricValue: 3,
        ...overrides
    });
}

function createAudit(overrides = {}) {
    return new AuditLog({
        personId: randomUUID(),
        action: AuditAction.CREATE,
        entityType: "project",
        entityId: randomUUID(),
        details: {
            outcome: "success"
        },
        ...overrides
    });
}

// ManagementReport tests

test("Create valid management report", () => {

    const report = createReport();

    assert.equal(
        report.reportType,
        ReportType.PROJECT_SUMMARY
    );
});

test("Reject invalid report type", () => {

    assert.throws(() => {
        createReport({ reportType: "unknown" });
    }, DomainError);
});

test("Reject reversed reporting period", () => {

    assert.throws(() => {
        createReport({
            periodEnd: "2026-12-31"
        });
    }, {
        code: "INVALID_REPORT_PERIOD"
    });
});

test("Reject invalid calendar date", () => {

    assert.throws(() => {
        createReport({
            periodStart: "2027-02-30"
        });
    }, DomainError);
});

test("Allow single-day reporting period", () => {

    const report = createReport({
        periodStart: "2027-01-01",
        periodEnd: "2027-01-01"
    });

    assert.equal(
        report.periodStart,
        report.periodEnd
    );
});

test("Identify date within reporting period", () => {

    const report = createReport();

    assert.equal(
        report.containsDate("2027-01-15"),
        true
    );
});

test("Include reporting period boundaries", () => {

    const report = createReport();

    assert.equal(
        report.containsDate("2027-01-01"),
        true
    );

    assert.equal(
        report.containsDate("2027-01-31"),
        true
    );
});

test("Reject date outside reporting period", () => {

    const report = createReport();

    assert.equal(
        report.containsDate("2027-02-01"),
        false
    );
});

test("Identify report creator", () => {

    const report = createReport();

    assert.equal(
        report.belongsTo(report.generatedBy),
        true
    );

    assert.equal(
        report.belongsTo(randomUUID()),
        false
    );
});

test("Return only authorised report metrics", () => {

    const report = createReport();

    const allowed = createMetric({
        reportId: report.reportId,
        disclosureStatus: DisclosureStatus.AUTHORISED
    });

    const restricted = createMetric({
        reportId: report.reportId
    });

    const result = report.getAuthorisedMetrics([
        allowed,
        restricted
    ]);

    assert.equal(result.length, 1);

    assert.deepEqual(
        result[0],
        allowed.toPublicJSON()
    );
});

test("Reject metric belonging to another report", () => {

    const report = createReport();
    const metric = createMetric();

    assert.throws(() => {
        report.getAuthorisedMetrics([metric]);
    }, {
        code: "INVALID_REPORT_METRIC"
    });
});

test("Reject invalid metric collection", () => {

    const report = createReport();

    assert.throws(() => {
        report.getAuthorisedMetrics(null);
    }, DomainError);
});

// ReportMetric tests

test("Create restricted metric by default", () => {

    const metric = createMetric();

    assert.equal(metric.isRestricted(), true);
});

test("Reject empty metric name", () => {

    assert.throws(() => {
        createMetric({ metricName: "" });
    }, DomainError);
});

test("Reject non-numeric metric value", () => {

    assert.throws(() => {
        createMetric({ metricValue: "three" });
    }, DomainError);
});

test("Reject non-finite metric values", () => {

    for (const value of [NaN, Infinity, -Infinity]) {

        assert.throws(() => {
            createMetric({ metricValue: value });
        }, DomainError);
    }
});

test("Support decimal metric values", () => {

    const metric = createMetric({
        metricValue: 87.5
    });

    assert.equal(metric.metricValue, 87.5);
});

test("Authorise restricted metric", () => {

    const metric = createMetric();

    metric.authorise();

    assert.equal(metric.isAuthorised(), true);
});

test("Restrict previously authorised metric", () => {

    const metric = createMetric();

    metric.authorise();
    metric.restrict();

    assert.equal(metric.isRestricted(), true);
});

test("Prevent restricted metric disclosure", () => {

    const metric = createMetric();

    assert.throws(() => {
        metric.toPublicJSON();
    }, {
        code: "METRIC_DISCLOSURE_DENIED"
    });
});

test("Serialise authorised public metric", () => {

    const metric = createMetric();

    metric.authorise();

    assert.deepEqual(
        metric.toPublicJSON(),
        {
            metricName: metric.metricName,
            metricValue: metric.metricValue
        }
    );
});

test("Reject invalid disclosure status", () => {

    assert.throws(() => {
        createMetric({
            disclosureStatus: "unknown"
        });
    }, DomainError);
});

// AuditLog tests

test("Create valid audit record", () => {

    const audit = createAudit();

    assert.equal(audit.action, AuditAction.CREATE);
});

test("Reject invalid audit action", () => {

    assert.throws(() => {
        createAudit({ action: "unknown" });
    }, DomainError);
});

test("Support system-generated audit records", () => {

    const audit = createAudit({
        personId: null
    });

    assert.equal(audit.isSystemAction(), true);
});

test("Support audit records without entity ID", () => {

    const audit = createAudit({
        entityId: null
    });

    assert.equal(audit.entityId, null);
});

test("Match audit record to correct entity", () => {

    const audit = createAudit();

    assert.equal(
        audit.matchesEntity(
            audit.entityType,
            audit.entityId
        ),
        true
    );

    assert.equal(
        audit.matchesEntity(
            audit.entityType,
            randomUUID()
        ),
        false
    );
});

test("Identify person responsible for audit action", () => {

    const audit = createAudit();

    assert.equal(
        audit.performedBy(audit.personId),
        true
    );
});

test("Audit record cannot be modified", () => {

    const audit = createAudit();

    assert.equal(Object.isFrozen(audit), true);

    assert.throws(() => {
        audit.action = AuditAction.DELETE;
    }, TypeError);
});

test("Protect audit details from original object mutation", () => {

    const details = {
        outcome: "success",
        context: {
            status: "approved"
        }
    };

    const audit = createAudit({ details });

    details.context.status = "rejected";

    assert.equal(
        audit.details.context.status,
        "approved"
    );
});

test("Protect audit details returned by getter", () => {

    const audit = createAudit();

    const details = audit.details;
    details.outcome = "modified";

    assert.equal(
        audit.details.outcome,
        "success"
    );
});

test("Reject invalid audit details", () => {

    assert.throws(() => {
        createAudit({
            details: "invalid details"
        });
    }, DomainError);
});

test("Reject circular audit details", () => {

    const details = {};
    details.self = details;

    assert.throws(() => {
        createAudit({ details });
    }, {
        code: "INVALID_AUDIT_DETAILS"
    });
});

test("Protect audit details during serialisation", () => {

    const audit = createAudit();

    const serialised = audit.toJSON();

    serialised.details.outcome = "modified";

    assert.equal(
        audit.details.outcome,
        "success"
    );
});
