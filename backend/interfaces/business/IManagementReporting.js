
import InterfaceContract from "../common/InterfaceContract.js";

class IManagementReporting extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "generateReport",
        "getAuthorisedMetrics"
    ]);

    constructor() {
        super(IManagementReporting, new.target);
    }

    /**
     * @param {{start: string, end: string}} period
     * @param {Object} context
     * @returns {Promise<string>} Report UUID
     */
    async generateReport(period, context) {

        InterfaceContract.notImplemented(
            "IManagementReporting",
            "generateReport"
        );
    }

    /**
     * @returns {Promise<Array>}
     */
    async getAuthorisedMetrics(reportId, context) {

        InterfaceContract.notImplemented(
            "IManagementReporting",
            "getAuthorisedMetrics"
        );
    }
}

export default IManagementReporting;
