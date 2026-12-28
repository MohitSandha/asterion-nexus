
import BaseEntity from "../common/BaseEntity.js";
import Validator from "../common/Validator.js";
import DomainError from "../common/DomainError.js";

import {
    DisclosureStatus
} from "../common/Enums.js";

class ReportMetric extends BaseEntity {

    #reportId;
    #metricName;
    #metricValue;
    #disclosureStatus;

    constructor({
        metricId,
        reportId,
        metricName,
        metricValue,
        disclosureStatus = DisclosureStatus.RESTRICTED
    }) {
        super(metricId);

        this.#reportId = Validator.uuid(
            reportId, "Report ID"
        );

        this.#metricName = Validator.string(
            metricName, "Metric name"
        );

        this.#metricValue = Validator.number(
            metricValue, "Metric value"
        );

        this.#disclosureStatus = Validator.enum(
            disclosureStatus,
            DisclosureStatus,
            "Disclosure status"
        );
    }

    get metricId() {
        return this.id;
    }

    get reportId() {
        return this.#reportId;
    }

    get metricName() {
        return this.#metricName;
    }

    get metricValue() {
        return this.#metricValue;
    }

    get disclosureStatus() {
        return this.#disclosureStatus;
    }

    isAuthorised() {
        return this.#disclosureStatus ===
            DisclosureStatus.AUTHORISED;
    }

    isRestricted() {
        return this.#disclosureStatus ===
            DisclosureStatus.RESTRICTED;
    }

    authorise() {
        this.#disclosureStatus =
            DisclosureStatus.AUTHORISED;
    }

    restrict() {
        this.#disclosureStatus =
            DisclosureStatus.RESTRICTED;
    }

    toPublicJSON() {

        if (!this.isAuthorised()) {
            throw new DomainError(
                "Metric is restricted from disclosure",
                "METRIC_DISCLOSURE_DENIED"
            );
        }

        return {
            metricName: this.#metricName,
            metricValue: this.#metricValue
        };
    }

    toJSON() {
        return {
            metricId: this.metricId,
            reportId: this.#reportId,
            metricName: this.#metricName,
            metricValue: this.#metricValue,
            disclosureStatus: this.#disclosureStatus
        };
    }
}

export default ReportMetric;
