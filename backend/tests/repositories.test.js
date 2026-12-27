
import { test, after } from "node:test";
import assert from "node:assert/strict";

import db from "../database/connection.js";

import PersonRepository from "../repositories/PersonRepository.js";
import ProjectRepository from "../repositories/ProjectRepository.js";
import KnowledgeRepository from "../repositories/KnowledgeRepository.js";
import SpecialistRepository from "../repositories/SpecialistRepository.js";
import CollaborationRepository from "../repositories/CollaborationRepository.js";
import InspectionRepository from "../repositories/InspectionRepository.js";
import GovernanceRepository from "../repositories/GovernanceRepository.js";
import ReportingRepository from "../repositories/ReportingRepository.js";
import AuditRepository from "../repositories/AuditRepository.js";

const persons = new PersonRepository();
const projects = new ProjectRepository();
const knowledge = new KnowledgeRepository();
const specialists = new SpecialistRepository();
const collaboration = new CollaborationRepository();
const inspections = new InspectionRepository();
const governance = new GovernanceRepository();
const reporting = new ReportingRepository();
const audit = new AuditRepository();

test("Retrieve sample persons", () => {
    assert.equal(persons.findAll().length, 8);
});

test("Find project manager by email", () => {
    const person = persons.findByEmail(
        "james@nexus.example"
    );

    assert.ok(person);
    assert.equal(person.role, "project_manager");
});

test("Retrieve projects", () => {
    assert.equal(projects.findAll().length, 3);
});

test("Retrieve knowledge resources", () => {
    assert.equal(knowledge.findAll().length, 4);
});

test("Search knowledge resources", () => {
    const results = knowledge.search("Structural");

    assert.equal(results.length, 1);
});

test("Retrieve specialist profiles", () => {
    assert.equal(specialists.findAll().length, 3);
});

test("Detect overlapping reservation", () => {
    const specialist =
        specialists.findByExpertise("Structural")[0];

    assert.ok(specialist);

    const conflicts =
        specialists.findOverlappingReservations(
            specialist.specialist_id,
            "2027-01-04T10:00:00.000Z",
            "2027-01-04T12:00:00.000Z"
        );

    assert.equal(conflicts.length, 1);
});

test("Retrieve project decisions", () => {
    const project = projects.findAll()[0];

    const decisions = collaboration.findDecisions(
        project.project_id
    );

    assert.equal(decisions.length, 1);
});

test("Retrieve inspection records", () => {
    const results = projects.findAll().flatMap(
        project => inspections.findByProject(
            project.project_id
        )
    );

    assert.equal(results.length, 2);
});

test("Verify project manager membership", () => {
    const person = persons.findByEmail(
        "james@nexus.example"
    );

    const project = projects.findAll()[0];

    const membership = governance.findMembership(
        person.person_id,
        project.project_id
    );

    assert.ok(membership);
    assert.equal(membership.role, "project_manager");
});

test("Retrieve project statistics", () => {
    assert.equal(reporting.countProjects(), 3);
});

test("Retrieve audit records for unknown entity", () => {
    const results = audit.findByEntity(
        "project",
        "non-existent-id"
    );

    assert.equal(results.length, 0);
});

after(() => {
    db.close();
});
