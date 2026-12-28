
import BaseRepository from "./BaseRepository.js";
import ReportingMapper from "../mappers/ReportingMapper.js";


class ReportingRepository extends BaseRepository {

    createReport(report) {
        return this.execute(`
            INSERT INTO management_reports (
                report_id,
                generated_by,
                report_type,
                period_start,
                period_end
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            report.reportId,
            report.generatedBy,
            report.reportType,
            report.periodStart,
            report.periodEnd
        ]);
    }

    addMetric(metric) {
        return this.execute(`
            INSERT INTO report_metrics (
                metric_id,
                report_id,
                metric_name,
                metric_value,
                disclosure_status
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            metric.metricId,
            metric.reportId,
            metric.metricName,
            metric.metricValue,
            metric.disclosureStatus ?? "restricted"
        ]);
    }

    findReport(reportId) {
        return this.findOne(`
            SELECT *
            FROM management_reports
            WHERE report_id = ?
        `, [reportId]);
    }

    findAuthorisedMetrics(reportId) {
        return this.findMany(`
            SELECT *
            FROM report_metrics
            WHERE report_id = ?
              AND disclosure_status = 'authorised'
        `, [reportId]);
    }

    countProjects() {
        return this.findOne(`
            SELECT COUNT(*) AS total
            FROM projects
        `).total;
    }

    countReservationsByStatus() {
        return this.findMany(`
            SELECT status, COUNT(*) AS total
            FROM specialist_reservations
            GROUP BY status
        `);
    }

    countInspectionsByStatus() {
        return this.findMany(`
            SELECT status, COUNT(*) AS total
            FROM inspection_records
            GROUP BY status
        `);
    }


findReportModel(reportId) {

    return ReportingMapper.toReport(
        this.findReport(reportId)
    );
}

findMetricModels(reportId) {

    return this.findMany(
        `SELECT * FROM report_metrics
         WHERE report_id = ?`,
        [reportId]
    ).map(ReportingMapper.toMetric);
}

findAuthorisedMetricModels(reportId) {

    return this.findAuthorisedMetrics(reportId)
        .map(ReportingMapper.toMetric);
}

createReportModel(report) {

    return this.createReport(report.toJSON());
}

addMetricModel(metric) {

    return this.addMetric(metric.toJSON());
}

saveMetricDisclosure(metric) {

    return this.execute(
        `UPDATE report_metrics
         SET disclosure_status = ?
         WHERE metric_id = ?
         AND report_id = ?`,
        [
            metric.disclosureStatus,
            metric.metricId,
            metric.reportId
        ]
    );
}
    collectProjectMetrics(projectId, periodStart, periodEnd) {

    const tables = [
        ["specialist_reservations", "reservations", null],
        ["specialist_reservations", "confirmed_reservations", "confirmed"],
        ["inspection_records", "inspections", null],
        ["inspection_records", "signed_inspections", "signed"],
        ["project_decisions", "decisions", null],
        ["project_decisions", "approved_decisions", "approved"]
    ];

    return tables.map(([table, metricName, status]) => {

        const sql = `
            SELECT COUNT(*) AS total
            FROM ${table}
            WHERE project_id = ?
            AND DATE(created_at) BETWEEN ? AND ?
            ${status ? "AND status = ?" : ""}
        `;

        const params = [
            projectId,
            periodStart,
            periodEnd
        ];

        if (status) {
            params.push(status);
        }

        const result = this.findOne(sql, params);

        return {
            metricName,
            metricValue: result.total
        };
    });
}
}

export default ReportingRepository;
