
import InterfaceContract from "../common/InterfaceContract.js";

class IReservationRepository extends InterfaceContract {

    static requiredMethods = Object.freeze([
        "tryConfirm"
    ]);

    constructor() {
        super(IReservationRepository, new.target);
    }

    /**
     * Atomically attempts reservation confirmation.
     *
     * @param {string} reservationId
     * @param {number} expectedRevision
     * @returns {boolean}
     */
    tryConfirm(reservationId, expectedRevision) {

        InterfaceContract.notImplemented(
            "IReservationRepository",
            "tryConfirm"
        );
    }
}

export default IReservationRepository;
