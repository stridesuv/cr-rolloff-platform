import assert from "node:assert/strict";
import test from "node:test";

import {
  createAccountApplication,
  listAccountApplications,
  listPendingApprovals,
  updateApplicationStatus,
} from "../lib/services/account-applications";

test("createAccountApplication requires approval only for driver and security roles", () => {
  const baselineCount = listAccountApplications().length;

  const driverApplication = createAccountApplication({
    name: "Driver Applicant",
    email: "driver-applicant@example.com",
    phone: "555-1000",
    role: "DRIVER",
  });
  const conciergeApplication = createAccountApplication({
    name: "Concierge Applicant",
    email: "concierge-applicant@example.com",
    phone: "555-1001",
    role: "CONCIERGE",
  });

  assert.equal(driverApplication.status, "PENDING_APPROVAL");
  assert.equal(conciergeApplication.status, "ACTIVE");
  assert.match(driverApplication.id, /^app-driver-/);
  assert.equal(listAccountApplications().length, baselineCount + 2);
});

test("listPendingApprovals and updateApplicationStatus track approval decisions", () => {
  const securityApplication = createAccountApplication({
    name: "Security Applicant",
    email: "security-applicant@example.com",
    phone: "555-1002",
    role: "SECURITY",
  });

  assert.equal(listPendingApprovals().some((item) => item.id === securityApplication.id), true);

  const updated = updateApplicationStatus(securityApplication.id, "APPROVED");
  assert.equal(updated?.status, "APPROVED");
  assert.equal(updated?.approvedByAdmin, "Nina Ross");
  assert.equal(listPendingApprovals().some((item) => item.id === securityApplication.id), false);

  assert.equal(updateApplicationStatus("missing-application", "REJECTED"), null);
});
