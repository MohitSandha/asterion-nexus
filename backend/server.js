import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { initialiseDatabase } from "./database/initialise.js";
import db from "./database/connection.js";
import helmet from 'helmet';
import { loginLimiter } from './config/security.js';
import authRoutes from "./routes/authRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import PersonRepository from "./repositories/PersonRepository.js";
import collaborationRoutes from "./routes/collaborationRoutes.js";
import specialistRoutes from "./routes/specialistRoutes.js";
import inspectionRoutes from "./routes/inspectionRoutes.js";
import reportingRoutes from "./routes/reportingRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import knowledgeRoutes from "./routes/knowledgeRoutes.js";

const personRepository = new PersonRepository(db);
dotenv.config();

const app = express();
// HTTP security headers
app.use(helmet());
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));
app.use(express.json());
// Limit login requests
app.use('/api/auth/login', loginLimiter);
app.use("/api/auth", authRoutes(personRepository));


initialiseDatabase();
// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        application: "Asterion Nexus",
        status: "success",
        message: "Backend is running"
    });
});


app.use("/api/projects", projectRoutes);
app.use("/api/projects", knowledgeRoutes);
app.use("/api", collaborationRoutes);
app.use("/api", specialistRoutes);
app.use("/api", inspectionRoutes);
app.use("/api", reportingRoutes);

// Limit login requests
app.use('/api/auth/login', loginLimiter);
// Handle unknown endpoints
app.use((req, res) => {

    res.status(404).json({
        error: "Endpoint not found"
    });

});

// Centralised error handling
app.use(errorHandler);
// Start server
app.listen(PORT, () => {
    console.log(`Asterion Nexus API running on port ${PORT}`);
});
