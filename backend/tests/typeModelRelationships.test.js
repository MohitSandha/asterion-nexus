
import { test } from "node:test";
import assert from "node:assert/strict";

import Person from "../models/identity/Person.js";
import UserAccount from "../models/identity/UserAccount.js";

import Project from "../models/projects/Project.js";
import ProjectMembership from "../models/projects/ProjectMembership.js";

import KnowledgeResource from "../models/knowledge/KnowledgeResource.js";
import DocumentVersion from "../models/knowledge/DocumentVersion.js";
import ReviewDecision from "../models/knowledge/ReviewDecision.js";
import ProjectResource from "../models/knowledge/ProjectResource.js";

import ProjectDecision from "../models/collaboration/ProjectDecision.js";

import SpecialistProfile from "../models/specialists/SpecialistProfile.js";
import Certification from "../models/specialists/Certification.js";
import SpecialistReservation from "../models/specialists/SpecialistReservation.js";
import ClientAcceptance from "../models/specialists/ClientAcceptance.js";

import InspectionRecord from "../models/inspections/InspectionRecord.js";
import InspectionRevision from "../models/inspections/InspectionRevision.js";

import ManagementReport from "../models/reporting/ManagementReport.js";
import ReportMetric from "../models/reporting/ReportMetric.js";

import {
    PersonRole,
    ReportType
} from "../models/common/Enums.js";

function createContext() {

    const manager = new Person({
        name: "Test Manager",
        role: PersonRole.PROJECT_MANAGER
    });

    const specialist = new Person({
        name: "Test Specialist",
        role: PersonRole.SPECIALIST
    });

    const project = new Project({
        name: "Test Engineering Project"
    });

    return { manager, specialist, project };
}

test("Person can be associated with a user account", () => {

    const { manager } = createContext();

    const account = new UserAccount({
        personId: manager.personId,
        email: "manager@nexus.example",
        passwordHash: "test-hash"
    });

    assert.equal(account.personId, manager.personId);
});

test("Project membership links person and project", () => {

    const { manager, project } = createContext();

    const membership = new ProjectMembership({
        personId: manager.personId,
        projectId: project.projectId,
        role: PersonRole.PROJECT_MANAGER
    });

    assert.equal(membership.personId, manager.personId);
    assert.equal(membership.projectId, project.projectId);
});

test("Knowledge resource is associated with its owner", () => {

    const { manager } = createContext();

    const resource = new KnowledgeResource({
        title: "Engineering Guidelines",
        ownerId: manager.personId
    });

    assert.equal(resource.ownerId, manager.personId);
});

test("Document version belongs to knowledge resource", () => {

    const { manager } = createContext();

    const resource = new KnowledgeResource({
        title: "Engineering Guidelines",
        ownerId: manager.personId
    });

    const version = new DocumentVersion({
        resourceId: resource.resourceId,
        versionNumber: 1,
        content: "Initial document",
        createdBy: manager.personId
    });

    assert.equal(version.resourceId, resource.resourceId);
});

test("Review decision references the correct document version", () => {

    const { manager } = createContext();

    const resource = new KnowledgeResource({
        title: "Engineering Guidelines",
        ownerId: manager.personId
    });

    const version = new DocumentVersion({
        resourceId: resource.resourceId,
        versionNumber: 1,
        content: "Initial document",
        createdBy: manager.personId
    });

    const review = new ReviewDecision({
        versionId: version.versionId,
        reviewerId: manager.personId,
        decision: "approved"
    });

    assert.equal(review.versionId, version.versionId);
});

test("ProjectResource links project and knowledge resource", () => {

    const { manager, project } = createContext();

    const resource = new KnowledgeResource({
        title: "Engineering Guidelines",
        ownerId: manager.personId
    });

    const link = new ProjectResource({
        projectId: project.projectId,
        resourceId: resource.resourceId
    });

    assert.equal(link.projectId, project.projectId);
    assert.equal(link.resourceId, resource.resourceId);
});

test("Project decision belongs to the correct project", () => {

    const { manager, project } = createContext();

    const decision = new ProjectDecision({
        projectId: project.projectId,
        description: "Approve engineering work",
        recordedBy: manager.personId
    });

    assert.equal(decision.projectId, project.projectId);
    assert.equal(decision.recordedBy, manager.personId);
});

test("Specialist profile references a person", () => {

    const { specialist } = createContext();

    const profile = new SpecialistProfile({
        personId: specialist.personId,
        expertise: "Structural Engineering"
    });

    assert.equal(profile.personId, specialist.personId);
});

test("Certification belongs to a specialist profile", () => {

    const { specialist } = createContext();

    const profile = new SpecialistProfile({
        personId: specialist.personId,
        expertise: "Structural Engineering"
    });

    const certification = new Certification({
        specialistId: profile.specialistId,
        name: "Structural Engineering Certificate",
        issuedDate: "2025-01-01",
        expiryDate: "2028-12-31"
    });

    assert.equal(
        certification.specialistId,
        profile.specialistId
    );
});

test("Reservation links specialist and project", () => {

    const { manager, specialist, project } = createContext();

    const profile = new SpecialistProfile({
        personId: specialist.personId,
        expertise: "Structural Engineering"
    });

    const reservation = new SpecialistReservation({
        specialistId: profile.specialistId,
        projectId: project.projectId,
        requestedBy: manager.personId,
        startTime: "2027-01-04T09:00:00Z",
        endTime: "2027-01-04T13:00:00Z"
    });

    assert.equal(reservation.specialistId, profile.specialistId);
    assert.equal(reservation.projectId, project.projectId);
});

test("Client acceptance references reservation and specialist", () => {

    const { manager, specialist, project } = createContext();

    const profile = new SpecialistProfile({
        personId: specialist.personId,
        expertise: "Structural Engineering"
    });

    const reservation = new SpecialistReservation({
        specialistId: profile.specialistId,
        projectId: project.projectId,
        requestedBy: manager.personId,
        startTime: "2027-01-04T09:00:00Z",
        endTime: "2027-01-04T13:00:00Z",
        requiresAcceptance: true
    });

    const client = new Person({
        name: "Test Client",
        role: PersonRole.CLIENT_REPRESENTATIVE
    });

    const acceptance = new ClientAcceptance({
        reservationId: reservation.reservationId,
        specialistId: profile.specialistId,
        reservationRevision: reservation.revisionNumber,
        clientId: client.personId,
        decision: "accepted"
    });

    assert.equal(
        acceptance.matchesReservation(reservation),
        true
    );
});

test("Inspection belongs to a project", () => {

    const { project } = createContext();

    const engineer = new Person({
        name: "Test Engineer",
        role: PersonRole.FIELD_ENGINEER
    });

    const inspection = new InspectionRecord({
        projectId: project.projectId,
        inspectorId: engineer.personId,
        title: "Structural Inspection"
    });

    assert.equal(inspection.projectId, project.projectId);
    assert.equal(inspection.inspectorId, engineer.personId);
});

test("Inspection revision references its inspection", () => {

    const { manager, project } = createContext();

    const inspection = new InspectionRecord({
        projectId: project.projectId,
        inspectorId: manager.personId,
        title: "Structural Inspection"
    });

    const revision = new InspectionRevision({
        inspectionId: inspection.inspectionId,
        revisionNumber: 1,
        content: "Initial inspection findings",
        createdBy: manager.personId
    });

    assert.equal(
        revision.inspectionId,
        inspection.inspectionId
    );
});

test("Report metric belongs to management report", () => {

    const { manager } = createContext();

    const report = new ManagementReport({
        generatedBy: manager.personId,
        reportType: ReportType.PROJECT_SUMMARY,
        periodStart: "2027-01-01",
        periodEnd: "2027-01-31"
    });

    const metric = new ReportMetric({
        reportId: report.reportId,
        metricName: "Active projects",
        metricValue: 3
    });

    assert.equal(metric.reportId, report.reportId);
});
