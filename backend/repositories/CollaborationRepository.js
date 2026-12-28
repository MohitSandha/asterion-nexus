
import BaseRepository from "./BaseRepository.js";
import CollaborationMapper from "../mappers/CollaborationMapper.js";


class CollaborationRepository extends BaseRepository {

    findDecisions(projectId) {
        return this.findMany(`
            SELECT pd.*, p.name AS recorded_by_name
            FROM project_decisions pd
            JOIN persons p
                ON pd.recorded_by = p.person_id
            WHERE pd.project_id = ?
            ORDER BY pd.created_at DESC
        `, [projectId]);
    }

    findDecisionById(decisionId) {
        return this.findOne(`
            SELECT *
            FROM project_decisions
            WHERE decision_id = ?
        `, [decisionId]);
    }

    createDecision(decision) {
        return this.execute(`
            INSERT INTO project_decisions (
                decision_id,
                project_id,
                description,
                recorded_by,
                status
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            decision.decisionId,
            decision.projectId,
            decision.description,
            decision.recordedBy,
            decision.status ?? "pending"
        ]);
    }

    updateDecisionStatus(decisionId, status) {
        return this.execute(`
            UPDATE project_decisions
            SET status = ?
            WHERE decision_id = ?
        `, [status, decisionId]);
    }

findDecisionModel(decisionId) {

    return CollaborationMapper.toDecision(
        this.findDecisionById(decisionId)
    );
}

findDecisionModels(projectId) {

    return this.findDecisions(projectId)
        .map(CollaborationMapper.toDecision);
}

createDecisionModel(decision) {

    if (decision.status !== "pending") {
        throw new Error(
            "New decisions must be pending"
        );
    }

    return this.createDecision(decision.toJSON());
}

saveDecisionModel(decision) {

    const result = this.execute(
        `UPDATE project_decisions
         SET description = ?, status = ?
         WHERE decision_id = ?
         AND status = 'pending'`,
        [
            decision.description,
            decision.status,
            decision.decisionId
        ]
    );

    return result.changes === 1;
}

}

export default CollaborationRepository;
