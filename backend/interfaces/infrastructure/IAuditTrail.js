
import InterfaceContract from "../common/InterfaceContract.js";

class IAuditTrail extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "recordAction"
    ]);

    constructor() {
        super(IAuditTrail, new.target);
    }

    /**
     * @param {Object} action
     * @returns {string} Audit UUID
     */
    recordAction(action) {

        InterfaceContract.notImplemented(
            "IAuditTrail",
            "recordAction"
        );
    }
}

export default IAuditTrail;
