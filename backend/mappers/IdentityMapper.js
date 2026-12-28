
import BaseMapper from "./BaseMapper.js";

import Person from "../models/identity/Person.js";
import UserAccount from "../models/identity/UserAccount.js";

class IdentityMapper {

    static toPerson(row) {

        return BaseMapper.toDomain(row, Person, {
            requiredFields: [
                "personId",
                "name",
                "role",
                "createdAt"
            ]
        });
    }

    static toUserAccount(row) {

        return BaseMapper.toDomain(row, UserAccount, {
            booleans: ["isActive"],
            requiredFields: [
                "accountId",
                "personId",
                "email",
                "passwordHash",
                "isActive",
                "createdAt"
            ]
        });
    }

    static personToPersistence(person) {

        return BaseMapper.toPersistence(
            person.toJSON()
        );
    }

    static accountToPersistence(account) {

        return BaseMapper.toPersistence({
            ...account.toJSON(),
            passwordHash: account.passwordHash
        });
    }
}

export default IdentityMapper;
