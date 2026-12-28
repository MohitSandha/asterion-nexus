
import InterfaceContract from "../common/InterfaceContract.js";

class IProjectCollaboration extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "recordDecision",
        "getDecisionHistory"
    ]);

    constructor() {
        super(IProjectCollaboration, new.target);
    }

    /**
     * @returns {Promise<string>} Decision UUID
     */
    async recordDecision(
        projectId,
        description,
        context
    ) {

        InterfaceContract.notImplemented(
            "IProjectCollaboration",
            "recordDecision"
        );
    }

    /**
     * @returns {Promise<Array>}
     */
    async getDecisionHistory(projectId, context) {

        InterfaceContract.notImplemented(
            "IProjectCollaboration",
            "getDecisionHistory"
        );
    }
}

export default IProjectCollaboration;
