
import DomainError from "../../models/common/DomainError.js";

class InterfaceContract {

    constructor(interfaceType, instanceType) {

        if (interfaceType === instanceType) {
            throw new DomainError(
                `${interfaceType.name} cannot be instantiated directly`,
                "ABSTRACT_INTERFACE"
            );
        }
    }

    static notImplemented(interfaceName, methodName) {

        throw new DomainError(
            `${interfaceName}.${methodName}() must be implemented`,
            "METHOD_NOT_IMPLEMENTED"
        );
    }

    static assertImplementation(instance, contract) {

        if (
            typeof contract !== "function" ||
            !Array.isArray(contract.requiredMethods)
        ) {
            throw new DomainError(
                "Invalid interface contract",
                "INVALID_INTERFACE"
            );
        }

        if (
            instance === null ||
            instance === undefined ||
            typeof instance !== "object"
        ) {
            throw new DomainError(
                "Component instance is required",
                "INVALID_COMPONENT"
            );
        }

        const missingMethods = [];

        for (const method of contract.requiredMethods) {

            const implementation = instance[method];

            if (
                typeof implementation !== "function" ||
                implementation === contract.prototype[method]
            ) {
                missingMethods.push(method);
            }
        }

        if (missingMethods.length > 0) {

            throw new DomainError(
                `${contract.name} requires: ${missingMethods.join(", ")}`,
                "INTERFACE_CONTRACT_VIOLATION"
            );
        }

        return true;
    }
}

export default InterfaceContract;
