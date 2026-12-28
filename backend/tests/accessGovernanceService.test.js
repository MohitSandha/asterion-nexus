import test from "node:test";
import assert from "node:assert/strict";
import AccessGovernanceService from "../services/AccessGovernanceService.js";

function fixture() {
    const user = { personId: "p1", role: "field_engineer" };
    const statement = (source, authorityType, authorityValue, projectId) => ({
        source, authorityType, authorityValue, projectId,
        validFrom: "2020-01-01T00:00:00Z", validUntil: null
    });
    const records = [
        statement("hr", "employment_status", "active", null),
        statement("project_system", "project_role", user.role, "A"),
        statement("client_system", "client_authorisation", "approved", "A")
    ];
    const policies = [{ project_id: "A", resource_id: null,
        permission: "view_resource", effect: "allow" }];
    const repo = {
        findAuthorityModels: id => id === user.personId ? records : [],
        findMembership: () => ({ is_active: 1 }),
        findResourceProjects: () => [{ project_id: "A" }],
        findOne: () => undefined,
        findPolicies: () => policies
    };
    const service = new AccessGovernanceService(repo);
    const evaluate = () => service.evaluateAccess(user, "A", "view_resource", "r1");
    return { user, records, policies, repo, service, evaluate };
}

test("Verified user with project policy can view a linked resource", () => {
    assert.equal(fixture().evaluate(), "granted");
});

const denied = {
    "Missing active membership": f => { f.repo.findMembership = () => null; },
    "Missing HR record": f => { f.records.shift(); },
    "Unknown role": f => { f.user.role = "superuser"; },
    "Wrong project role": f => { f.records[1].authorityValue = "specialist"; },
    "Approval belongs to another project": f => { f.records[2].projectId = "B"; },
    "Expired approval": f => { f.records[2].validUntil = "2021-01-01T00:00:00Z"; },
    "Future approval": f => { f.records[2].validFrom = "2999-01-01T00:00:00Z"; },
    "Invalid date": f => { f.records[0].validFrom = "invalid"; },
    "Missing policy": f => { f.policies.length = 0; },
    "Other project policy": f => { f.policies[0].project_id = "B"; },
    "Unlinked resource": f => { f.repo.findResourceProjects = () => []; },
    "Active restriction": f => { f.repo.findOne = () => ({ found: 1 }); },
    "Resource denial overrides project allowance": f => {
        f.policies.push({ ...f.policies[0], resource_id: "r1", effect: "deny" });
    }
};
for (const [name, change] of Object.entries(denied)) {
    test(name, () => {
        const f = fixture();
        change(f);
        assert.equal(f.evaluate(), "denied");
    });
}
test("Contradictory current client records are conflicting", () => {
    const f = fixture();
    f.records.push({ ...f.records[2], authorityValue: "revoked" });
    assert.equal(f.service.reconcileAuthority(f.user, "A"), "conflicting");
    assert.equal(f.evaluate(), "denied");
});
test("Explicit policy cannot give an engineer publishing rights", () => {
    const f = fixture();
    f.policies[0].permission = "publish_resource";
    assert.equal(f.service.evaluateAccess(f.user, "A", "publish_resource", "r1"), "denied");
});
test("Project permission works without a resource ID", () => {
    const f = fixture();
    f.policies[0].permission = "view_project";
    assert.equal(f.service.evaluateAccess(f.user, "A", "view_project"), "granted");
});
