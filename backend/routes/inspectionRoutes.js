import { Router } from "express";
import { randomUUID } from "node:crypto";

import {
    personRepository,
    fieldInspection
} from "../config/components.js";

import { authenticate } from "./authRoutes.js";

import requestContext
    from "../middleware/requestContext.js";


const router = Router();

router.use(authenticate(personRepository));


// Retrieve project inspections
router.get(
    "/projects/:projectId/inspections",
    async (req, res, next) => {

        try {

            const inspections =
                await fieldInspection.getInspections(
                    req.params.projectId,
                    requestContext(req)
                );

            res.json(inspections);

        } catch (error) {
            next(error);
        }
    }
);


// Create inspection
router.post(
    "/projects/:projectId/inspections",
    async (req, res, next) => {

        try {

            const inspection =
                await fieldInspection.createInspection(
                    req.body ?? {},
                    requestContext(req)
                );

            res.status(201).json(inspection);

        } catch (error) {
            next(error);
        }
    }
);


// Retrieve inspection revisions
router.get(
    "/inspections/:inspectionId/revisions",
    async (req, res, next) => {

        try {

            const revisions =
                await fieldInspection.getRevisions(
                    req.params.inspectionId,
                    requestContext(req)
                );

            res.json(revisions);

        } catch (error) {
            next(error);
        }
    }
);


// Create inspection revision
router.post(
    "/inspections/:inspectionId/revisions",
    async (req, res, next) => {

        try {

            const revisionId =
                await fieldInspection.saveRevision(
                    req.params.inspectionId,
                    requestContext(req)
                );

            res.status(201).json({
                message: "Inspection revision saved",
                revisionId
            });

        } catch (error) {
            next(error);
        }
    }
);


// Submit inspection
router.patch(
    "/inspections/:inspectionId/submit",
    async (req, res, next) => {

        try {

            const inspection =
                await fieldInspection.submitInspection(
                    req.params.inspectionId,
                    requestContext(req)
                );

            res.json(inspection);

        } catch (error) {
            next(error);
        }
    }
);


// Record client signature
router.post(
    "/inspections/:inspectionId/sign",
    async (req, res, next) => {

        try {

            const signature =
                await fieldInspection.signInspection(
                    req.params.inspectionId,
                    req.body ?? {},
                    requestContext(req)
                );

            res.status(201).json(signature);

        } catch (error) {
            next(error);
        }
    }
);


// Synchronise offline inspection data
router.post(
    "/inspections/:inspectionId/sync",
    async (req, res, next) => {

        try {

            const context = requestContext(req);

            context.data = {
                ...context.data,
                inspectionId: req.params.inspectionId
            };

            const result =
                await fieldInspection.syncSubmission(
                    randomUUID(),
                    context
                );

            const statusCode =
                result.status === "conflict" ? 409 :
                result.status === "failed" ? 422 : 200;

            res.status(statusCode).json(result);

        } catch (error) {
            next(error);
        }
    }
);


export default router;