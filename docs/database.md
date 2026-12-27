# Asterion Nexus – Database Documentation

## 1. Overview

The Asterion Nexus database provides persistent storage for the component-based mobile web application. The relational database schema was developed from the Coursework 1 Type Model and extended to support authentication, data integrity, access governance, auditing and offline synchronisation.

## 2. Technology Selection

SQLite was selected as the relational database management system because of its lightweight architecture, minimal configuration requirements, portability and support for ACID transactions.

The better-sqlite3 library provides synchronous database access from the Node.js backend.

| Technology | Purpose |
|---|---|
| SQLite | Relational data storage |
| better-sqlite3 | Database connectivity |
| Node.js | Server-side execution |
| bcryptjs | Password hashing |
| SHA-256 | Content hashing |
| Node.js Test Runner | Automated testing |

## 3. Database Architecture

The database layer follows the Repository Design Pattern, separating SQL operations from business components and REST API controllers.

The BaseRepository class provides reusable methods for retrieving records, executing SQL statements and managing transactions. Specialised repositories encapsulate persistence operations for individual business domains.

## 4. Database Structure

The implemented schema contains 23 relational tables.

| Domain | Tables |
|---|---|
| Identity and Project Management | persons, user_accounts, projects, project_memberships |
| Knowledge Management | knowledge_resources, document_versions, review_decisions, project_resources, resource_restrictions |
| Project Collaboration | project_decisions |
| Specialist Allocation | specialist_profiles, certifications, specialist_reservations, client_acceptances |
| Field Inspection | inspection_records, inspection_revisions, client_signatures, sync_submissions |
| Access Governance | access_policies, authority_statements, audit_logs |
| Management Reporting | management_reports, report_metrics |

## 5. Database Design Principles

The database was designed using the following principles:

- UUID-based primary keys.
- Foreign key relationships.
- Composite unique constraints.
- Mandatory field validation.
- Restricted status values using CHECK constraints.
- UTC timestamps.
- Parameterised SQL queries.
- Transaction-based operations.
- Preservation of historical records.
- Indexing of frequently queried attributes.

The schema aims to minimise data redundancy through relational normalisation.

## 6. Repository Implementation

The persistence layer consists of the following classes:

- BaseRepository
- PersonRepository
- ProjectRepository
- KnowledgeRepository
- CollaborationRepository
- SpecialistRepository
- InspectionRepository
- GovernanceRepository
- ReportingRepository
- AuditRepository

Dependency injection allows repositories to operate with alternative database connections for testing purposes.

## 7. Data Integrity and Business Rules

Database constraints and triggers provide an additional layer of protection for selected business rules.

| Business Rule | Implementation |
|---|---|
| BR01 | Published document versions are protected against modification and deletion. |
| BR06 | Overlapping confirmed specialist reservations are prevented. |
| BR08 | Signed inspection revisions and associated signatures are protected against modification and deletion. |
| BR09 | Unique idempotency keys prevent duplicate offline submission records. Partial implementation. |

Audit records are also protected against modification and deletion through database triggers.

Remaining business rules require implementation within the business components.

## 8. Sample Data

A database seeding script creates fictional engineering projects, users, specialist profiles, certifications, knowledge resources, reservations and inspection records.

The initial dataset contains 64 records and includes different reservation states, expired certifications and multiple document revisions to support development and testing.

## 9. Database Testing

The automated testing suite consists of:

- 12 repository smoke tests.
- 17 database integrity tests.

The integrity tests use an isolated in-memory SQLite database to avoid modifying persistent application records.

Testing covers foreign key constraints, duplicate records, reservation overlaps, published document immutability, signed inspection protection, transaction rollback and duplicate offline submissions.

Actual execution results should be recorded in the accompanying testing evidence.

## 10. Security Considerations

Passwords are stored using bcrypt hashing. Parameterised SQL statements reduce SQL injection risks when handling data values.

Database-level integrity mechanisms complement, but do not replace, authentication, authorisation and business-rule validation.

Development credentials must not be used in a production environment.

## 11. Limitations

SQLite is suitable for the current coursework prototype. However, its single-writer architecture may limit scalability under intensive concurrent write workloads.

The current implementation does not provide a complete database migration framework, distributed database replication or comprehensive business-rule enforcement.

Document variants, detailed collaboration discussions and some organisational ownership requirements require further implementation or documented scope decisions.

## 12. Future Development

The next development stage will implement the object-oriented Type Model and establish domain classes representing the business concepts defined in Coursework 1.

These classes will subsequently be integrated with the repositories and business components.