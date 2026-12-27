
import db from "../database/connection.js";

class BaseRepository {

    constructor(database = db) {
        this.db = database;
    }

    findOne(sql, params = []) {
        return this.db.prepare(sql).get(...params) ?? null;
    }

    findMany(sql, params = []) {
        return this.db.prepare(sql).all(...params);
    }

    execute(sql, params = []) {
        return this.db.prepare(sql).run(...params);
    }

    transaction(callback) {
        return this.db.transaction(callback).immediate();
    }
}

export default BaseRepository;
