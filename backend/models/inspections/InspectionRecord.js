
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import InspectionRevision from "./InspectionRevision.js";

import {
    InspectionStatus
} from "../common/Enums.js";

class InspectionRecord extends BaseEntity {

    #projectId;
    #inspectorId;
    #title;
    #status;
    #createdAt;

    constructor({
        inspectionId,
        projectId,
        inspectorId,
        title,
        status = InspectionStatus.DRAFT,
        createdAt = new Date().toISOString()
    }) {
        super(inspectionId);

        this.#projectId = Validator.uuid(
            projectId, "Project ID"
        );

        this.#inspectorId = Validator.uuid(
            inspectorId, "Inspector ID"
        );

        this.#title = Validator.string(
            title, "Inspection title"
        );

        this.#status = Validator.enum(
            status,
            InspectionStatus,
            "Inspection status"
        );

        this.#createdAt = Validator.date(
            createdAt, "Creation date"
        );
    }

    get inspectionId() {
        return this.id;
    }

    get projectId() {
        return this.#projectId;
    }

    get inspectorId() {
        return this.#inspectorId;
    }

    get title() {
        return this.#title;
    }

    get status() {
        return this.#status;
    }

    get createdAt() {
        return this.#createdAt;
    }

    isDraft() {
        return this.#status === InspectionStatus.DRAFT;
    }

    isSubmitted() {
        return this.#status === InspectionStatus.SUBMITTED;
    }

    isSigned() {
        return this.#status === InspectionStatus.SIGNED;
    }

    #validateRevision(revision) {

        if (
            !(revision instanceof InspectionRevision) ||
            revision.inspectionId !== this.inspectionId
        ) {
            throw new DomainError(
                "Revision does not belong to this inspection",
                "INVALID_INSPECTION_REVISION"
            );
        }
    }

    rename(title) {

        if (!this.isDraft()) {
            throw new DomainError(
                "Only draft inspections can be renamed",
                "INVALID_INSPECTION_TRANSITION"
            );
        }

        this.#title = Validator.string(
            title, "Inspection title"
        );
    }

    submit() {

        if (!this.isDraft()) {
            throw new DomainError(
                "Only draft inspections can be submitted",
                "INVALID_INSPECTION_TRANSITION"
            );
        }

        this.#status = InspectionStatus.SUBMITTED;
    }

    markSigned(revision) {

        if (!this.isSubmitted()) {
            throw new DomainError(
                "Only submitted inspections can be signed",
                "INVALID_INSPECTION_TRANSITION"
            );
        }

        this.#validateRevision(revision);

        if (!revision.isSigned) {
            throw new DomainError(
                "Inspection revision must be signed",
                "SIGNATURE_REQUIRED"
            );
        }

        this.#status = InspectionStatus.SIGNED;
    }

    reopenForRevision(revision) {

        if (!this.isSigned()) {
            throw new DomainError(
                "Only signed inspections can be reopened",
                "INVALID_INSPECTION_TRANSITION"
            );
        }

        this.#validateRevision(revision);

        if (
            revision.isSigned ||
            revision.revisionNumber < 2 ||
            revision.parentRevisionId === null
        ) {
            throw new DomainError(
                "A new unsigned revision is required",
                "INVALID_INSPECTION_REVISION"
            );
        }

        this.#status = InspectionStatus.DRAFT;
    }

    toJSON() {
        return {
            inspectionId: this.inspectionId,
            projectId: this.#projectId,
            inspectorId: this.#inspectorId,
            title: this.#title,
            status: this.#status,
            createdAt: this.#createdAt
        };
    }
}

export default InspectionRecord;
