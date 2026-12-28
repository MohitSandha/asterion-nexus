
import InterfaceContract from "../common/InterfaceContract.js";

class IAccessGovernance extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "evaluateAccess",
        "reconcileAuthority"
    ]);

    constructor() {
        super(IAccessGovernance, new.target);
    }

    /**
     * @returns {Promise<string>} AccessDecision
     */
    async evaluateAccess(
        personId,
        resourceId,
        context
    ) {

        InterfaceContract.notImplemented(
            "IAccessGovernance",
            "evaluateAccess"
        );
    }

    /**
     * @returns {Promise<string>} AuthorityStatus
     */
    async reconcileAuthority(personId, context) {

        InterfaceContract.notImplemented(
            "IAccessGovernance",
            "reconcileAuthority"
        );
    }
}

export default IAccessGovernance;
