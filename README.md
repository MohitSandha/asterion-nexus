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