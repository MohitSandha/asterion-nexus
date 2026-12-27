
import BaseRepository from "./BaseRepository.js";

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
}

export default ReportingRepository;
