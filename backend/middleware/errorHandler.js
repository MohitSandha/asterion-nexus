import DomainError from "../models/common/DomainError.js";

export default function errorHandler(err, req, res, next) {

    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof DomainError) {

        const statusCodes = {
            ACCESS_DENIED: 403,
            SELF_REVIEW_DENIED: 403,
            NOT_FOUND: 404,
            INVALID_STATUS: 409,
            SPECIALIST_UNAVAILABLE: 409,
            REVISION_CONFLICT: 409,
            SUBMISSION_CONFLICT: 409,
            SIGNATURE_FAILED: 409
        };

        return res.status(
            statusCodes[err.code] ?? 400
        ).json({
            error: err.message,
            code: err.code
        });
    }

    if (err.type === "entity.parse.failed") {

        return res.status(400).json({
            error: "Invalid JSON request"
        });
    }

    console.error(err);

    return res.status(500).json({
        error: "Internal server error"
    });
}