import { Router } from "express";

import {
    personRepository,
    projectCollaboration
} from "../config/components.js";

import { authenticate } from "./authRoutes.js";

import requestContext
    from "../middleware/requestContext.js";


const router = Router();

router.use(authenticate(personRepository));


// Retrieve project decision history
router.get(
    "/projects/:projectId/decisions",
    async (req, res, next) => {

        try {

            const decisions =
                await projectCollaboration.getDecisionHistory(
                    req.params.projectId,
                    requestContext(req)
                );

            res.json(decisions);

        } catch (error) {
            next(error);
        }
    }
);


// Record a new project decision
router.post(
    "/projects/:projectId/decisions",
    async (req, res, next) => {

        try {

            const description = req.body?.description;

            if (
                typeof description !== "string" ||
                !description.trim()
            ) {

                return res.status(400).json({
                    error: "Decision description is required"
                });
            }

            const decisionId =
                await projectCollaboration.recordDecision(
                    req.params.projectId,
                    description,
                    requestContext(req)
                );

            res.status(201).json({
                message: "Decision recorded successfully",
                decisionId
            });

        } catch (error) {
            next(error);
        }
    }
);


// Approve a project decision
router.patch(
    "/decisions/:decisionId/approve",
    async (req, res, next) => {

        try {

            const decision =
                await projectCollaboration.approveDecision(
                    req.params.decisionId,
                    requestContext(req)
                );

            res.json(decision);

        } catch (error) {
            next(error);
        }
    }
);


// Reject a project decision
router.patch(
    "/decisions/:decisionId/reject",
    async (req, res, next) => {

        try {

            const decision =
                await projectCollaboration.rejectDecision(
                    req.params.decisionId,
                    requestContext(req)
                );

            res.json(decision);

        } catch (error) {
            next(error);
        }
    }
);


export default router;