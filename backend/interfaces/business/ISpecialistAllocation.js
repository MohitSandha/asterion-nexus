
import InterfaceContract from "../common/InterfaceContract.js";

class ISpecialistAllocation extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "checkEligibility",
        "confirmReservation"
    ]);

    constructor() {
        super(ISpecialistAllocation, new.target);
    }

    /**
     * @returns {Promise<boolean>}
     */
    async checkEligibility(
        specialistId,
        startTime,
        endTime,
        context
    ) {

        InterfaceContract.notImplemented(
            "ISpecialistAllocation",
            "checkEligibility"
        );
    }

    /**
     * @returns {Promise<boolean>}
     */
    async confirmReservation(
        reservationId,
        context
    ) {

        InterfaceContract.notImplemented(
            "ISpecialistAllocation",
            "confirmReservation"
        );
    }
}

export default ISpecialistAllocation;
