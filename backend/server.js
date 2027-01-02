
/**
 * Asterion Nexus - Backend Server
 *
 * Main entry point for the Express application.
 * Configures middleware, database initialisation, REST API routes,
 * security mechanisms and centralised error handling.
 */

// ============================================================
// 1. External Dependencies
// ============================================================

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

// ============================================================
// 2. Database and Repository
// ============================================================

import db from "./database/connection.js";
import { initialiseDatabase } from "./database/initialise.js";
import PersonRepository from "./repositories/PersonRepository.js";

// ============================================================
// 3. Security and Middleware
// ============================================================

import { loginLimiter } from "./config/security.js";
import errorHandler from "./middleware/errorHandler.js";

// ============================================================
// 4. REST API Routes
// ============================================================

import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import knowledgeRoutes from "./routes/knowledgeRoutes.js";
import collaborationRoutes from "./routes/collaborationRoutes.js";
import specialistRoutes from "./routes/specialistRoutes.js";
import inspectionRoutes from "./routes/inspectionRoutes.js";
import reportingRoutes from "./routes/reportingRoutes.js";

// ============================================================
// 5. Application Configuration
// ============================================================

// Load environment variables from the .env file.
dotenv.config();

// Create the Express application.
const app = express();

// Define the server port using the environment configuration.
const PORT = process.env.PORT || 5000;

// Initialise the person repository for authentication.
const personRepository = new PersonRepository(db);

// Initialise the SQLite database and its required tables.
initialiseDatabase();

// ============================================================
// 6. Global Middleware
// ============================================================

// Apply HTTP security headers to protect the application.
app.use(helmet());

// Allow requests from the configured frontend origin.
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173"
    })
);

// Parse incoming JSON request bodies.
app.use(express.json());

// Limit login attempts to reduce brute-force attacks.
app.use("/api/auth/login", loginLimiter);

// ============================================================
// 7. Health Check Endpoint
// ============================================================

// Provides a simple endpoint to verify server availability.
app.get("/api/health", (req, res) => {
    res.status(200).json({
        application: "Asterion Nexus",
        status: "success",
        message: "Backend is running"
    });
});

// ============================================================
// 8. Authentication and Project Routes
// ============================================================

// User authentication and authenticated user information.
app.use("/api/auth", authRoutes(personRepository));

// Project retrieval and authorised project access.
app.use("/api/projects", projectRoutes);

// ============================================================
// 9. Business Component Routes
// ============================================================

// Knowledge Management:
// Resource retrieval, document revisions, review and publication.
app.use("/api/projects", knowledgeRoutes);

// Project Collaboration:
// Project decisions, approval and decision history.
app.use("/api", collaborationRoutes);

// Specialist Allocation:
// Eligibility, reservations, client acceptance and confirmation.
app.use("/api", specialistRoutes);

// Field Inspection:
// Inspection records, revisions, signatures and offline synchronisation.
app.use("/api", inspectionRoutes);

// Management Reporting:
// Report generation and authorised metric retrieval.
app.use("/api", reportingRoutes);

// ============================================================
// 10. Error Handling
// ============================================================

// Return a 404 response for unrecognised endpoints.
app.use((req, res) => {
    res.status(404).json({
        error: "Endpoint not found"
    });
});

// Process application errors through centralised middleware.
app.use(errorHandler);

// ============================================================
// 11. Server Initialisation
// ============================================================

// Start the Express server and listen for incoming requests.
app.listen(PORT, () => {
    console.log(`Asterion Nexus API running on port ${PORT}`);
});
