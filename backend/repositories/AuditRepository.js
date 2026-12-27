
import BaseRepository from "./BaseRepository.js";
import { randomUUID } from "node:crypto";

class AuditRepository extends BaseRepository {

    recordAction({
        personId,
        action,
        entityType,
        entityId,
        details
    }) {
        const auditId = randomUUID();

        this.execute(`
            INSERT INTO audit_logs (
                audit_id,
                person_id,
                action,
                entity_type,
                entity_id,
                details
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            auditId,
            personId ?? null,
            action,
            entityType,
            entityId ?? null,
            details == null
                ? null
                : JSON.stringify(details)
        ]);

        return auditId;
    }

    findByEntity(entityType, entityId) {
        return this.findMany(`
            SELECT *
            FROM audit_logs
            WHERE entity_type = ?
              AND entity_id = ?
            ORDER BY created_at DESC
        `, [entityType, entityId]);
    }

    findByPerson(personId) {
        return this.findMany(`
            SELECT *
            FROM audit_logs
            WHERE person_id = ?
            ORDER BY created_at DESC
        `, [personId]);
    }
}

export default AuditRepository;
