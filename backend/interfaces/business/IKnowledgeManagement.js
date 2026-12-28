
import InterfaceContract from "../common/InterfaceContract.js";

class IKnowledgeManagement extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "submitRevision",
        "publishVersion"
    ]);

    constructor() {
        super(IKnowledgeManagement, new.target);
    }

    /**
     * @param {string} resourceId
     * @param {Object} context
     * @returns {Promise<string>} Version UUID
     */
    async submitRevision(resourceId, context) {

        InterfaceContract.notImplemented(
            "IKnowledgeManagement",
            "submitRevision"
        );
    }

    /**
     * @param {string} versionId
     * @param {Object} context
     * @returns {Promise<boolean>}
     */
    async publishVersion(versionId, context) {

        InterfaceContract.notImplemented(
            "IKnowledgeManagement",
            "publishVersion"
        );
    }
}

export default IKnowledgeManagement;
