import IProjectCollaboration
    from "../../interfaces/business/IProjectCollaboration.js";

import ProjectDecision
    from "../../models/collaboration/ProjectDecision.js";

import {
    Permission,
    AccessDecision
} from "../../models/common/Enums.js";

import DomainError
    from "../../models/common/DomainError.js";


class ProjectCollaboration extends IProjectCollaboration {

    constructor(repository, governance, audit) {

        super();

        this.repository = repository;
        this.governance = governance;
        this.audit = audit;
    }


    // Verify project permissions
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


    // Record a new project decision
    async recordDecision(projectId, description, context) {

        return this.repository.transaction(() => {

            this.checkAccess(
                context.user,
                projectId,
                Permission.RECORD_DECISION
            );

            const decision = new ProjectDecision({
                projectId,
                description,
                recordedBy: context.user.personId
            });

            this.repository.createDecision(
                decision.toJSON()
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: "create",
                entityType: "project_decision",
                entityId: decision.decisionId
            });

            return decision.decisionId;

        });
    }


    // Retrieve project decision history
    async getDecisionHistory(projectId, context) {

        this.checkAccess(
            context.user,
            projectId,
            Permission.VIEW_PROJECT
        );

        return this.repository.findDecisions(projectId);
    }


    // Approve a project decision
    async approveDecision(decisionId, context) {

        return this.changeDecision(
            decisionId,
            context,
            "approved"
        );
    }


    // Reject a project decision
    async rejectDecision(decisionId, context) {

        return this.changeDecision(
            decisionId,
            context,
            "rejected"
        );
    }


    // Shared approval and rejection logic
    changeDecision(decisionId, context, status) {

        return this.repository.transaction(() => {

            const row = this.repository
                .findDecisionById(decisionId);

            if (!row) {

                throw new DomainError(
                    "Decision not found",
                    "NOT_FOUND"
                );
            }

            this.checkAccess(
                context.user,
                row.project_id,
                Permission.APPROVE_DECISION
            );

            const decision = new ProjectDecision({
                decisionId: row.decision_id,
                projectId: row.project_id,
                description: row.description,
                recordedBy: row.recorded_by,
                status: row.status,
                createdAt: row.created_at
            });

            if (status === "approved") {
                decision.approve();
            } else {
                decision.reject();
            }

            this.repository.updateDecisionStatus(
                decisionId,
                decision.status
            );

            this.audit.recordAction({
                personId: context.user.personId,
                action: status === "approved"
                    ? "approve"
                    : "reject",
                entityType: "project_decision",
                entityId: decisionId
            });

            return decision.toJSON();

        });
    }

}

export default ProjectCollaboration;