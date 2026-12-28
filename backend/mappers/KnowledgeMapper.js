
import BaseMapper from "./BaseMapper.js";

import KnowledgeResource from
    "../models/knowledge/KnowledgeResource.js";

import DocumentVersion from
    "../models/knowledge/DocumentVersion.js";

import ReviewDecision from
    "../models/knowledge/ReviewDecision.js";

import ProjectResource from
    "../models/knowledge/ProjectResource.js";

import ResourceRestriction from
    "../models/governance/ResourceRestriction.js";

class KnowledgeMapper {

    static toResource(row) {

        return BaseMapper.toDomain(
            row,
            KnowledgeResource,
            {
                requiredFields: [
                    "resourceId",
                    "title",
                    "ownerId",
                    "classification",
                    "createdAt"
                ]
            }
        );
    }

    static toVersion(row) {

        return BaseMapper.toDomain(
            row,
            DocumentVersion,
            {
                requiredFields: [
                    "versionId",
                    "resourceId",
                    "versionNumber",
                    "content",
                    "contentHash",
                    "status",
                    "createdBy",
                    "createdAt"
                ]
            }
        );
    }

    static toReview(row) {

        return BaseMapper.toDomain(
            row,
            ReviewDecision,
            {
                requiredFields: [
                    "reviewId",
                    "versionId",
                    "reviewerId",
                    "decision",
                    "reviewDate"
                ]
            }
        );
    }

    static toProjectResource(row) {

        return BaseMapper.toDomain(
            row,
            ProjectResource,
            {
                requiredFields: [
                    "projectId",
                    "resourceId",
                    "linkedAt"
                ]
            }
        );
    }

    static toRestriction(row) {

        return BaseMapper.toDomain(
            row,
            ResourceRestriction,
            {
                booleans: ["isActive"],
                requiredFields: [
                    "restrictionId",
                    "resourceId",
                    "restrictionType",
                    "reason",
                    "imposedBy",
                    "isActive",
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

export default KnowledgeMapper;
