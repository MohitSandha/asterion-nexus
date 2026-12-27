
import BaseRepository from "./BaseRepository.js";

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
}

export default CollaborationRepository;
