import IManagementReporting
    from "../../interfaces/business/IManagementReporting.js";

import ManagementReport
    from "../../models/reporting/ManagementReport.js";

import ReportMetric
    from "../../models/reporting/ReportMetric.js";

import DomainError
    from "../../models/common/DomainError.js";

import {
    Permission,
    AccessDecision
} from "../../models/common/Enums.js";


class ManagementReporting extends IManagementReporting {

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


    async generateReport(period, context) {

        return this.repository.transaction(() => {

            this.checkAccess(
                context.user,
                context.projectId,
                Permission.GENERATE_REPORT
            );

            // Verify access to the underlying information
            const permissions = [
                Permission.VIEW_PROJECT,
                Permission.VIEW_REPORT,
                Permission.VIEW_INSPECTION,
                Permission.RESERVE_SPECIALIST
            ];

            for (const permission of permissions) {

                this.checkAccess(
                    context.user,
                    context.projectId,
                    permission
                );
            }

            const report = new ManagementReport({
                generatedBy: context.user.personId,
                reportType: "project_summary",
                periodStart: period.periodStart,
                periodEnd: period.periodEnd
            });

            this.repository.createReport(
                report.toJSON()
            );

            const statistics =
                this.repository.collectProjectMetrics(
                    context.projectId,
                    report.periodStart,
                    report.periodEnd
                );

            for (const statistic of statistics) {

                const metric = new ReportMetric({
                    reportId: report.reportId,
                    metricName: statistic.metricName,
                    metricValue: statistic.metricValue
                });

                metric.authorise();

                this.repository.addMetric(
                    metric.toJSON()
                );
            }

            this.audit.recordAction({
                personId: context.user.personId,
                action: "generate_report",
                entityType: "management_report",
                entityId: report.reportId,
                details: {
                    projectId: context.projectId
                }
            });

            return report.reportId;
        });
    }


    async getAuthorisedMetrics(reportId, context) {

        return this.repository.transaction(() => {

            const report = this.repository.findReport(
                reportId
            );

            if (
                !report ||
                report.generated_by !== context.user.personId
            ) {

                throw new DomainError(
                    "Report not found",
                    "NOT_FOUND"
                );
            }

            // Recover the report's original project scope
            const logs = this.audit.findByEntity(
                "management_report",
                reportId
            );

            const generation = logs.find(
                log => log.action === "generate_report"
            );

            const projectId = generation?.details
                ? JSON.parse(generation.details).projectId
                : null;

            if (!projectId) {

                throw new DomainError(
                    "Report scope unavailable",
                    "ACCESS_DENIED"
                );
            }

            const permissions = [
                Permission.VIEW_REPORT,
                Permission.VIEW_PROJECT,
                Permission.VIEW_INSPECTION,
                Permission.RESERVE_SPECIALIST
            ];

            for (const permission of permissions) {

                this.checkAccess(
                    context.user,
                    projectId,
                    permission
                );
            }

            return this.repository
                .findAuthorisedMetrics(reportId)
                .map(row => ({
                    metricName: row.metric_name,
                    metricValue: row.metric_value
                }));
        });
    }

}

export default ManagementReporting;