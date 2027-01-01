import { Router } from "express";

import {
    personRepository,
    specialistAllocation
} from "../config/components.js";

import { authenticate } from "./authRoutes.js";

import requestContext
    from "../middleware/requestContext.js";


const router = Router();

router.use(authenticate(personRepository));


// Retrieve available specialist profiles
router.get(
    "/projects/:projectId/specialists",
    async (req, res, next) => {

        try {

            const specialists =
                await specialistAllocation.findSpecialists(
                    requestContext(req)
                );

            res.json(specialists);

        } catch (error) {
            next(error);
        }
    }
);


// Check specialist eligibility
router.post(
    "/projects/:projectId/specialists/:specialistId/eligibility",
    async (req, res, next) => {

        try {

            const { startTime, endTime } = req.body ?? {};

            if (!startTime || !endTime) {

                return res.status(400).json({
                    error: "Start time and end time are required"
                });
            }

            const eligible =
                await specialistAllocation.checkEligibility(
                    req.params.specialistId,
                    startTime,
                    endTime,
                    requestContext(req)
                );

            res.json({ eligible });

        } catch (error) {
            next(error);
        }
    }
);
// Retrieve project reservations
router.get(
    "/projects/:projectId/reservations",
    async (req, res, next) => {

        try {

            const reservations =
                await specialistAllocation.getReservations(
                    requestContext(req)
                );

            res.json(reservations);

        } catch (error) {
            next(error);
        }
    }
);

// Create specialist reservation
router.post(
    "/projects/:projectId/reservations",
    async (req, res, next) => {

        try {

            const reservation =
                await specialistAllocation.createReservation(
                    req.body ?? {},
                    requestContext(req)
                );

            res.status(201).json(reservation);

        } catch (error) {
            next(error);
        }
    }
);


// Record client acceptance
router.post(
    "/reservations/:reservationId/acceptance",
    async (req, res, next) => {

        try {

            const acceptance =
                await specialistAllocation.recordAcceptance(
                    req.params.reservationId,
                    req.body ?? {},
                    requestContext(req)
                );

            res.status(201).json(acceptance);

        } catch (error) {
            next(error);
        }
    }
);


// Confirm specialist reservation
router.patch(
    "/reservations/:reservationId/confirm",
    async (req, res, next) => {

        try {

            const confirmed =
                await specialistAllocation.confirmReservation(
                    req.params.reservationId,
                    requestContext(req)
                );

            if (!confirmed) {

                return res.status(409).json({
                    error: "Reservation could not be confirmed"
                });
            }

            res.json({
                message: "Reservation confirmed successfully",
                confirmed: true
            });

        } catch (error) {
            next(error);
        }
    }
);


// Cancel specialist reservation
router.patch(
    "/reservations/:reservationId/cancel",
    async (req, res, next) => {

        try {

            const reservation =
                await specialistAllocation.cancelReservation(
                    req.params.reservationId,
                    requestContext(req)
                );

            res.json(reservation);

        } catch (error) {
            next(error);
        }
    }
);


export default router;