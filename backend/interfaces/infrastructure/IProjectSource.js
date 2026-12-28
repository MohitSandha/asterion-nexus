
import InterfaceContract from "../common/InterfaceContract.js";

class IProjectSource extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "getMemberships"
    ]);

    constructor() {
        super(IProjectSource, new.target);
    }

    /**
     * @returns {Promise<Array>}
     */
    async getMemberships(personId) {

        InterfaceContract.notImplemented(
            "IProjectSource",
            "getMemberships"
        );
    }
}

export default IProjectSource;
