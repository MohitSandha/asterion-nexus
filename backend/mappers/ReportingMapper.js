
import BaseMapper from "./BaseMapper.js";

import ManagementReport from
    "../models/reporting/ManagementReport.js";

import ReportMetric from
    "../models/reporting/ReportMetric.js";

import AuditLog from
    "../models/reporting/AuditLog.js";

class ReportingMapper {

    static toReport(row) {

        return BaseMapper.toDomain(
            row,
            ManagementReport,
            {
                requiredFields: [
                    "reportId",
                    "generatedBy",
                    "reportType",
                    "periodStart",
                    "periodEnd",
                    "generatedAt"
                ]
            }
        );
    }

    static toMetric(row) {

        return BaseMapper.toDomain(
            row,
            ReportMetric,
            {
                requiredFields: [
                    "metricId",
                    "reportId",
                    "metricName",
                    "metricValue",
                    "disclosureStatus"
                ]
            }
        );
    }

    static toAuditLog(row) {

        return BaseMapper.toDomain(
            row,
            AuditLog,
            {
                jsonFields: ["details"],
                requiredFields: [
                    "auditId",
                    "action",
                    "entityType",
                    "createdAt"
                ]
            }
        );
    }

    static toPersistence(model) {

        return BaseMapper.toPersistence(
            model.toJSON()
        );
    }
}

export default ReportingMapper;
