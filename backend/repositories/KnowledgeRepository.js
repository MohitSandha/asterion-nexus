
import BaseRepository from "./BaseRepository.js";
import KnowledgeMapper from "../mappers/KnowledgeMapper.js";

class KnowledgeRepository extends BaseRepository {

    findAll() {
        return this.findMany(`
            SELECT *
            FROM knowledge_resources
            ORDER BY title
        `);
    }

    findById(resourceId) {
        return this.findOne(`
            SELECT *
            FROM knowledge_resources
            WHERE resource_id = ?
        `, [resourceId]);
    }

    search(keyword) {
        return this.findMany(`
            SELECT *
            FROM knowledge_resources
            WHERE title LIKE ?
               OR description LIKE ?
        `, [
            `%${keyword}%`,
            `%${keyword}%`
        ]);
    }

    findVersions(resourceId) {
        return this.findMany(`
            SELECT *
            FROM document_versions
            WHERE resource_id = ?
            ORDER BY version_number DESC
        `, [resourceId]);
    }

    findVersion(versionId) {
        return this.findOne(`
            SELECT *
            FROM document_versions
            WHERE version_id = ?
        `, [versionId]);
    }

    createResource(resource) {
        return this.execute(`
            INSERT INTO knowledge_resources (
                resource_id,
                title,
                description,
                owner_id,
                classification
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            resource.resourceId,
            resource.title,
            resource.description ?? null,
            resource.ownerId,
            resource.classification ?? "internal"
        ]);
    }

    createVersion(version) {
        return this.execute(`
            INSERT INTO document_versions (
                version_id,
                resource_id,
                version_number,
                content,
                content_hash,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            version.versionId,
            version.resourceId,
            version.versionNumber,
            version.content,
            version.contentHash,
            version.createdBy
        ]);
    }

    findReviews(versionId) {
        return this.findMany(`
            SELECT *
            FROM review_decisions
            WHERE version_id = ?
            ORDER BY review_date DESC
        `, [versionId]);
    }

    addReview(review) {
        return this.execute(`
            INSERT INTO review_decisions (
                review_id,
                version_id,
                reviewer_id,
                decision,
                comments
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            review.reviewId,
            review.versionId,
            review.reviewerId,
            review.decision,
            review.comments ?? null
        ]);
    }

    updateVersionStatus(versionId, status) {
        return this.execute(`
            UPDATE document_versions
            SET status = ?,
                published_at = CASE
                    WHEN ? = 'published' THEN ?
                    ELSE published_at
                END
            WHERE version_id = ?
        `, [
            status,
            status,
            new Date().toISOString(),
            versionId
        ]);
    }

    findRestrictions(resourceId) {
        return this.findMany(`
            SELECT *
            FROM resource_restrictions
            WHERE resource_id = ?
              AND is_active = 1
        `, [resourceId]);
    }

findResourceModel(resourceId) {

    return KnowledgeMapper.toResource(
        this.findById(resourceId)
    );
}

findResourceModels() {

    return this.findAll()
        .map(KnowledgeMapper.toResource);
}

searchResourceModels(keyword) {

    return this.search(keyword)
        .map(KnowledgeMapper.toResource);
}

findVersionModel(versionId) {

    return KnowledgeMapper.toVersion(
        this.findVersion(versionId)
    );
}

findVersionModels(resourceId) {

    return this.findVersions(resourceId)
        .map(KnowledgeMapper.toVersion);
}

findReviewModels(versionId) {

    return this.findReviews(versionId)
        .map(KnowledgeMapper.toReview);
}

findRestrictionModels(resourceId) {

    return this.findRestrictions(resourceId)
        .map(KnowledgeMapper.toRestriction);
}

findProjectResourceModels(projectId) {

    return this.findMany(
        `SELECT * FROM project_resources
         WHERE project_id = ?`,
        [projectId]
    ).map(KnowledgeMapper.toProjectResource);
}

createResourceModel(resource) {

    return this.createResource(resource.toJSON());
}

createVersionModel(version) {

    if (version.status !== "draft") {
        throw new Error(
            "New document versions must be drafts"
        );
    }

    return this.createVersion(version.toJSON());
}

addReviewModel(review) {

    return this.addReview(review.toJSON());
}

}

export default KnowledgeRepository;
