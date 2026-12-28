
import { randomUUID } from "node:crypto";

import InspectionRecord from
    "../models/inspections/InspectionRecord.js";

import InspectionRevision from
    "../models/inspections/InspectionRevision.js";

import ClientSignature from
    "../models/inspections/ClientSignature.js";

import SyncSubmission from
    "../models/inspections/SyncSubmission.js";

const inspectorId = randomUUID();

const inspection = new InspectionRecord({
    projectId: randomUUID(),
    inspectorId,
    title: "London Bridge Structural Inspection"
});

const revision = new InspectionRevision({
    inspectionId: inspection.inspectionId,
    revisionNumber: 1,
    content: "Initial structural inspection findings.",
    createdBy: inspectorId
});

inspection.submit();

console.log(
    "Inspection status:", inspection.status
);

const signature = new ClientSignature({
    revisionId: revision.revisionId,
    clientId: randomUUID(),
    signatureData: "Demo client signature",
    signedContentHash: revision.contentHash
});

revision.sign(signature);
inspection.markSigned(revision);

console.log("Revision signed:", revision.isSigned);

console.log(
    "Inspection status:", inspection.status
);

console.log(
    "Content integrity:", revision.verifyIntegrity()
);

try {

    revision.updateContent("Unauthorised modification");

} catch (error) {

    console.log("Modification rejected:", error.message);
}

// Create a new revision without modifying the signed one.

const nextRevision = revision.createNextRevision(
    "Additional structural inspection findings.",
    inspectorId
);

inspection.reopenForRevision(nextRevision);

console.log(
    "\nNew revision:", nextRevision.revisionNumber
);

console.log(
    "Original revision still signed:", revision.isSigned
);

console.log(
    "Inspection status:", inspection.status
);

// Simulate an offline submission.

const submissionData = {
    inspectionId: inspection.inspectionId,
    submittedBy: inspectorId,
    idempotencyKey: randomUUID(),
    baseRevisionId: revision.revisionId,
    payload: JSON.stringify({
        content: "Offline inspection findings."
    })
};

const submission = new SyncSubmission(submissionData);

const duplicate = new SyncSubmission(submissionData);

console.log(
    "\nDuplicate detected:",
    duplicate.isDuplicateOf(submission)
);

const conflict = submission.hasRevisionConflict(
    nextRevision.revisionId
);

console.log("Revision conflict:", conflict);

if (conflict) {
    submission.markConflict();
}

console.log(
    "Synchronisation status:", submission.syncStatus
);
