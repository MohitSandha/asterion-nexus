import { Router } from "express";

import {
    personRepository,
    projectRepository,
    governance
} from "../config/components.js";

import { authenticate } from "./authRoutes.js";

import {
    Permission,
    AccessDecision
} from "../models/common/Enums.js";

const router = Router();

router.use(authenticate(personRepository));


// Retrieve authorised projects
router.get("/", (req, res, next) => {

    try {

        const projects = projectRepository.findByPerson(
            req.user.personId
        );

        const authorised = projects.filter(project =>

            governance.evaluateAccess(
                req.user,
                project.project_id,
                Permission.VIEW_PROJECT
            ) === AccessDecision.GRANTED

        );

        res.json(authorised);

    } catch (error) {
        next(error);
    }
});


// Retrieve individual project
router.get("/:projectId", (req, res, next) => {

    try {

        const { projectId } = req.params;

        const decision = governance.evaluateAccess(
            req.user,
            projectId,
            Permission.VIEW_PROJECT
        );

        if (decision !== AccessDecision.GRANTED) {

            return res.status(403).json({
                error: "Access denied"
            });
        }

        const project = projectRepository.findById(
            projectId
        );

        if (!project) {

            return res.status(404).json({
                error: "Project not found"
            });
        }

        res.json(project);

    } catch (error) {
        next(error);
    }
});

export default router;