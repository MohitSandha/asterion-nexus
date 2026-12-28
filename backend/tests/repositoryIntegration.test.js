
import { test, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

import persistentDb from "../database/connection.js";

import PersonRepository from
    "../repositories/PersonRepository.js";

import ProjectRepository from
    "../repositories/ProjectRepository.js";

import CollaborationRepository from
    "../repositories/CollaborationRepository.js";

import ReportingRepository from
    "../repositories/ReportingRepository.js";

import AuditRepository from
    "../repositories/AuditRepository.js";

import Person from "../models/identity/Person.js";
import Project from "../models/projects/Project.js";

import ProjectDecision from
    "../models/collaboration/ProjectDecision.js";

import ManagementReport from
    "../models/reporting/ManagementReport.js";

import ReportMetric from
    "../models/reporting/ReportMetric.js";

import AuditLog from
    "../models/reporting/AuditLog.js";

import {
    PersonRole,
    ReportType,
    AuditAction
} from "../models/common/Enums.js";

let db;
let personRepository;
let projectRepository;
let collaborationRepository;
let reportingRepository;
let auditRepository;
let person;
let project;

beforeEach(() => {

    db = new Database(":memory:");

    db.pragma("foreign_keys = ON");

    const schema = fs.readFileSync(
        new URL(
            "../database/schema.sql",
            import.meta.url
        ),
        "utf8"
    );

    db.exec(schema);

    personRepository = new PersonRepository(db);
    projectRepository = new ProjectRepository(db);

    collaborationRepository =
        new CollaborationRepository(db);

    reportingRepository =
        new ReportingRepository(db);

    auditRepository = new AuditRepository(db);

    person = new Person({
        name: "Test Manager",
        role: PersonRole.PROJECT_MANAGER
    });

    personRepository.createPersonModel(person);

    project = new Project({
        name: "Test Engineering Project"
    });

    projectRepository.createProjectModel(project);
});

afterEach(() => {
    db.close();
});

after(() => {
    persistentDb.close();
});

test("Persist and retrieve Person domain object", () => {

    const loaded = personRepository.findPersonModel(
        person.personId
    );

    assert.ok(loaded instanceof Person);
    assert.equal(loaded.equals(person), true);
    assert.equal(loaded.name, person.name);
});

test("Return null for unknown person", () => {

    assert.equal(
        personRepository.findPersonModel(randomUUID()),
        null
    );
});

test("Persist and retrieve Project domain object", () => {

    const loaded = projectRepository.findProjectModel(
        project.projectId
    );

    assert.ok(loaded instanceof Project);
    assert.equal(loaded.equals(project), true);
    assert.equal(loaded.isActive(), true);
});

test("Persist project decision lifecycle", () => {

    const decision = new ProjectDecision({
        projectId: project.projectId,
        description: "Approve inspection",
        recordedBy: person.personId
    });

    collaborationRepository.createDecisionModel(decision);

    decision.approve();

    assert.equal(
        collaborationRepository.saveDecisionModel(decision),
        true
    );

    const loaded = collaborationRepository.findDecisionModel(
        decision.decisionId
    );

    assert.equal(loaded.isApproved(), true);
});

test("Prevent persistent modification of finalised decision", () => {

    const decision = new ProjectDecision({
        projectId: project.projectId,
        description: "Approve inspection",
        recordedBy: person.personId
    });

    collaborationRepository.createDecisionModel(decision);

    decision.approve();

    collaborationRepository.saveDecisionModel(decision);

    assert.equal(
        collaborationRepository.saveDecisionModel(decision),
        false
    );
});

test("Persist report and authorised metric", () => {

    const report = new ManagementReport({
        generatedBy: person.personId,
        reportType: ReportType.PROJECT_SUMMARY,
        periodStart: "2027-01-01",
        periodEnd: "2027-01-31"
    });

    reportingRepository.createReportModel(report);

    const metric = new ReportMetric({
        reportId: report.reportId,
        metricName: "Accessible projects",
        metricValue: 1
    });

    reportingRepository.addMetricModel(metric);

    metric.authorise();

    reportingRepository.saveMetricDisclosure(metric);

    const loadedReport = reportingRepository.findReportModel(
        report.reportId
    );

    const metrics = reportingRepository.findMetricModels(
        report.reportId
    );

    assert.deepEqual(
        loadedReport.getAuthorisedMetrics(metrics),
        [{
            metricName: "Accessible projects",
            metricValue: 1
        }]
    );
});

test("Persist audit record with original identity", () => {

    const audit = new AuditLog({
        personId: person.personId,
        action: AuditAction.CREATE,
        entityType: "project",
        entityId: project.projectId,
        details: {
            outcome: "success"
        }
    });

    auditRepository.createAuditModel(audit);

    const records = auditRepository.findAuditModelsByEntity(
        "project",
        project.projectId
    );

    assert.equal(records.length, 1);
    assert.ok(records[0] instanceof AuditLog);
    assert.equal(records[0].auditId, audit.auditId);
    assert.deepEqual(records[0].details, audit.details);
});

test("Database integrity preserved after integration", () => {

    const result = db.pragma(
        "integrity_check",
        { simple: true }
    );

    assert.equal(result, "ok");

    assert.deepEqual(
        db.pragma("foreign_key_check"),
        []
    );
});
