
import db from "../database/connection.js";

import PersonRepository from
    "../repositories/PersonRepository.js";

import ProjectRepository from
    "../repositories/ProjectRepository.js";

import KnowledgeRepository from
    "../repositories/KnowledgeRepository.js";

import SpecialistRepository from
    "../repositories/SpecialistRepository.js";

import InspectionRepository from
    "../repositories/InspectionRepository.js";

try {

    const personRepository = new PersonRepository();
    const projectRepository = new ProjectRepository();
    const knowledgeRepository = new KnowledgeRepository();
    const specialistRepository = new SpecialistRepository();
    const inspectionRepository = new InspectionRepository();

    const persons = personRepository.findAllPersonModels();

    console.log("\nPERSON MODELS");

    console.table(persons.map(person => ({
        name: person.name,
        role: person.role,
        type: person.constructor.name
    })));

    const projects = projectRepository.findAllProjectModels();

    console.log("\nPROJECT MODELS");

    console.table(projects.map(project => ({
        name: project.name,
        active: project.isActive(),
        type: project.constructor.name
    })));

    const resources = knowledgeRepository.findResourceModels();

    console.log("\nKNOWLEDGE RESOURCES");

    console.table(resources.map(resource => ({
        title: resource.title,
        confidential: resource.isConfidential(),
        type: resource.constructor.name
    })));

    const versions = resources.flatMap(resource =>
        knowledgeRepository.findVersionModels(
            resource.resourceId
        )
    );

    console.log("\nDOCUMENT VERSIONS");

    console.table(versions.map(version => ({
        version: version.versionNumber,
        status: version.status,
        integrity: version.verifyIntegrity(),
        type: version.constructor.name
    })));

    const specialists = specialistRepository.findProfileModels();

    console.log("\nSPECIALIST PROFILES");

    console.table(specialists.map(specialist => ({
        expertise: specialist.expertise,
        active: specialist.isActive,
        type: specialist.constructor.name
    })));

    const reservations = specialists.flatMap(specialist =>
        specialistRepository.findReservationModels(
            specialist.specialistId
        )
    );

    console.log("\nSPECIALIST RESERVATIONS");

    console.table(reservations.map(reservation => ({
        status: reservation.status,
        acceptanceRequired: reservation.requiresAcceptance,
        revision: reservation.revisionNumber,
        type: reservation.constructor.name
    })));

    const inspections = projects.flatMap(project =>
        inspectionRepository.findInspectionModels(
            project.projectId
        )
    );

    console.log("\nFIELD INSPECTIONS");

    console.table(inspections.map(inspection => ({
        title: inspection.title,
        status: inspection.status,
        type: inspection.constructor.name
    })));

    console.log(
        "\nRepository integration demonstration completed"
    );

} finally {

    db.close();
}
