export interface LeadRequest {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  company?: string;
  requestType: "MEMBERSHIP" | "CORPORATE" | "EVENT" | "GENERAL";
  travelNeed: string;
  submittedAt: string;
}

const leadRequests: LeadRequest[] = [];

export function listLeadRequests() {
  return [...leadRequests].sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
}

export function createLeadRequest(input: Omit<LeadRequest, "id" | "submittedAt">) {
  const lead: LeadRequest = {
    id: `lead-${leadRequests.length + 1}`,
    submittedAt: new Date().toISOString(),
    ...input,
  };

  leadRequests.unshift(lead);
  return lead;
}

export async function deliverLeadRequest(lead: LeadRequest) {
  const webhookUrl = process.env.LEADS_WEBHOOK_URL;

  if (!webhookUrl) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Lead routing is not configured.");
    }

    return { delivered: false };
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      source: "stridesuv.com",
      lead,
    }),
  });

  if (!response.ok) {
    throw new Error("Lead routing failed.");
  }

  return { delivered: true };
}
