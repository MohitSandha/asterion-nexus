
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { initialiseDatabase } from "./database/initialise.js";
import db from "./database/connection.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));
app.use(express.json());
initialiseDatabase();
// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        application: "Asterion Nexus",
        status: "success",
        message: "Backend is running"
    });
});


// Start server
app.listen(PORT, () => {
    console.log(`Asterion Nexus API running on port ${PORT}`);
});
