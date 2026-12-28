
import BaseRepository from "./BaseRepository.js";
import GovernanceMapper from "../mappers/GovernanceMapper.js";
import ProjectMapper from "../mappers/ProjectMapper.js";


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

findMembershipModel(personId, projectId) {

    return ProjectMapper.toMembership(
        this.findMembership(personId, projectId)
    );
}

findPolicyModels(personId) {

    return this.findPolicies(personId)
        .map(GovernanceMapper.toPolicy);
}

findAuthorityModels(personId) {

    return this.findAuthorityStatements(personId)
        .map(GovernanceMapper.toAuthority);
}

createPolicyModel(policy) {

    return this.execute(
        `INSERT INTO access_policies (
            policy_id,
            person_id,
            project_id,
            resource_id,
            permission,
            effect,
            is_active,
            created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            policy.policyId,
            policy.personId,
            policy.projectId,
            policy.resourceId,
            policy.permission,
            policy.effect,
            policy.isActive ? 1 : 0,
            policy.createdAt
        ]
    );
}

createAuthorityModel(authority) {

    return this.createAuthorityStatement(
        authority.toJSON()
    );
}

savePolicyStatus(policy) {

    return this.execute(
        `UPDATE access_policies
         SET is_active = ?
         WHERE policy_id = ?`,
        [
            policy.isActive ? 1 : 0,
            policy.policyId
        ]
    );
}

}

export default GovernanceRepository;
