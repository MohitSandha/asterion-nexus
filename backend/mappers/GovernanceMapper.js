
import BaseMapper from "./BaseMapper.js";

import AccessPolicy from
    "../models/governance/AccessPolicy.js";

import AuthorityStatement from
    "../models/governance/AuthorityStatement.js";

class GovernanceMapper {

    static toPolicy(row) {

        return BaseMapper.toDomain(
            row,
            AccessPolicy,
            {
                booleans: ["isActive"],
                requiredFields: [
                    "policyId",
                    "personId",
                    "permission",
                    "effect",
                    "isActive",
                    "createdAt"
                ]
            }
        );
    }

    static toAuthority(row) {

        return BaseMapper.toDomain(
            row,
            AuthorityStatement,
            {
                requiredFields: [
                    "authorityId",
                    "personId",
                    "source",
                    "authorityType",
                    "authorityValue",
                    "validFrom",
                    "recordedAt"
                ]
            }
        );
    }

    static toPersistence(model) {

        return BaseMapper.toPersistence(
            model.toJSON()
        );
    }
}

export default GovernanceMapper;
