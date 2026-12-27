
import { test } from "node:test";
import assert from "node:assert/strict";

import BaseEntity from "../models/common/BaseEntity.js";
import DomainError from "../models/common/DomainError.js";
import Validator from "../models/common/Validator.js";

import {
    ProjectStatus,
    ReservationStatus
} from "../models/common/Enums.js";

class TestEntity extends BaseEntity {}

class OtherEntity extends BaseEntity {}

test("Generate entity UUID automatically", () => {

    const entity = new TestEntity();

    assert.equal(typeof entity.id, "string");
    assert.equal(entity.id.length, 36);
});

test("Prevent direct BaseEntity instantiation", () => {

    assert.throws(() => {
        new BaseEntity();
    }, DomainError);
});

test("Reject invalid entity UUID", () => {

    assert.throws(() => {
        new TestEntity("invalid-id");
    }, DomainError);
});

test("Compare entities with matching identifiers", () => {

    const first = new TestEntity();
    const second = new TestEntity(first.id);

    assert.equal(first.equals(second), true);
});

test("Distinguish different entity types", () => {

    const first = new TestEntity();
    const second = new OtherEntity(first.id);

    assert.equal(first.equals(second), false);
});

test("Reject missing mandatory value", () => {

    assert.throws(() => {
        Validator.required("", "Name");
    }, DomainError);
});

test("Validate non-empty string", () => {

    assert.equal(
        Validator.string("  James Wilson  ", "Name"),
        "James Wilson"
    );
});

test("Validate email address", () => {

    assert.equal(
        Validator.email("James@nexus.example"),
        "james@nexus.example"
    );
});

test("Reject invalid email address", () => {

    assert.throws(() => {
        Validator.email("invalid-email");
    }, DomainError);
});

test("Reject negative integer", () => {

    assert.throws(() => {
        Validator.integer(-1, "Experience");
    }, DomainError);
});

test("Accept valid enumeration value", () => {

    assert.equal(
        Validator.enum(
            "active",
            ProjectStatus,
            "Project status"
        ),
        ProjectStatus.ACTIVE
    );
});

test("Reject invalid enumeration value", () => {

    assert.throws(() => {

        Validator.enum(
            "unknown",
            ReservationStatus,
            "Reservation status"
        );

    }, DomainError);
});

test("Accept valid date range", () => {

    const result = Validator.dateRange(
        "2027-01-04T09:00:00Z",
        "2027-01-04T17:00:00Z"
    );

    assert.equal(
        result.start,
        "2027-01-04T09:00:00.000Z"
    );

    assert.equal(
        result.end,
        "2027-01-04T17:00:00.000Z"
    );
});

test("Reject invalid date range", () => {

    assert.throws(() => {

        Validator.dateRange(
            "2027-01-04T17:00:00Z",
            "2027-01-04T09:00:00Z"
        );

    }, DomainError);
});

test("Prevent modification of enumerations", () => {

    assert.equal(
        Object.isFrozen(ProjectStatus),
        true
    );
});
