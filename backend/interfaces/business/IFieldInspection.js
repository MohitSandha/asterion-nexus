
import InterfaceContract from "../common/InterfaceContract.js";

class IFieldInspection extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "saveRevision",
        "syncSubmission"
    ]);

    constructor() {
        super(IFieldInspection, new.target);
    }

    /**
     * @returns {Promise<string>} Revision UUID
     */
    async saveRevision(inspectionId, context) {

        InterfaceContract.notImplemented(
            "IFieldInspection",
            "saveRevision"
        );
    }

    /**
     * @returns {Promise<string>} SyncStatus
     */
    async syncSubmission(submissionId, context) {

        InterfaceContract.notImplemented(
            "IFieldInspection",
            "syncSubmission"
        );
    }
}

export default IFieldInspection;
