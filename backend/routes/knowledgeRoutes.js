import { Router } from "express";

import {
    personRepository,
    knowledgeManagement
} from "../config/components.js";

import { authenticate } from "./authRoutes.js";

import requestContext
    from "../middleware/requestContext.js";


const router = Router();

router.use(authenticate(personRepository));


// Search authorised knowledge resources
router.get(
    "/:projectId/resources",
    async (req, res, next) => {

        try {

            const keyword = req.query.search ?? "";

            if (typeof keyword !== "string") {
                return res.status(400).json({
                    error: "Invalid search keyword"
                });
            }

            const resources =
                await knowledgeManagement.searchResources(
                    keyword,
                    requestContext(req)
                );

            res.json(resources);

        } catch (error) {
            next(error);
        }
    }
);


// Retrieve document version history
router.get(
    "/:projectId/resources/:resourceId/versions",
    async (req, res, next) => {

        try {

            const versions =
                await knowledgeManagement.getVersions(
                    req.params.resourceId,
                    requestContext(req)
                );

            res.json(versions);

        } catch (error) {
            next(error);
        }
    }
);


// Create a new document revision
router.post(
    "/:projectId/resources/:resourceId/versions",
    async (req, res, next) => {

        try {

            const content = req.body?.content;

            if (
                typeof content !== "string" ||
                !content.trim()
            ) {
                return res.status(400).json({
                    error: "Document content is required"
                });
            }

            const versionId =
                await knowledgeManagement.submitRevision(
                    req.params.resourceId,
                    requestContext(req)
                );

            res.status(201).json({
                message: "Document revision created",
                versionId
            });

        } catch (error) {
            next(error);
        }
    }
);


// Submit document for review
router.patch(
    "/:projectId/versions/:versionId/submit",
    async (req, res, next) => {

        try {

            const version =
                await knowledgeManagement.submitForReview(
                    req.params.versionId,
                    requestContext(req)
                );

            res.json(version);

        } catch (error) {
            next(error);
        }
    }
);


// Approve or reject document
router.post(
    "/:projectId/versions/:versionId/review",
    async (req, res, next) => {

        try {

            const { decision } = req.body ?? {};

            if (!["approved", "rejected"].includes(decision)) {
                return res.status(400).json({
                    error: "Invalid review decision"
                });
            }

            const version =
                await knowledgeManagement.reviewVersion(
                    req.params.versionId,
                    req.body,
                    requestContext(req)
                );

            res.json(version);

        } catch (error) {
            next(error);
        }
    }
);


// Publish approved document
router.patch(
    "/:projectId/versions/:versionId/publish",
    async (req, res, next) => {

        try {

            const published =
                await knowledgeManagement.publishVersion(
                    req.params.versionId,
                    requestContext(req)
                );

            if (!published) {
                return res.status(409).json({
                    error: "Publication failed"
                });
            }

            res.json({
                message: "Document published successfully",
                published: true
            });

        } catch (error) {
            next(error);
        }
    }
);


export default router;