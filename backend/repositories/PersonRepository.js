
import BaseRepository from "./BaseRepository.js";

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
}

export default PersonRepository;
