
import BaseRepository from "./BaseRepository.js";
import IdentityMapper from "../mappers/IdentityMapper.js";
class PersonRepository extends BaseRepository {

    findAll() {
        return this.findMany(`
            SELECT person_id, name, role
            FROM persons
            ORDER BY name
        `);
    }

    findById(personId) {
        return this.findOne(`
            SELECT person_id, name, role
            FROM persons
            WHERE person_id = ?
        `, [personId]);
    }

    findByEmail(email) {
        return this.findOne(`
            SELECT
                p.person_id,
                p.name,
                p.role,
                ua.account_id,
                ua.email,
                ua.password_hash,
                ua.is_active
            FROM persons p
            JOIN user_accounts ua
                ON p.person_id = ua.person_id
            WHERE ua.email = ?
        `, [email]);
    }

    create(person) {
        return this.execute(`
            INSERT INTO persons (
                person_id, name, role
            )
            VALUES (?, ?, ?)
        `, [
            person.personId,
            person.name,
            person.role
        ]);
    }

    createAccount(account) {
        return this.execute(`
            INSERT INTO user_accounts (
                account_id,
                person_id,
                email,
                password_hash
            )
            VALUES (?, ?, ?, ?)
        `, [
            account.accountId,
            account.personId,
            account.email,
            account.passwordHash
        ]);
    }

findPersonModel(personId) {

    const row = this.findOne(
        `SELECT * FROM persons
         WHERE person_id = ?`,
        [personId]
    );

    return IdentityMapper.toPerson(row);
}

findAllPersonModels() {

    const rows = this.findMany(
        "SELECT * FROM persons ORDER BY name"
    );

    return rows.map(IdentityMapper.toPerson);
}

findAccountModelByEmail(email) {

    const row = this.findOne(
        `SELECT * FROM user_accounts
         WHERE email = ?`,
        [email]
    );

    if (!row) {
        return null;
    }

    return IdentityMapper.toUserAccount(row);
}

createPersonModel(person) {

    return this.create(person.toJSON());
}

createAccountModel(account) {

    return this.createAccount({
        ...account.toJSON(),
        passwordHash: account.passwordHash
    });
}
findActiveUser(personId, accountId) {

    return this.findOne(`
        SELECT
            p.person_id AS personId,
            p.name,
            p.role

        FROM persons p

        JOIN user_accounts ua
            ON ua.person_id = p.person_id

        WHERE p.person_id = ?
            AND ua.account_id = ?
            AND ua.is_active = 1

    `, [personId, accountId]);

}

}

export default PersonRepository;
