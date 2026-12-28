
import { randomUUID } from "node:crypto";

import {
    InterfaceContract,
    ISpecialistAllocation,
    IReservationRepository
} from "../interfaces/index.js";

// Simulated repository for demonstration only.

class MockReservationRepository
    extends IReservationRepository {

    tryConfirm(reservationId, expectedRevision) {

        console.log(
            "Mock repository received confirmation request"
        );

        return expectedRevision === 1;
    }
}

// Simulated business component.

class DemoSpecialistAllocation
    extends ISpecialistAllocation {

    #repository;

    constructor(repository) {

        super();

        InterfaceContract.assertImplementation(
            repository,
            IReservationRepository
        );

        this.#repository = repository;
    }

    async checkEligibility(
        specialistId,
        startTime,
        endTime,
        context
    ) {

        // Simulated result, not actual eligibility checking.
        return true;
    }

    async confirmReservation(reservationId, context) {

        return this.#repository.tryConfirm(
            reservationId,
            context.data.expectedRevision
        );
    }
}

const repository = new MockReservationRepository();

const component = new DemoSpecialistAllocation(
    repository
);

console.log(
    "Repository contract satisfied:",
    InterfaceContract.assertImplementation(
        repository,
        IReservationRepository
    )
);

console.log(
    "Component contract satisfied:",
    InterfaceContract.assertImplementation(
        component,
        ISpecialistAllocation
    )
);

const result = await component.confirmReservation(
    randomUUID(),
    {
        actorId: randomUUID(),
        data: {
            expectedRevision: 1
        }
    }
);

console.log("Reservation confirmed:", result);

// Demonstrate rejection of an incomplete component.

try {

    const invalidRepository = {};

    new DemoSpecialistAllocation(
        invalidRepository
    );

} catch (error) {

    console.log(
        "Invalid dependency rejected:",
        error.code
    );
}

// Demonstrate abstract interface protection.

try {

    new ISpecialistAllocation();

} catch (error) {

    console.log(
        "Direct interface instantiation rejected:",
        error.code
    );
}
