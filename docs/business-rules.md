# Asterion Nexus – Business Rule Traceability

## Implementation Status at Stage 3

This document maps the business rules identified during Coursework 1 to the implemented Type Model and persistence mechanisms.

| Rule | Business requirement | Implementation mechanism | Status |
|---|---|---|---|
| BR01 | Preserve published document versions | DocumentVersion lifecycle and SQLite immutability triggers | Core invariant implemented |
| BR02 | Require approval before publication | ReviewDecision and DocumentVersion publication validation | Partial |
| BR03 | Respect ownership and withdrawal restrictions | KnowledgeResource and ResourceRestriction | Partial |
| BR04 | Enforce authorised project access | ProjectMembership and AccessPolicy | Partial |
| BR05 | Require valid specialist certifications throughout assignments | Certification validity operations | Partial |
| BR06 | Prevent overlapping confirmed reservations | Reservation overlap detection, transactional confirmation and SQLite triggers | Core invariant implemented |
| BR07 | Require acceptance of the actual specialist | ClientAcceptance and reservation revision matching | Partial |
| BR08 | Preserve signed inspection revisions | InspectionRevision, ClientSignature and immutability triggers | Core invariant implemented |
| BR09 | Prevent duplicate submissions and detect revision conflicts | SyncSubmission, idempotency keys and unique constraints | Partial |
| BR10 | Protect confidential resource metadata | ResourceClassification, ResourceRestriction and AccessPolicy | Partial |
| BR11 | Prevent conflicting authority information from granting access | AuthorityStatement and AccessEvaluation | Partial |
| BR12 | Prevent disclosure of restricted management information | ManagementReport and ReportMetric disclosure status | Partial |

## Remaining Business Component Verification

### Knowledge Management

Verify reviewer authority, publication approval policy, ownership restrictions and authorised resource discovery.

### Project Collaboration

Verify project-specific permissions and decision approval authority.

### Specialist Allocation

Verify specialist eligibility, required certifications, latest client acceptance and atomic reservation confirmation.

### Field Inspection

Verify signer authority, revision lineage, idempotent synchronisation and conflict handling.

### Access Governance

Verify authentication, project membership, permission evaluation, external authority reconciliation and fail-closed access decisions.

### Management Reporting

Verify viewer-specific report authorisation, metric filtering and protection against indirect disclosure.

## Verification Evidence

- Automated domain model tests
- Database integrity tests
- Business invariant tests
- Interface contract tests
- Mapper round-trip tests
- Repository integration tests

## Limitations

The existence of a domain model or successful unit test does not establish complete business rule compliance. Full verification requires integrated business components, REST API operations and end-to-end testing.

This traceability matrix will be updated as subsequent implementation stages are completed.