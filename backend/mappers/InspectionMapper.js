
import BaseMapper from "./BaseMapper.js";

import InspectionRecord from
    "../models/inspections/InspectionRecord.js";

import InspectionRevision from
    "../models/inspections/InspectionRevision.js";

import ClientSignature from
    "../models/inspections/ClientSignature.js";

import SyncSubmission from
    "../models/inspections/SyncSubmission.js";

class InspectionMapper {

    static toInspection(row) {

        return BaseMapper.toDomain(
            row,
            InspectionRecord,
            {
                requiredFields: [
                    "inspectionId",
                    "projectId",
                    "inspectorId",
                    "title",
                    "status",
                    "createdAt"
                ]
            }
        );
    }

    static toRevision(row) {

        return BaseMapper.toDomain(
            row,
            InspectionRevision,
            {
                booleans: ["isSigned"],
                requiredFields: [
                    "revisionId",
                    "inspectionId",
                    "revisionNumber",
                    "content",
                    "contentHash",
                    "isSigned",
                    "createdBy",
                    "createdAt"
                ]
            }
        );
    }

    static toSignature(row) {

        return BaseMapper.toDomain(
            row,
            ClientSignature,
            {
                requiredFields: [
                    "signatureId",
                    "revisionId",
                    "clientId",
                    "signatureData",
                    "signedContentHash",
                    "signedAt"
                ]
            }
        );
    }

    static toSubmission(row) {

        return BaseMapper.toDomain(
            row,
            SyncSubmission,
            {
                requiredFields: [
                    "submissionId",
                    "submittedBy",
                    "idempotencyKey",
                    "payload",
                    "payloadHash",
                    "syncStatus",
                    "submittedAt"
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

export default InspectionMapper;
