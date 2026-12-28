
import BaseRepository from "./BaseRepository.js";
import { randomUUID } from "node:crypto";
import ReportingMapper from "../mappers/ReportingMapper.js";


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

findAuditModelsByEntity(entityType, entityId) {

    return this.findByEntity(entityType, entityId)
        .map(ReportingMapper.toAuditLog);
}

findAuditModelsByPerson(personId) {

    return this.findByPerson(personId)
        .map(ReportingMapper.toAuditLog);
}

createAuditModel(audit) {

    const row = ReportingMapper.toPersistence(audit);

    this.execute(
        `INSERT INTO audit_logs (
            audit_id,
            person_id,
            action,
            entity_type,
            entity_id,
            details,
            created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            row.audit_id,
            row.person_id,
            row.action,
            row.entity_type,
            row.entity_id,
            row.details,
            row.created_at
        ]
    );

    return audit.auditId;
}

}

export default AuditRepository;
