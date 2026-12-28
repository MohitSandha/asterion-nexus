import test from "node:test";
import assert from "node:assert/strict";

import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { randomUUID } from "node:crypto";

import AuthenticationService
    from "../services/AuthenticationService.js";

import PersonRepository
    from "../repositories/PersonRepository.js";

import {
    jwtSecret,
    jwtOptions
} from "../config/security.js";

test("Authentication Service", async (t) => {

    const db = new Database(":memory:");

    t.after(() => db.close());

    db.exec(`
        CREATE TABLE user_accounts (
            account_id TEXT PRIMARY KEY,
            person_id TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            is_active INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
    `);

    const personId = randomUUID();

    const email = "test@example.com";

    const password = "TestPassword123!";

    const passwordHash = await bcrypt.hash(
        password,
        10
    );

    db.prepare(`
        INSERT INTO user_accounts
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(
        randomUUID(),
        personId,
        email,
        passwordHash,
        1,
        new Date().toISOString()
    );

    // Use the existing repository methods
    // with an isolated database connection
    const repository = Object.create(
        PersonRepository.prototype
    );

    repository.findOne = (sql, params) => {
        return db.prepare(sql).get(...params);
    };

    const service = new AuthenticationService(
        repository
    );

    await t.test("Valid login", async () => {

        const result = await service.login(
            email,
            password
        );

        assert.ok(result);
        assert.ok(result.token);

    });

    await t.test("Invalid password", async () => {

        const result = await service.login(
            email,
            "WrongPassword"
        );

        assert.equal(result, null);

    });

    await t.test("Unknown email", async () => {

        const result = await service.login(
            "unknown@example.com",
            password
        );

        assert.equal(result, null);

    });

    await t.test("Empty credentials", async () => {

        const result = await service.login("", "");

        assert.equal(result, null);

    });

    await t.test("Valid JWT", async () => {

        const result = await service.login(
            email,
            password
        );

        const decoded = jwt.verify(
            result.token,
            jwtSecret,
            {
                algorithms: [jwtOptions.algorithm]
            }
        );

        assert.equal(decoded.sub, personId);

    });

    await t.test("JWT expiry", async () => {

        const result = await service.login(
            email,
            password
        );

        const decoded = jwt.verify(
            result.token,
            jwtSecret,
            {
                algorithms: [jwtOptions.algorithm]
            }
        );

        assert.equal(
            decoded.exp - decoded.iat,
            900
        );

    });

    await t.test("Inactive account", async () => {

        db.prepare(`
            UPDATE user_accounts
            SET is_active = 0
            WHERE email = ?
        `).run(email);

        const result = await service.login(
            email,
            password
        );

        assert.equal(result, null);

    });

});