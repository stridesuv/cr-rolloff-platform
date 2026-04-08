import { AccountApplication, ApprovalStatus } from "@/types/domain";

const accountApplications: AccountApplication[] = [];

export function listAccountApplications() {
  return accountApplications;
}

export function listPendingApprovals() {
  return accountApplications.filter((application) => application.status === "PENDING_APPROVAL");
}

export function createAccountApplication(input: Omit<AccountApplication, "id" | "status" | "submittedAt">) {
  const requiresApproval = input.role === "DRIVER" || input.role === "SECURITY";

  const application: AccountApplication = {
    ...input,
    id: `app-${input.role.toLowerCase()}-${accountApplications.length + 1}`,
    status: requiresApproval ? "PENDING_APPROVAL" : "ACTIVE",
    submittedAt: new Date().toISOString(),
  };

  accountApplications.unshift(application);
  return application;
}

export function updateApplicationStatus(id: string, status: Extract<ApprovalStatus, "APPROVED" | "REJECTED">) {
  const application = accountApplications.find((item) => item.id === id);

  if (!application) {
    return null;
  }

  application.status = status;
  application.approvedByAdmin = "Nina Ross";
  return application;
}
