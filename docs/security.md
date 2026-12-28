# Authentication and Access Governance

## 1. Overview

Asterion Nexus implements authentication and access governance to protect business operations, project information and confidential resources.

## 2. Security Technologies

| Technology | Purpose |
|---|---|
| JWT | Token-based authentication |
| bcryptjs | Password hashing and verification |
| Helmet | HTTP security headers |
| Express Rate Limit | Login request rate limiting |
| SQLite | Account, permission and authority persistence |

## 3. Authentication

Users authenticate using their registered email address and password. Passwords are verified against stored bcrypt hashes.

Successful authentication generates a JWT with a validity period of 15 minutes. Protected endpoints verify the token and check the current account status before processing requests.

## 4. REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/login | Authenticate a user |
| GET | /api/auth/me | Retrieve authenticated user information |

## 5. Access Governance

Access Governance combines role-based permissions, project memberships, authority statements, access policies and resource restrictions.

Three external corporate systems are simulated using SQLite:

- Human Resources System
- Project Management System
- Client Authority System

Access is denied when required authority information is missing, conflicting or invalid. Explicit denial takes precedence over permission allowances.

## 6. Implementation Components

| Component | Responsibility |
|---|---|
| AuthenticationService | Credential verification and token generation |
| IdentityAdapter | Retrieval of corporate authority information |
| AccessGovernanceService | Authority reconciliation and access decisions |
| PersonRepository | Account and identity persistence |
| GovernanceRepository | Membership, policy and authority persistence |
| authRoutes | Authentication endpoints and middleware |

## 7. Testing

The regression test suite recorded 447 successful tests with zero failures.

Security integration testing covers authentication, protected endpoints, project isolation, conflicting authority and resource restrictions.

## 8. Limitations

External corporate systems are simulated rather than connected to live services. Advanced session management, multi-factor authentication and token refresh are outside the prototype scope.

Demonstration credentials must not be used in public deployment. Business endpoint authorisation will be integrated during subsequent implementation stages.