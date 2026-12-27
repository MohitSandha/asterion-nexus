
import BaseRepository from "./BaseRepository.js";

class InspectionRepository extends BaseRepository {

    findByProject(projectId) {
        return this.findMany(`
            SELECT *
            FROM inspection_records
            WHERE project_id = ?
            ORDER BY created_at DESC
        `, [projectId]);
    }

    findById(inspectionId) {
        return this.findOne(`
            SELECT *
            FROM inspection_records
            WHERE inspection_id = ?
        `, [inspectionId]);
    }

    findRevisions(inspectionId) {
        return this.findMany(`
            SELECT *
            FROM inspection_revisions
            WHERE inspection_id = ?
            ORDER BY revision_number DESC
        `, [inspectionId]);
    }

    findLatestRevision(inspectionId) {
        return this.findOne(`
            SELECT *
            FROM inspection_revisions
            WHERE inspection_id = ?
            ORDER BY revision_number DESC
            LIMIT 1
        `, [inspectionId]);
    }

    createInspection(inspection) {
        return this.execute(`
            INSERT INTO inspection_records (
                inspection_id,
                project_id,
                inspector_id,
                title
            )
            VALUES (?, ?, ?, ?)
        `, [
            inspection.inspectionId,
            inspection.projectId,
            inspection.inspectorId,
            inspection.title
        ]);
    }

    createRevision(revision) {
        return this.execute(`
            INSERT INTO inspection_revisions (
                revision_id,
                inspection_id,
                revision_number,
                parent_revision_id,
                content,
                content_hash,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            revision.revisionId,
            revision.inspectionId,
            revision.revisionNumber,
            revision.parentRevisionId ?? null,
            revision.content,
            revision.contentHash,
            revision.createdBy
        ]);
    }

    findSignature(revisionId) {
        return this.findOne(`
            SELECT *
            FROM client_signatures
            WHERE revision_id = ?
        `, [revisionId]);
    }

    saveSignature(signature) {
        return this.transaction(() => {

            const revision = this.findOne(`
                SELECT *
                FROM inspection_revisions
                WHERE revision_id = ?
            `, [signature.revisionId]);

            if (!revision || revision.is_signed === 1) {
                throw new Error("Revision cannot be signed");
            }

            if (
                revision.content_hash !==
                signature.signedContentHash
            ) {
                throw new Error("Content hash mismatch");
            }

            this.execute(`
                INSERT INTO client_signatures (
                    signature_id,
                    revision_id,
                    client_id,
                    signature_data,
                    signed_content_hash
                )
                VALUES (?, ?, ?, ?, ?)
            `, [
                signature.signatureId,
                signature.revisionId,
                signature.clientId,
                signature.signatureData,
                signature.signedContentHash
            ]);

            this.execute(`
                UPDATE inspection_revisions
                SET is_signed = 1
                WHERE revision_id = ?
            `, [signature.revisionId]);

            return true;
        });
    }

    findSyncSubmission(personId, idempotencyKey) {
        return this.findOne(`
            SELECT *
            FROM sync_submissions
            WHERE submitted_by = ?
              AND idempotency_key = ?
        `, [personId, idempotencyKey]);
    }

    createSyncSubmission(submission) {
        return this.execute(`
            INSERT INTO sync_submissions (
                submission_id,
                inspection_id,
                submitted_by,
                idempotency_key,
                base_revision_id,
                payload,
                payload_hash
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            submission.submissionId,
            submission.inspectionId ?? null,
            submission.submittedBy,
            submission.idempotencyKey,
            submission.baseRevisionId ?? null,
            submission.payload,
            submission.payloadHash
        ]);
    }

    updateSyncStatus(
        submissionId,
        status,
        resultRevisionId = null
    ) {
        return this.execute(`
            UPDATE sync_submissions
            SET sync_status = ?,
                result_revision_id = ?
            WHERE submission_id = ?
        `, [
            status,
            resultRevisionId,
            submissionId
        ]);
    }
}

export default InspectionRepository;
