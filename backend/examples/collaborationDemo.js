
import Person from "../models/identity/Person.js";
import Project from "../models/projects/Project.js";

import ProjectDecision from
    "../models/collaboration/ProjectDecision.js";

import {
    PersonRole
} from "../models/common/Enums.js";

const manager = new Person({
    name: "James Wilson",
    role: PersonRole.PROJECT_MANAGER
});

const project = new Project({
    name: "London Bridge Structural Assessment"
});

const decision = new ProjectDecision({
    projectId: project.projectId,
    description: "Approve structural inspection schedule",
    recordedBy: manager.personId
});

console.log("Initial decision:");
console.log(decision.toJSON());

decision.updateDescription(
    "Approve revised structural inspection schedule"
);

decision.approve();

console.log("\nApproved decision:");
console.log(decision.toJSON());

try {

    decision.updateDescription(
        "Unauthorised modification"
    );

} catch (error) {

    console.log("\nModification rejected:");
    console.log(error.message);
}

try {

    decision.reject();

} catch (error) {

    console.log("\nStatus transition rejected:");
    console.log(error.message);
}

const secondDecision = new ProjectDecision({
    projectId: project.projectId,
    description: "Conduct additional structural assessment",
    recordedBy: manager.personId
});

const decisionHistory = [
    decision,
    secondDecision
];

console.log("\nProject decision history:");

console.table(
    decisionHistory.map(item => ({
        description: item.description,
        status: item.status
    }))
);
