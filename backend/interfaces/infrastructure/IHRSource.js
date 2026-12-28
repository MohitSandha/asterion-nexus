
import InterfaceContract from "../common/InterfaceContract.js";

class IHRSource extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "getEmploymentStatus"
    ]);

    constructor() {
        super(IHRSource, new.target);
    }

    /**
     * @returns {Promise<Object|null>}
     */
    async getEmploymentStatus(personId) {

        InterfaceContract.notImplemented(
            "IHRSource",
            "getEmploymentStatus"
        );
    }
}

export default IHRSource;
