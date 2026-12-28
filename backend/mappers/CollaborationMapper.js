
import BaseMapper from "./BaseMapper.js";

import ProjectDecision from
    "../models/collaboration/ProjectDecision.js";

class CollaborationMapper {

    static toDecision(row) {

        return BaseMapper.toDomain(
            row,
            ProjectDecision,
            {
                requiredFields: [
                    "decisionId",
                    "projectId",
                    "description",
                    "recordedBy",
                    "status",
                    "createdAt"
                ]
            }
        );
    }

    static toPersistence(decision) {

        return BaseMapper.toPersistence(
            decision.toJSON()
        );
    }
}

export default CollaborationMapper;
