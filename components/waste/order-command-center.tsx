"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Mail, MessageSquareMore, Send, ShieldAlert, Truck } from "lucide-react";
import { SectionCard, StatusBadge } from "@/components/waste/platform-ui";

type OrderWorkspaceDetail = {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  contractorName: string | null;
  serviceAddress: string;
  serviceType: string;
  sizeLabel: string;
  dropoffDate: string;
  pickupDate: string;
  assignedDriverId: string | null;
  driverName: string;
  assignedTruckId: string | null;
  truckName: string;
  internalNotes: string;
  attentionFlags: string[];
  assignmentOptions: {
    drivers: Array<{ id: string; name: string; activeJobs: number }>;
    trucks: Array<{ id: string; label: string; activeJobs: number }>;
    suggestedDriver: { id: string; name: string; activeJobs: number } | null;
    suggestedTruck: { id: string; label: string; activeJobs: number } | null;
  };
  invoice: {
    id: string;
    invoiceNumber: string;
    amount: string;
    status: string;
    dueAt: string | null;
  } | null;
  notes: Array<{
    id: string;
    audience: "INTERNAL" | "DISPATCH" | "DRIVER" | "CUSTOMER";
    visibility: string;
    body: string;
    createdAt: string;
    authorName: string;
  }>;
  quotes: Array<{
    id: string;
    quoteNumber: string;
    totalAmount: string;
    expiresAt: string | null;
    createdAt: string;
    summary: string;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    recipient: string;
    status: string;
    subject: string | null;
    bodyPreview: string | null;
    createdAt: string;
  }>;
  activity: Array<{
    id: string;
    createdAt: string;
    summary: string;
    actorName: string;
    detail: string;
  }>;
};

function dateLabel(value?: string | null) {
  if (!value) {
    return "Pending";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function OrderCommandCenter({
  tenantSlug,
  detail,
}: {
  tenantSlug: string;
  detail: OrderWorkspaceDetail;
}) {
  const router = useRouter();
  const [messageAudience, setMessageAudience] = useState<"INTERNAL" | "DISPATCH" | "DRIVER" | "CUSTOMER">("DISPATCH");
  const [messageChannel, setMessageChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [messageBody, setMessageBody] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [offerExpiresAt, setOfferExpiresAt] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [offerChannel, setOfferChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [invoiceChannel, setInvoiceChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [checklistChannel, setChecklistChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [assignedDriverId, setAssignedDriverId] = useState(detail.assignedDriverId ?? detail.assignmentOptions.suggestedDriver?.id ?? "");
  const [assignedTruckId, setAssignedTruckId] = useState(detail.assignedTruckId ?? detail.assignmentOptions.suggestedTruck?.id ?? "");
  const [assignmentNote, setAssignmentNote] = useState("");
  const [exceptionCode, setExceptionCode] = useState<
    "BLOCKED_ACCESS" | "DRY_RUN" | "CONTAMINATION" | "NEED_SWAP" | "NEED_RELOCATE" | "CUSTOMER_DELAY" | "OTHER"
  >("BLOCKED_ACCESS");
  const [exceptionMessage, setExceptionMessage] = useState("");
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function submitAction(payload: Record<string, unknown>, successMessage: string) {
    const response = await fetch("/api/waste/orders/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = (await response.json()) as { error?: string };

    if (!response.ok) {
      throw new Error(result.error ?? "Unable to save that update.");
    }

    setFeedback(successMessage);
    router.refresh();
  }

  return (
    <div className="page-stack">
      <div className="content-grid">
        <SectionCard eyebrow="Operations control" title="Assignment, alerts, and field exceptions">
          <div className="ops-command-summary">
            <div className="ops-command-pill">
              <span>Driver</span>
              <strong>{detail.driverName}</strong>
            </div>
            <div className="ops-command-pill">
              <span>Truck</span>
              <strong>{detail.truckName}</strong>
            </div>
            <div className="ops-command-pill">
              <span>Customer</span>
              <strong>{detail.contractorName ?? detail.customerName}</strong>
            </div>
          </div>

          {detail.attentionFlags.length ? (
            <div className="ops-chip-row">
              {detail.attentionFlags.map((flag) => (
                <span key={`${detail.id}-${flag}`} className="ops-chip ops-chip-warning">
                  {flag}
                </span>
              ))}
            </div>
          ) : (
            <div className="inline-note">
              <strong>No active exceptions</strong>
              <span>This order is not currently flagged by dispatch rules.</span>
            </div>
          )}

          <div className="form-grid">
            <label className="field">
              <span>Assign driver</span>
              <select value={assignedDriverId} onChange={(event) => setAssignedDriverId(event.target.value)}>
                <option value="">Unassigned</option>
                {detail.assignmentOptions.drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name} ({driver.activeJobs} active)
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Assign truck</span>
              <select value={assignedTruckId} onChange={(event) => setAssignedTruckId(event.target.value)}>
                <option value="">Unassigned</option>
                {detail.assignmentOptions.trucks.map((truck) => (
                  <option key={truck.id} value={truck.id}>
                    {truck.label} ({truck.activeJobs} active)
                  </option>
                ))}
              </select>
            </label>
            <label className="field field-span-2">
              <span>Dispatch note</span>
              <textarea
                value={assignmentNote}
                onChange={(event) => setAssignmentNote(event.target.value)}
                placeholder="Crew notes, route grouping, access reminder, or placement handoff."
              />
            </label>
          </div>

          {(detail.assignmentOptions.suggestedDriver || detail.assignmentOptions.suggestedTruck) ? (
            <div className="ops-inline-meta ops-inline-meta-card">
              <Truck size={16} />
              <div>
                <strong>Suggested next assignment</strong>
                <span>
                  {detail.assignmentOptions.suggestedDriver?.name ?? "Driver pending"} • {detail.assignmentOptions.suggestedTruck?.label ?? "Truck pending"}
                </span>
                <small>Suggested from the lightest active route load so dispatch stays balanced.</small>
              </div>
              <button
                type="button"
                className="button-ghost"
                onClick={() => {
                  setAssignedDriverId(detail.assignmentOptions.suggestedDriver?.id ?? "");
                  setAssignedTruckId(detail.assignmentOptions.suggestedTruck?.id ?? "");
                }}
              >
                Use suggested
              </button>
            </div>
          ) : null}

          <div className="hero-actions">
            <button
              type="button"
              className="button-secondary"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "ASSIGN",
                        tenantSlug,
                        orderId: detail.id,
                        assignedDriverId: assignedDriverId || null,
                        assignedTruckId: assignedTruckId || null,
                        note: assignmentNote || undefined,
                      },
                      "Assignment saved to dispatch and driver views.",
                    );
                  } catch (actionError) {
                    setError(actionError instanceof Error ? actionError.message : "Unable to save assignment.");
                  }
                })
              }
            >
              {isPending ? "Saving..." : "Save assignment"}
            </button>
            <button
              type="button"
              className="button-primary"
              disabled={isPending || !assignedDriverId || !assignedTruckId}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "ASSIGN",
                        tenantSlug,
                        orderId: detail.id,
                        assignedDriverId,
                        assignedTruckId,
                        dispatchNow: true,
                        note: assignmentNote || undefined,
                      },
                      "Order dispatched and visible in the driver queue.",
                    );
                    setAssignmentNote("");
                  } catch (actionError) {
                    setError(actionError instanceof Error ? actionError.message : "Unable to dispatch that order.");
                  }
                })
              }
            >
              {isPending ? "Saving..." : "Dispatch now"}
            </button>
            <label className="field ops-inline-field">
              <span>Checklist channel</span>
              <select value={checklistChannel} onChange={(event) => setChecklistChannel(event.target.value as "EMAIL" | "SMS")}>
                <option value="EMAIL">Email queue</option>
                <option value="SMS">SMS queue</option>
              </select>
            </label>
            <button
              type="button"
              className="button-ghost"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "SEND_CHECKLIST",
                        tenantSlug,
                        orderId: detail.id,
                        channel: checklistChannel,
                      },
                      "Delivery readiness checklist queued to the customer.",
                    );
                  } catch (actionError) {
                    setError(actionError instanceof Error ? actionError.message : "Unable to queue that checklist.");
                  }
                })
              }
            >
              Send readiness checklist
            </button>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Exception type</span>
              <select value={exceptionCode} onChange={(event) => setExceptionCode(event.target.value as typeof exceptionCode)}>
                <option value="BLOCKED_ACCESS">Blocked access</option>
                <option value="DRY_RUN">Dry run</option>
                <option value="CONTAMINATION">Contamination</option>
                <option value="NEED_SWAP">Need swap</option>
                <option value="NEED_RELOCATE">Need relocate</option>
                <option value="CUSTOMER_DELAY">Customer delay</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="field field-span-2">
              <span>Exception note</span>
              <textarea
                value={exceptionMessage}
                onChange={(event) => setExceptionMessage(event.target.value)}
                placeholder="Explain what happened so office staff can react without another phone call."
              />
            </label>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="button-secondary"
              disabled={isPending || !exceptionMessage.trim()}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "EXCEPTION",
                        tenantSlug,
                        orderId: detail.id,
                        code: exceptionCode,
                        message: exceptionMessage,
                      },
                      "Exception added to the dispatch queue.",
                    );
                    setExceptionMessage("");
                  } catch (actionError) {
                    setError(actionError instanceof Error ? actionError.message : "Unable to report that exception.");
                  }
                })
              }
            >
              <ShieldAlert size={16} />
              {isPending ? "Saving..." : "Report exception"}
            </button>
            <label className="field field-span-2 ops-inline-field">
              <span>Resolution note</span>
              <input
                value={resolutionMessage}
                onChange={(event) => setResolutionMessage(event.target.value)}
                placeholder="What changed to clear the exception?"
              />
            </label>
            <button
              type="button"
              className="button-ghost"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "RESOLVE_EXCEPTION",
                        tenantSlug,
                        orderId: detail.id,
                        nextStatus: "SCHEDULED",
                        message: resolutionMessage || undefined,
                      },
                      "Exception resolved and moved back into dispatch.",
                    );
                    setResolutionMessage("");
                  } catch (actionError) {
                    setError(actionError instanceof Error ? actionError.message : "Unable to resolve that exception.");
                  }
                })
              }
            >
              Resolve to scheduled
            </button>
          </div>
        </SectionCard>

        <SectionCard eyebrow="Order thread" title="Instructions, updates, and sent communication">
          <div className="ops-thread-list">
            {detail.notes.length ? (
              detail.notes.map((note) => (
                <article key={note.id} className="ops-thread-card">
                  <div className="ops-thread-top">
                    <StatusBadge label={note.audience} />
                    <span>{dateLabel(note.createdAt)}</span>
                  </div>
                  <strong>{note.authorName}</strong>
                  <p>{note.body}</p>
                </article>
              ))
            ) : (
              <div className="inline-note">
                <strong>No order thread yet</strong>
                <span>The first dispatch or driver instruction will appear here.</span>
              </div>
            )}
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Send to</span>
              <select value={messageAudience} onChange={(event) => setMessageAudience(event.target.value as typeof messageAudience)}>
                <option value="INTERNAL">Internal note</option>
                <option value="DISPATCH">Dispatch note</option>
                <option value="DRIVER">Driver instruction</option>
                <option value="CUSTOMER">Customer update</option>
              </select>
            </label>
            <label className="field">
              <span>Channel</span>
              <select value={messageChannel} onChange={(event) => setMessageChannel(event.target.value as "EMAIL" | "SMS")}>
                <option value="EMAIL">Email queue</option>
                <option value="SMS">SMS queue</option>
              </select>
            </label>
            <label className="field field-span-2">
              <span>Message</span>
              <textarea
                value={messageBody}
                onChange={(event) => setMessageBody(event.target.value)}
                placeholder="Add a driver instruction, dispatch handoff note, or customer-facing update."
              />
            </label>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="button-primary"
              disabled={isPending || !messageBody.trim()}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "MESSAGE",
                        tenantSlug,
                        orderId: detail.id,
                        audience: messageAudience,
                        body: messageBody,
                        channel: messageChannel,
                      },
                      `${messageAudience.toLowerCase()} update saved.`,
                    );
                    setMessageBody("");
                  } catch (messageError) {
                    setError(messageError instanceof Error ? messageError.message : "Unable to send that message.");
                  }
                })
              }
            >
              {isPending ? "Saving..." : "Send update"}
            </button>
            <span className="ops-inline-hint">
              {messageAudience === "CUSTOMER"
                ? `Queued for ${messageChannel === "SMS" ? detail.customerPhone ?? detail.customerEmail : detail.customerEmail}`
                : "Saved to the shared order thread and reflected across ops."}
            </span>
          </div>
        </SectionCard>
      </div>

      <div className="content-grid">
        <SectionCard eyebrow="Commercial actions" title="Offers and invoice sending">
          <div className="ops-command-summary">
            <div className="ops-command-pill">
              <span>Current status</span>
              <strong>{detail.status}</strong>
            </div>
            <div className="ops-command-pill">
              <span>Service</span>
              <strong>
                {detail.sizeLabel} • {detail.serviceType}
              </strong>
            </div>
            <div className="ops-command-pill">
              <span>Customer</span>
              <strong>{detail.customerName}</strong>
            </div>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Offer amount</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={offerAmount}
                onChange={(event) => setOfferAmount(event.target.value)}
                placeholder="575"
              />
            </label>
            <label className="field">
              <span>Offer expires</span>
              <input type="date" value={offerExpiresAt} onChange={(event) => setOfferExpiresAt(event.target.value)} />
            </label>
            <label className="field">
              <span>Offer channel</span>
              <select value={offerChannel} onChange={(event) => setOfferChannel(event.target.value as "EMAIL" | "SMS")}>
                <option value="EMAIL">Email queue</option>
                <option value="SMS">SMS queue</option>
              </select>
            </label>
            <label className="field field-span-2">
              <span>Offer summary</span>
              <textarea
                value={offerMessage}
                onChange={(event) => setOfferMessage(event.target.value)}
                placeholder="Contractor repeat-rate offer with one extra disposal run included."
              />
            </label>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="button-secondary"
              disabled={isPending || !offerAmount || !offerMessage.trim()}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "OFFER",
                        tenantSlug,
                        orderId: detail.id,
                        amount: Number(offerAmount),
                        expiresAt: offerExpiresAt || undefined,
                        message: offerMessage,
                        channel: offerChannel,
                      },
                      "Offer created and queued to the customer.",
                    );
                    setOfferAmount("");
                    setOfferExpiresAt("");
                    setOfferMessage("");
                  } catch (offerError) {
                    setError(offerError instanceof Error ? offerError.message : "Unable to send that offer.");
                  }
                })
              }
            >
              <MessageSquareMore size={16} />
              {isPending ? "Saving..." : "Create custom offer"}
            </button>

            <label className="field ops-inline-field">
              <span>Invoice channel</span>
              <select value={invoiceChannel} onChange={(event) => setInvoiceChannel(event.target.value as "EMAIL" | "SMS")}>
                <option value="EMAIL">Email queue</option>
                <option value="SMS">SMS queue</option>
              </select>
            </label>

            <button
              type="button"
              className="button-primary"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setFeedback(null);

                  try {
                    await submitAction(
                      {
                        action: "SEND_INVOICE",
                        tenantSlug,
                        orderId: detail.id,
                        channel: invoiceChannel,
                      },
                      "Invoice queued to the customer.",
                    );
                  } catch (invoiceError) {
                    setError(invoiceError instanceof Error ? invoiceError.message : "Unable to queue that invoice.");
                  }
                })
              }
            >
              <Send size={16} />
              {isPending ? "Saving..." : detail.invoice ? "Send invoice" : "Create and send invoice"}
            </button>
          </div>

          <div className="ops-grid-2">
            <div className="card nested-card">
              <div className="section-header">
                <div>
                  <div className="mini-eyebrow">Offers</div>
                  <h3>Recent custom pricing</h3>
                </div>
              </div>
              <div className="summary-list compact">
                {detail.quotes.length ? (
                  detail.quotes.map((quote) => (
                    <div key={quote.id} className="summary-row summary-row-stacked">
                      <div>
                        <strong>{quote.quoteNumber}</strong>
                        <span>{quote.totalAmount}</span>
                      </div>
                      <span>{quote.summary}</span>
                      <small>{quote.expiresAt ? `Expires ${dateLabel(quote.expiresAt)}` : "No expiration set"}</small>
                    </div>
                  ))
                ) : (
                  <span>No custom offers have been sent from ops yet.</span>
                )}
              </div>
            </div>

            <div className="card nested-card">
              <div className="section-header">
                <div>
                  <div className="mini-eyebrow">Delivery queue</div>
                  <h3>Notification history</h3>
                </div>
              </div>
              <div className="summary-list compact">
                {detail.notifications.length ? (
                  detail.notifications.map((notification) => (
                    <div key={notification.id} className="summary-row summary-row-stacked">
                      <div>
                        <strong>{notification.channel}</strong>
                        <span>{notification.recipient}</span>
                      </div>
                      <StatusBadge label={notification.status} />
                      <small>{notification.subject ?? notification.bodyPreview ?? "Notification queued."}</small>
                    </div>
                  ))
                ) : (
                  <span>No invoice or customer notifications have been queued yet.</span>
                )}
              </div>
            </div>
          </div>

          <div className="ops-inline-meta">
            <Mail size={16} />
            <span>Customer checklist, invoice, offer, and update events are persisted to the same order record so dispatch, admin, and portal history stay in sync.</span>
          </div>
        </SectionCard>

        <SectionCard eyebrow="Activity feed" title="Who changed what and when">
          <div className="ops-thread-list">
            {detail.activity.length ? (
              detail.activity.map((item) => (
                <article key={item.id} className="ops-thread-card">
                  <div className="ops-thread-top">
                    <strong>{item.actorName}</strong>
                    <span>{dateLabel(item.createdAt)}</span>
                  </div>
                  <p>{item.summary}</p>
                  <small>{item.detail}</small>
                </article>
              ))
            ) : (
              <div className="inline-note">
                <strong>No activity yet</strong>
                <span>Assignment changes, dispatch actions, and invoice events will appear here.</span>
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      {feedback ? <div className="inline-success">{feedback}</div> : null}
      {error ? <div className="inline-error">{error}</div> : null}
    </div>
  );
}
