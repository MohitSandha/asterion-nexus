import { Router } from "express";

import {
    personRepository,
    managementReporting
} from "../config/components.js";

import { authenticate } from "./authRoutes.js";

import requestContext
    from "../middleware/requestContext.js";


const router = Router();

router.use(authenticate(personRepository));


// Generate a project management report
router.post(
    "/projects/:projectId/reports",
    async (req, res, next) => {

        try {

            const {
                periodStart,
                periodEnd
            } = req.body ?? {};

            if (
                typeof periodStart !== "string" ||
                typeof periodEnd !== "string" ||
                !periodStart ||
                !periodEnd
            ) {

                return res.status(400).json({
                    error: "Report start and end dates are required"
                });
            }

            const reportId =
                await managementReporting.generateReport(
                    {
                        periodStart,
                        periodEnd
                    },
                    requestContext(req)
                );

            res.status(201).json({
                message: "Report generated successfully",
                reportId
            });

        } catch (error) {
            next(error);
        }
    }
);


// Retrieve authorised report metrics
router.get(
    "/reports/:reportId/metrics",
    async (req, res, next) => {

        try {

            const metrics =
                await managementReporting.getAuthorisedMetrics(
                    req.params.reportId,
                    requestContext(req)
                );

            res.json(metrics);

        } catch (error) {
            next(error);
        }
    }
);


export default router;