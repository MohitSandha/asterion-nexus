
import BaseMapper from "./BaseMapper.js";

import Project from "../models/projects/Project.js";

import ProjectMembership from
    "../models/projects/ProjectMembership.js";

class ProjectMapper {

    static toProject(row) {

        return BaseMapper.toDomain(row, Project, {
            requiredFields: [
                "projectId",
                "name",
                "status",
                "createdAt"
            ]
        });
    }

    static toMembership(row) {

        return BaseMapper.toDomain(
            row,
            ProjectMembership,
            {
                booleans: ["isActive"],
                requiredFields: [
                    "membershipId",
                    "personId",
                    "projectId",
                    "role",
                    "joinedAt",
                    "isActive"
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

export default ProjectMapper;
