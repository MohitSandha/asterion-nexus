
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    InterfaceContract,
    IKnowledgeManagement,
    IProjectCollaboration,
    ISpecialistAllocation,
    IFieldInspection,
    IAccessGovernance,
    IManagementReporting,
    IHRSource,
    IProjectSource,
    IClientAuthoritySource,
    IReservationRepository,
    IAuditTrail
} from "../interfaces/index.js";

const contracts = [
    IKnowledgeManagement,
    IProjectCollaboration,
    ISpecialistAllocation,
    IFieldInspection,
    IAccessGovernance,
    IManagementReporting,
    IHRSource,
    IProjectSource,
    IClientAuthoritySource,
    IReservationRepository,
    IAuditTrail
];

// Four tests for each interface.

for (const contract of contracts) {

    test(`${contract.name}: prevents direct instantiation`, () => {

        assert.throws(() => {
            new contract();
        }, {
            code: "ABSTRACT_INTERFACE"
        });
    });

    test(`${contract.name}: rejects missing methods`, () => {

        assert.throws(() => {

            InterfaceContract.assertImplementation(
                {},
                contract
            );

        }, {
            code: "INTERFACE_CONTRACT_VIOLATION"
        });
    });

    test(`${contract.name}: rejects inherited placeholders`, () => {

        class IncompleteComponent extends contract {}

        const instance = new IncompleteComponent();

        assert.throws(() => {

            InterfaceContract.assertImplementation(
                instance,
                contract
            );

        }, {
            code: "INTERFACE_CONTRACT_VIOLATION"
        });
    });

    test(`${contract.name}: accepts complete implementation`, () => {

        const implementation = {};

        for (const method of contract.requiredMethods) {
            implementation[method] = () => true;
        }

        assert.equal(

            InterfaceContract.assertImplementation(
                implementation,
                contract
            ),

            true
        );
    });
}

// Additional contract validation tests.

test("Reject null component instance", () => {

    assert.throws(() => {

        InterfaceContract.assertImplementation(
            null,
            IAuditTrail
        );

    }, {
        code: "INVALID_COMPONENT"
    });
});

test("Reject invalid interface contract", () => {

    assert.throws(() => {

        InterfaceContract.assertImplementation(
            {},
            {}
        );

    }, {
        code: "INVALID_INTERFACE"
    });
});

test("Reject non-function interface implementation", () => {

    const component = {
        recordAction: "not a function"
    };

    assert.throws(() => {

        InterfaceContract.assertImplementation(
            component,
            IAuditTrail
        );

    }, {
        code: "INTERFACE_CONTRACT_VIOLATION"
    });
});

test("Reject partially implemented business component", () => {

    const component = {
        checkEligibility: async () => true
    };

    assert.throws(() => {

        InterfaceContract.assertImplementation(
            component,
            ISpecialistAllocation
        );

    }, {
        code: "INTERFACE_CONTRACT_VIOLATION"
    });
});

test("Accept explicitly overridden interface methods", () => {

    class ValidAuditTrail extends IAuditTrail {

        recordAction(action) {
            return "test-audit-id";
        }
    }

    const instance = new ValidAuditTrail();

    assert.equal(

        InterfaceContract.assertImplementation(
            instance,
            IAuditTrail
        ),

        true
    );
});

test("Reject invocation of synchronous placeholder", () => {

    class IncompleteRepository
        extends IReservationRepository {}

    const repository = new IncompleteRepository();

    assert.throws(() => {

        repository.tryConfirm("reservation-id", 1);

    }, {
        code: "METHOD_NOT_IMPLEMENTED"
    });
});

test("Reject invocation of asynchronous placeholder", async () => {

    class IncompleteComponent
        extends IKnowledgeManagement {}

    const component = new IncompleteComponent();

    await assert.rejects(

        component.publishVersion("version-id", {}),

        {
            code: "METHOD_NOT_IMPLEMENTED"
        }
    );
});
