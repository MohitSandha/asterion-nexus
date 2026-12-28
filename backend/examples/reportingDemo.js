
import { randomUUID } from "node:crypto";

import ManagementReport from
    "../models/reporting/ManagementReport.js";

import ReportMetric from
    "../models/reporting/ReportMetric.js";

import AuditLog from
    "../models/reporting/AuditLog.js";

import {
    ReportType,
    AuditAction
} from "../models/common/Enums.js";

const managerId = randomUUID();

const report = new ManagementReport({
    generatedBy: managerId,
    reportType: ReportType.PROJECT_SUMMARY,
    periodStart: "2027-01-01",
    periodEnd: "2027-01-31"
});

const projectMetric = new ReportMetric({
    reportId: report.reportId,
    metricName: "Accessible projects",
    metricValue: 3
});

const inspectionMetric = new ReportMetric({
    reportId: report.reportId,
    metricName: "Accessible inspections",
    metricValue: 28
});

const restrictedMetric = new ReportMetric({
    reportId: report.reportId,
    metricName: "Organisation-wide projects",
    metricValue: 5
});

// Simulate a completed disclosure assessment.

projectMetric.authorise();
inspectionMetric.authorise();

const metrics = [
    projectMetric,
    inspectionMetric,
    restrictedMetric
];

console.log("Report type:", report.reportType);

console.log(
    "Reporting period:",
    report.periodStart,
    "to",
    report.periodEnd
);

console.log(
    "Date within reporting period:",
    report.containsDate("2027-01-15")
);

console.log("\nAuthorised report metrics:");

console.table(
    report.getAuthorisedMetrics(metrics)
);

try {

    restrictedMetric.toPublicJSON();

} catch (error) {

    console.log(
        "Disclosure rejected:",
        error.message
    );
}

const audit = new AuditLog({
    personId: managerId,
    action: AuditAction.GENERATE_REPORT,
    entityType: "management_report",
    entityId: report.reportId,
    details: {
        reportType: report.reportType,
        outcome: "success"
    }
});

console.log("\nAudit action:", audit.action);

console.log(
    "Audit matches report:",
    audit.matchesEntity(
        "management_report",
        report.reportId
    )
);

console.log(
    "Audit record immutable:",
    Object.isFrozen(audit)
);

// Verify defensive copying.

const details = audit.details;
details.outcome = "modified";

console.log(
    "Original audit outcome:",
    audit.details.outcome
);
