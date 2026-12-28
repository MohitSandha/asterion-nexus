
import { test, after } from "node:test";
import assert from "node:assert/strict";

import db from "../database/connection.js";

import SpecialistRepository
    from "../repositories/SpecialistRepository.js";

import AuditRepository
    from "../repositories/AuditRepository.js";

import {
    InterfaceContract,
    IReservationRepository,
    IAuditTrail
} from "../interfaces/index.js";

test("SpecialistRepository satisfies reservation contract", () => {

    const repository = new SpecialistRepository();

    assert.equal(

        InterfaceContract.assertImplementation(
            repository,
            IReservationRepository
        ),

        true
    );
});

test("AuditRepository satisfies audit trail contract", () => {

    const repository = new AuditRepository();

    assert.equal(

        InterfaceContract.assertImplementation(
            repository,
            IAuditTrail
        ),

        true
    );
});

after(() => {
    db.close();
});
