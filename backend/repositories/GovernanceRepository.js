
import BaseRepository from "./BaseRepository.js";

class GovernanceRepository extends BaseRepository {

    findMembership(personId, projectId) {
        return this.findOne(`
            SELECT *
            FROM project_memberships
            WHERE person_id = ?
              AND project_id = ?
              AND is_active = 1
        `, [personId, projectId]);
    }

    findPolicies(personId) {
        return this.findMany(`
            SELECT *
            FROM access_policies
            WHERE person_id = ?
              AND is_active = 1
        `, [personId]);
    }

    findAuthorityStatements(personId) {
        return this.findMany(`
            SELECT *
            FROM authority_statements
            WHERE person_id = ?
        `, [personId]);
    }

    findResourceProjects(resourceId) {
        return this.findMany(`
            SELECT project_id
            FROM project_resources
            WHERE resource_id = ?
        `, [resourceId]);
    }

    createPolicy(policy) {
        return this.execute(`
            INSERT INTO access_policies (
                policy_id,
                person_id,
                project_id,
                resource_id,
                permission,
                effect
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            policy.policyId,
            policy.personId,
            policy.projectId ?? null,
            policy.resourceId ?? null,
            policy.permission,
            policy.effect
        ]);
    }

    createAuthorityStatement(authority) {
        return this.execute(`
            INSERT INTO authority_statements (
                authority_id,
                person_id,
                project_id,
                source,
                authority_type,
                authority_value,
                valid_from,
                valid_until
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            authority.authorityId,
            authority.personId,
            authority.projectId ?? null,
            authority.source,
            authority.authorityType,
            authority.authorityValue,
            authority.validFrom,
            authority.validUntil ?? null
        ]);
    }
}

export default GovernanceRepository;
