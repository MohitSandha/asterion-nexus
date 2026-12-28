import { Router } from "express";
import jwt from "jsonwebtoken";

import {
    jwtSecret,
    jwtOptions
} from "../config/security.js";

import AuthenticationService
    from "../services/AuthenticationService.js";


// Authentication middleware
export function authenticate(people) {

    return (req, res, next) => {

        const deny = () => {
            return res.status(401).json({
                error: "Login required"
            });
        };

        // Extract Bearer token
        const match = req.get("Authorization")
            ?.match(/^Bearer (\S+)$/i);

        if (!match) {
            return deny();
        }

        let claims;

        // Verify JWT signature and expiry
        try {

            claims = jwt.verify(
                match[1],
                jwtSecret,
                {
                    algorithms: [jwtOptions.algorithm]
                }
            );

        } catch {
            return deny();
        }

        // Validate token contents
        if (
            typeof claims.sub !== "string" ||
            typeof claims.accountId !== "string" ||
            !Number.isInteger(claims.exp)
        ) {
            return deny();
        }

        // Check current account status
        const user = people.findActiveUser(
            claims.sub,
            claims.accountId
        );

        if (!user) {
            return deny();
        }

        // Attach authenticated user to request
        req.user = user;

        next();
    };
}


// Authentication API routes
export default function authRoutes(people) {

    const router = Router();

    const service = new AuthenticationService(
        people
    );


    // POST /api/auth/login
    router.post("/login", async (req, res, next) => {

        try {

            const { email, password } = req.body ?? {};

            const result = await service.login(
                email,
                password
            );

            if (!result) {

                return res.status(401).json({
                    error: "Invalid email or password"
                });

            }

            res.set("Cache-Control", "no-store")
                .json(result);

        } catch (error) {
            next(error);
        }

    });


    // GET /api/auth/me
    router.get(
        "/me",
        authenticate(people),
        (req, res) => {

            res.set("Cache-Control", "no-store")
                .json(req.user);

        }
    );

    return router;
}