# Asterion Nexus
## Database Setup

Asterion Nexus uses SQLite for persistent data storage and better-sqlite3 for database connectivity.

### Initialise the Database

Navigate to the backend directory and install the required dependencies.

```bash
cd backend
npm install
```

Start the backend server to initialise the database schema.

```bash
npm run dev
```

### Populate Sample Data

```bash
npm run seed
```

### Run Automated Tests

```bash
npm test
```

### Database Features

- 23 relational database tables
- 12 explicit database indexes
- 10 integrity and protection triggers
- Repository-based data access
- Foreign key enforcement
- Transaction management
- Password hashing
- Content hashing
- Automated database integrity testing

### Database Documentation

Further information is available in [Database Documentation](docs/database.md).

The generated SQLite database files are excluded from version control. The database can be recreated using the schema and seeding scripts.

## Type Model

The Asterion Nexus backend implements a modular domain architecture using JavaScript ES6 classes.

### Domain Features

- UUID-based entity identity
- Private attributes and controlled domain operations
- Reusable domain validation
- Explicit lifecycle enumerations
- Document and inspection content integrity verification
- Specialist reservation and client acceptance validation
- Access governance and reporting domain models
- Business and infrastructure interface contracts

### Persistence Architecture

The domain layer is integrated with SQLite using the Repository and Data Mapper design patterns.

The implementation separates business behaviour from SQL execution and supports validated reconstruction of persistent domain objects.

### Automated Testing

Execute the backend test suite:

```bash
cd backend
npm test
```

Execute the Type Model demonstration:

```bash
node examples/repositoryIntegrationDemo.js
```

### Technical Documentation

- [Database Design](docs/database.md)
- [Type Model Implementation](docs/type-model.md)
- [Type Model Refactoring Audit](docs/type-model-refactoring.md)
- [Type Model Testing](docs/type-model-testing.md)
- [Business Rule Traceability](docs/business-rules.md)
- [Implementation Class Diagram](docs/diagrams/type-model.svg)
- [Interface Architecture](docs/diagrams/interfaces.svg)

## Stage 4 – Authentication and Access Governance

- JWT authentication
- bcrypt password verification
- Protected REST API endpoints
- Role-based access control
- Simulated corporate authority systems
- Authority conflict detection
- Project-specific access policies
- Resource restrictions
- Security integration testing

Detailed documentation: [Security](docs/security.md)