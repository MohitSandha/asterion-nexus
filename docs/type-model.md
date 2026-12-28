# Asterion Nexus – Type Model Implementation

## 1. Introduction

The Type Model translates the conceptual business model established during Coursework 1 into an executable software representation. It defines the principal domain entities, associations, attributes, operations, lifecycle transitions and business invariants required by the Asterion Nexus system.

The implementation uses JavaScript ES6 classes within a Node.js backend and integrates with SQLite through the Repository and Data Mapper design patterns.

## 2. Implementation Objectives

- Translate the conceptual Type Model into executable domain classes.
- Encapsulate entity attributes and business behaviour.
- Implement domain validation and lifecycle constraints.
- Maintain separation between domain logic and persistent storage.
- Establish business and infrastructure interface contracts.
- Support automated testing and component-based development.

## 3. Domain Model Organisation

| Package | Principal classes |
|---|---|
| Common | BaseEntity, Validator, DomainError, Enumerations |
| Identity | Person, UserAccount |
| Projects | Project, ProjectMembership |
| Knowledge | KnowledgeResource, DocumentVersion, ReviewDecision, ProjectResource |
| Collaboration | ProjectDecision |
| Specialists | SpecialistProfile, Certification, SpecialistReservation, ClientAcceptance |
| Inspections | InspectionRecord, InspectionRevision, ClientSignature, SyncSubmission |
| Governance | AccessPolicy, AuthorityStatement, ResourceRestriction, AccessEvaluation |
| Reporting | ManagementReport, ReportMetric, AuditLog |

The implementation defines 23 persistent model types and an additional AccessEvaluation value object.

## 4. Object-Oriented Design

### 4.1 Encapsulation

Private JavaScript class fields protect internal entity attributes. Public operations provide controlled access to entity state and enforce permitted modifications.

### 4.2 Abstraction and Inheritance

BaseEntity provides a shared abstraction for domain identity, equality comparison and serialisation. Persistent entities inherit common identity behaviour rather than duplicating its implementation.

ProjectResource represents a composite association and therefore uses the project and resource identifiers as its identity.

### 4.3 Polymorphism

Business and infrastructure interface contracts establish common operations that can be provided by alternative implementations. Runtime contract validation supports dependency injection and component substitutability.

### 4.4 Domain Validation

A reusable Validator utility provides validation of UUIDs, strings, numbers, Boolean values, enumerations and date ranges. DomainError represents invalid domain operations using identifiable error codes.

## 5. Business Behaviour

### Knowledge Management

Document versions support controlled transitions between draft, under review, approved, rejected and published states. Published versions cannot be modified. SHA-256 content hashes support integrity verification.

### Project Collaboration

Project decisions support pending, approved and rejected states. Finalised decisions cannot be modified through the domain model.

### Specialist Allocation

Specialist profiles, certifications, reservations and client acceptances represent specialist allocation requirements. Reservation models detect overlapping intervals and validate whether client acceptance corresponds to the current reservation revision.

### Field Inspection

Inspection records and revisions support inspection submission, signature association and subsequent revisions. Signed revisions are protected against modification. Synchronisation submissions provide idempotency and revision conflict detection.

### Access Governance

Access policies, authority statements and resource restrictions represent project-specific permissions and external authority information. Complete authorisation and authority reconciliation will be implemented in the Access Governance component.

### Management Reporting

Management reports and report metrics distinguish authorised and restricted information. Audit records provide traceability of system actions.

## 6. Persistence Integration

The Type Model is integrated with SQLite using specialised Data Mapper classes and domain-oriented repository methods.

The mapping layer converts snake_case database columns into camelCase domain attributes, SQLite integer values into JavaScript Booleans and persistent JSON into appropriate domain representations.

Domain constructors validate reconstructed objects, whilst repository classes remain responsible for SQL execution and transactional persistence.

The domain classes do not contain SQL statements or establish database connections.

## 7. Interface Contracts

Six business interface contracts and five infrastructure interface contracts have been defined.

JavaScript runtime validation verifies that implementing components provide the required operations. JSDoc documents expected parameters and return types.

Business interfaces support asynchronous operations, whilst SQLite transaction-sensitive infrastructure operations remain synchronous.

## 8. Testing Strategy

The Type Model is supported by automated unit tests, interface contract tests, domain relationship tests, business invariant tests, mapper round-trip tests and repository integration tests.

The testing process also validates seeded database records and checks SQLite integrity and foreign key constraints.

Actual execution results are recorded in type-model-testing.md and the associated testing evidence directory.

## 9. Design Diagrams

- diagrams/type-model.puml
- diagrams/type-model.svg
- diagrams/interfaces.puml
- diagrams/interfaces.svg

## 10. Limitations

The Type Model provides the structural and behavioural foundation for the business components. Complete authentication, authorisation, external authority reconciliation and end-to-end business workflows remain outstanding.

Runtime interface validation does not provide compile-time type checking.

Mapper round-trip tests do not independently establish complete SQL persistence consistency for every model.

Some conceptual features, including discussion threads, organisational ownership and resource variants, have not been fully represented in the current prototype.

## 11. Conclusion

The implemented Type Model establishes a modular, validated and persistence-independent domain layer for Asterion Nexus. It provides a foundation for subsequent authentication, business component implementation, REST API development and mobile web integration.# Asterion Nexus – Type Model Implementation

## 1. Introduction

The Type Model translates the conceptual business model established during Coursework 1 into an executable software representation. It defines the principal domain entities, associations, attributes, operations, lifecycle transitions and business invariants required by the Asterion Nexus system.

The implementation uses JavaScript ES6 classes within a Node.js backend and integrates with SQLite through the Repository and Data Mapper design patterns.

## 2. Implementation Objectives

- Translate the conceptual Type Model into executable domain classes.
- Encapsulate entity attributes and business behaviour.
- Implement domain validation and lifecycle constraints.
- Maintain separation between domain logic and persistent storage.
- Establish business and infrastructure interface contracts.
- Support automated testing and component-based development.

## 3. Domain Model Organisation

| Package | Principal classes |
|---|---|
| Common | BaseEntity, Validator, DomainError, Enumerations |
| Identity | Person, UserAccount |
| Projects | Project, ProjectMembership |
| Knowledge | KnowledgeResource, DocumentVersion, ReviewDecision, ProjectResource |
| Collaboration | ProjectDecision |
| Specialists | SpecialistProfile, Certification, SpecialistReservation, ClientAcceptance |
| Inspections | InspectionRecord, InspectionRevision, ClientSignature, SyncSubmission |
| Governance | AccessPolicy, AuthorityStatement, ResourceRestriction, AccessEvaluation |
| Reporting | ManagementReport, ReportMetric, AuditLog |

The implementation defines 23 persistent model types and an additional AccessEvaluation value object.

## 4. Object-Oriented Design

### 4.1 Encapsulation

Private JavaScript class fields protect internal entity attributes. Public operations provide controlled access to entity state and enforce permitted modifications.

### 4.2 Abstraction and Inheritance

BaseEntity provides a shared abstraction for domain identity, equality comparison and serialisation. Persistent entities inherit common identity behaviour rather than duplicating its implementation.

ProjectResource represents a composite association and therefore uses the project and resource identifiers as its identity.

### 4.3 Polymorphism

Business and infrastructure interface contracts establish common operations that can be provided by alternative implementations. Runtime contract validation supports dependency injection and component substitutability.

### 4.4 Domain Validation

A reusable Validator utility provides validation of UUIDs, strings, numbers, Boolean values, enumerations and date ranges. DomainError represents invalid domain operations using identifiable error codes.

## 5. Business Behaviour

### Knowledge Management

Document versions support controlled transitions between draft, under review, approved, rejected and published states. Published versions cannot be modified. SHA-256 content hashes support integrity verification.

### Project Collaboration

Project decisions support pending, approved and rejected states. Finalised decisions cannot be modified through the domain model.

### Specialist Allocation

Specialist profiles, certifications, reservations and client acceptances represent specialist allocation requirements. Reservation models detect overlapping intervals and validate whether client acceptance corresponds to the current reservation revision.

### Field Inspection

Inspection records and revisions support inspection submission, signature association and subsequent revisions. Signed revisions are protected against modification. Synchronisation submissions provide idempotency and revision conflict detection.

### Access Governance

Access policies, authority statements and resource restrictions represent project-specific permissions and external authority information. Complete authorisation and authority reconciliation will be implemented in the Access Governance component.

### Management Reporting

Management reports and report metrics distinguish authorised and restricted information. Audit records provide traceability of system actions.

## 6. Persistence Integration

The Type Model is integrated with SQLite using specialised Data Mapper classes and domain-oriented repository methods.

The mapping layer converts snake_case database columns into camelCase domain attributes, SQLite integer values into JavaScript Booleans and persistent JSON into appropriate domain representations.

Domain constructors validate reconstructed objects, whilst repository classes remain responsible for SQL execution and transactional persistence.

The domain classes do not contain SQL statements or establish database connections.

## 7. Interface Contracts

Six business interface contracts and five infrastructure interface contracts have been defined.

JavaScript runtime validation verifies that implementing components provide the required operations. JSDoc documents expected parameters and return types.

Business interfaces support asynchronous operations, whilst SQLite transaction-sensitive infrastructure operations remain synchronous.

## 8. Testing Strategy

The Type Model is supported by automated unit tests, interface contract tests, domain relationship tests, business invariant tests, mapper round-trip tests and repository integration tests.

The testing process also validates seeded database records and checks SQLite integrity and foreign key constraints.

Actual execution results are recorded in type-model-testing.md and the associated testing evidence directory.

## 9. Design Diagrams

- diagrams/type-model.puml
- diagrams/type-model.svg
- diagrams/interfaces.puml
- diagrams/interfaces.svg

## 10. Limitations

The Type Model provides the structural and behavioural foundation for the business components. Complete authentication, authorisation, external authority reconciliation and end-to-end business workflows remain outstanding.

Runtime interface validation does not provide compile-time type checking.

Mapper round-trip tests do not independently establish complete SQL persistence consistency for every model.

Some conceptual features, including discussion threads, organisational ownership and resource variants, have not been fully represented in the current prototype.

## 11. Conclusion

The implemented Type Model establishes a modular, validated and persistence-independent domain layer for Asterion Nexus. It provides a foundation for subsequent authentication, business component implementation, REST API development and mobile web integration.