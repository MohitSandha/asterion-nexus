
import InterfaceContract from "../common/InterfaceContract.js";

class IClientAuthoritySource extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "getAuthorisations"
    ]);

    constructor() {
        super(IClientAuthoritySource, new.target);
    }

    /**
     * @returns {Promise<Array>}
     */
    async getAuthorisations(personId) {

        InterfaceContract.notImplemented(
            "IClientAuthoritySource",
            "getAuthorisations"
        );
    }
}

export default IClientAuthoritySource;
