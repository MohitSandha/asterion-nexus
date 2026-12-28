import {
    PersonRole,
    AuthoritySource,
    AuthorityType
} from "../models/common/Enums.js";

class IdentityAdapter {

    constructor(repository) {
        this.repository = repository;
    }

    // Map recognised system roles
    mapRole(role) {

        return Object.values(PersonRole)
            .includes(role) ? role : null;

    }

    // Retrieve authority information
    getAuthority(personId, projectId) {

        if (!personId || !projectId) {
            throw new Error("Person and project required");
        }

        const records = this.repository
            .findAuthorityModels(personId);

        // Filter statements by source, type and scope
        const select = (source, type, scope) => {

            return records.filter(record =>
                record.source === source &&
                record.authorityType === type &&
                record.projectId === scope
            );

        };

        return {

            // HR system
            employment: select(
                AuthoritySource.HR,
                AuthorityType.EMPLOYMENT_STATUS,
                null
            ),

            // Project membership
            membership: this.repository
                .findMembership(personId, projectId)
                ?? null,

            // Project system
            projectRoles: select(
                AuthoritySource.PROJECT_SYSTEM,
                AuthorityType.PROJECT_ROLE,
                projectId
            ),

            // Client system
            client: select(
                AuthoritySource.CLIENT_SYSTEM,
                AuthorityType.CLIENT_AUTHORISATION,
                projectId
            )

        };
    }
}

export default IdentityAdapter;