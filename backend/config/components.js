import db from "../database/connection.js";

// Repositories
import PersonRepository from "../repositories/PersonRepository.js";
import ProjectRepository from "../repositories/ProjectRepository.js";
import KnowledgeRepository from "../repositories/KnowledgeRepository.js";
import CollaborationRepository from "../repositories/CollaborationRepository.js";
import SpecialistRepository from "../repositories/SpecialistRepository.js";
import InspectionRepository from "../repositories/InspectionRepository.js";
import GovernanceRepository from "../repositories/GovernanceRepository.js";
import ReportingRepository from "../repositories/ReportingRepository.js";
import AuditRepository from "../repositories/AuditRepository.js";

// Governance
import IdentityAdapter from "../adapters/IdentityAdapter.js";
import AccessGovernanceService from "../services/AccessGovernanceService.js";

// Business components
import KnowledgeManagement from "../components/knowledge/KnowledgeManagement.js";
import ProjectCollaboration from "../components/collaboration/ProjectCollaboration.js";
import SpecialistAllocation from "../components/specialists/SpecialistAllocation.js";
import FieldInspection from "../components/inspections/FieldInspection.js";
import ManagementReporting from "../components/reporting/ManagementReporting.js";


// Initialise repositories
export const personRepository = new PersonRepository(db);
export const projectRepository = new ProjectRepository(db);
export const knowledgeRepository = new KnowledgeRepository(db);
export const collaborationRepository = new CollaborationRepository(db);
export const specialistRepository = new SpecialistRepository(db);
export const inspectionRepository = new InspectionRepository(db);
export const governanceRepository = new GovernanceRepository(db);
export const reportingRepository = new ReportingRepository(db);
export const auditRepository = new AuditRepository(db);


// Initialise Access Governance
const identityAdapter = new IdentityAdapter(
    governanceRepository
);

export const governance = new AccessGovernanceService(
    governanceRepository,
    identityAdapter
);


// Initialise business components
export const knowledgeManagement = new KnowledgeManagement(
    knowledgeRepository,
    governance,
    auditRepository
);

export const projectCollaboration = new ProjectCollaboration(
    collaborationRepository,
    governance,
    auditRepository
);

export const specialistAllocation = new SpecialistAllocation(
    specialistRepository,
    governance,
    auditRepository
);

export const fieldInspection = new FieldInspection(
    inspectionRepository,
    governance,
    auditRepository
);

export const managementReporting = new ManagementReporting(
    reportingRepository,
    governance,
    auditRepository
);