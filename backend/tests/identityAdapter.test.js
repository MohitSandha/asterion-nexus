import test from "node:test";
import assert from "node:assert/strict";

import IdentityAdapter
    from "../adapters/IdentityAdapter.js";

// Simulated repository
const repository = {

    findAuthorityModels(personId) {

        if (personId !== "person1") {
            return [];
        }

        return [

            {
                source: "hr",
                authorityType: "employment_status",
                authorityValue: "active",
                projectId: null
            },

            {
                source: "project_system",
                authorityType: "project_role",
                authorityValue: "field_engineer",
                projectId: "project1"
            },

            {
                source: "client_system",
                authorityType: "client_authorisation",
                authorityValue: "approved",
                projectId: "project1"
            },

            {
                source: "client_system",
                authorityType: "client_authorisation",
                authorityValue: "revoked",
                projectId: "project2"
            }

        ];
    },

    findMembership(personId, projectId) {

        if (
            personId === "person1" &&
            projectId === "project1"
        ) {
            return {
                person_id: personId,
                project_id: projectId,
                is_active: 1
            };
        }

        return null;
    }
};

const adapter = new IdentityAdapter(repository);


// Test 1
test("Recognised role", () => {

    assert.equal(
        adapter.mapRole("field_engineer"),
        "field_engineer"
    );

});


// Test 2
test("Unknown role rejected", () => {

    assert.equal(
        adapter.mapRole("superuser"),
        null
    );

});


// Test 3
test("Retrieve HR employment status", () => {

    const result = adapter.getAuthority(
        "person1",
        "project1"
    );

    assert.equal(
        result.employment[0].authorityValue,
        "active"
    );

});


// Test 4
test("Retrieve project membership", () => {

    const result = adapter.getAuthority(
        "person1",
        "project1"
    );

    assert.equal(
        result.membership.is_active,
        1
    );

});


// Test 5
test("Retrieve project role", () => {

    const result = adapter.getAuthority(
        "person1",
        "project1"
    );

    assert.equal(
        result.projectRoles[0].authorityValue,
        "field_engineer"
    );

});


// Test 6
test("Retrieve client authorisation", () => {

    const result = adapter.getAuthority(
        "person1",
        "project1"
    );

    assert.equal(
        result.client[0].authorityValue,
        "approved"
    );

});


// Test 7
test("Project authority isolation", () => {

    const result = adapter.getAuthority(
        "person1",
        "project2"
    );

    assert.equal(result.client.length, 1);

    assert.equal(
        result.client[0].authorityValue,
        "revoked"
    );

    assert.equal(result.membership, null);

    assert.equal(result.projectRoles.length, 0);

});


// Test 8
test("Unknown person has no authority", () => {

    const result = adapter.getAuthority(
        "unknown",
        "project1"
    );

    assert.equal(result.employment.length, 0);
    assert.equal(result.membership, null);
    assert.equal(result.client.length, 0);

});