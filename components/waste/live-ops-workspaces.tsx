"use client";

import Link from "next/link";
import { startTransition, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, MapPinned, Phone, Truck } from "lucide-react";
import { MetricGrid, SectionCard, StatusBadge } from "@/components/waste/platform-ui";

type DispatchJob = {
  id: string;
  orderNumber: string;
  customer: string;
  customerPhone?: string | null;
  address: string;
  label: string;
  eta: string;
  notes: string;
  status: string;
  assignedDriverId?: string | null;
  assignedTruckId?: string | null;
  driverName: string;
  truckName: string;
  paymentState: string;
  attentionFlags: string[];
  suggestedDriverId?: string | null;
  suggestedDriverName?: string | null;
  suggestedTruckId?: string | null;
  suggestedTruckLabel?: string | null;
  recommendationReason?: string | null;
};

type DispatchBoardData = {
  metrics: Array<{ label: string; value: string; tone?: "danger" | "success" | "default" }>;
  columns: Array<{ title: string; jobs: DispatchJob[] }>;
  drivers: Array<{ id: string; name: string }>;
  trucks: Array<{ id: string; label: string }>;
};

export function LiveDispatchWorkspace({
  tenantSlug,
  data,
}: {
  tenantSlug: string;
  data: DispatchBoardData;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function updateAssignment(
    job: DispatchJob,
    fields: {
      assignedDriverId?: string | null;
      assignedTruckId?: string | null;
      dispatchNow?: boolean;
      note?: string;
    },
  ) {
    setPendingId(job.id);
    setError(null);

    try {
      const response = await fetch("/api/waste/orders/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ASSIGN",
          tenantSlug,
          orderId: job.id,
          assignedDriverId: fields.assignedDriverId ?? job.assignedDriverId ?? null,
          assignedTruckId: fields.assignedTruckId ?? job.assignedTruckId ?? null,
          dispatchNow: fields.dispatchNow ?? false,
          note: fields.note,
        }),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to update dispatch assignment.");
      }

      startTransition(() => router.refresh());
    } catch (dispatchError) {
      setError(dispatchError instanceof Error ? dispatchError.message : "Unable to update dispatch assignment.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <MetricGrid items={data.metrics} />
      <SectionCard eyebrow="Live dispatch board" title="Assignments, route readiness, and exception handling">
        <div className="kanban-board">
          {data.columns.map((column) => (
            <div key={column.title} className="kanban-column">
              <div className="kanban-column-header">
                <strong>{column.title}</strong>
                <StatusBadge label={`${column.jobs.length} jobs`} />
              </div>
              <div className="kanban-stack">
                {column.jobs.map((job) => (
                  <div key={job.id} className="card nested-card kanban-card">
                    <div className="kanban-ticket-top">
                      <strong>{job.orderNumber}</strong>
                      <span className="kanban-ticket-label">{job.label}</span>
                    </div>

                    <div className="kanban-ticket-body">
                      <div className="kanban-ticket-customer">{job.customer}</div>
                      <div className="summary-row kanban-ticket-address">
                        <MapPinned size={14} />
                        <span>{job.address}</span>
                      </div>
                      <div className="summary-row kanban-ticket-address">
                        <Phone size={14} />
                        <span>{job.customerPhone ?? "Phone pending"}</span>
                      </div>
                    </div>

                    <div className="kanban-ticket-meta">
                      <div className="kanban-ticket-meta-item">
                        <span>Service window</span>
                        <strong>{job.eta}</strong>
                      </div>
                      <div className="kanban-ticket-meta-item">
                        <span>Billing</span>
                        <strong>{job.paymentState}</strong>
                      </div>
                      <div className="kanban-ticket-meta-item">
                        <span>Assignment</span>
                        <strong>
                          {job.driverName} • {job.truckName}
                        </strong>
                      </div>
                    </div>

                    {job.attentionFlags.length ? (
                      <div className="ops-chip-row">
                        {job.attentionFlags.map((flag) => (
                          <span key={`${job.id}-${flag}`} className="ops-chip ops-chip-warning">
                            {flag}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="kanban-ticket-note">
                      <small>{job.notes}</small>
                    </div>

                    <div className="inline-select-grid dispatch-card-grid">
                      <label className="field">
                        <span>Driver</span>
                        <select
                          value={job.assignedDriverId ?? ""}
                          disabled={pendingId === job.id}
                          onChange={(event) =>
                            void updateAssignment(job, {
                              assignedDriverId: event.target.value || null,
                              note: "Driver assignment updated from dispatch board.",
                            })
                          }
                        >
                          <option value="">Unassigned</option>
                          {data.drivers.map((driver) => (
                            <option key={driver.id} value={driver.id}>
                              {driver.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>Truck</span>
                        <select
                          value={job.assignedTruckId ?? ""}
                          disabled={pendingId === job.id}
                          onChange={(event) =>
                            void updateAssignment(job, {
                              assignedTruckId: event.target.value || null,
                              note: "Truck assignment updated from dispatch board.",
                            })
                          }
                        >
                          <option value="">Unassigned</option>
                          {data.trucks.map((truck) => (
                            <option key={truck.id} value={truck.id}>
                              {truck.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {job.recommendationReason && (job.suggestedDriverName || job.suggestedTruckLabel) ? (
                      <div className="ops-inline-meta ops-inline-meta-card">
                        <AlertTriangle size={16} />
                        <div>
                          <strong>Suggested assignment</strong>
                          <span>
                            {(job.suggestedDriverName ?? "Driver pending")} • {(job.suggestedTruckLabel ?? "Truck pending")}
                          </span>
                          <small>{job.recommendationReason}</small>
                        </div>
                        <button
                          type="button"
                          className="button-ghost"
                          disabled={pendingId === job.id}
                          onClick={() =>
                            void updateAssignment(job, {
                              assignedDriverId: job.suggestedDriverId ?? job.assignedDriverId ?? null,
                              assignedTruckId: job.suggestedTruckId ?? job.assignedTruckId ?? null,
                              note: "Suggested assignment accepted from dispatch board.",
                            })
                          }
                        >
                          Use suggested
                        </button>
                      </div>
                    ) : null}

                    <div className="table-button-row">
                      <Link href={`/ops/orders/${job.id}`} className="button-secondary">
                        Open order
                      </Link>
                      <button
                        type="button"
                        className="button-ghost"
                        disabled={pendingId === job.id}
                        onClick={() =>
                          void updateAssignment(job, {
                            note: "Order moved into scheduled route prep.",
                          })
                        }
                      >
                        Schedule
                      </button>
                      <button
                        type="button"
                        className="button-primary"
                        disabled={pendingId === job.id || !((job.assignedDriverId || job.suggestedDriverId) && (job.assignedTruckId || job.suggestedTruckId))}
                        onClick={() =>
                          void updateAssignment(job, {
                            assignedDriverId: job.assignedDriverId ?? job.suggestedDriverId ?? null,
                            assignedTruckId: job.assignedTruckId ?? job.suggestedTruckId ?? null,
                            dispatchNow: true,
                            note: "Order dispatched from the live board.",
                          })
                        }
                      >
                        Dispatch now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {error ? <div className="inline-error">{error}</div> : null}
      </SectionCard>
    </>
  );
}

type DriverJob = {
  id: string;
  orderNumber: string;
  customer: string;
  customerPhone?: string | null;
  address: string;
  title: string;
  status: string;
  truck: string;
  notes: string;
  scheduledFor: string;
  paymentState: string;
  attentionFlags: string[];
};

type DriverBoardData = {
  driverName: string;
  metrics: Array<{ label: string; value: string; tone?: "danger" | "success" | "default" }>;
  jobs: DriverJob[];
};

export function LiveDriverWorkspace({
  tenantSlug,
  data,
}: {
  tenantSlug: string;
  data: DriverBoardData;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [driverNotes, setDriverNotes] = useState<Record<string, string>>({});
  const [exceptionCodes, setExceptionCodes] = useState<Record<string, string>>({});

  const exceptionDefaults = useMemo(
    () =>
      data.jobs.reduce<Record<string, string>>((accumulator, job) => {
        accumulator[job.id] = "BLOCKED_ACCESS";
        return accumulator;
      }, {}),
    [data.jobs],
  );

  async function updateStop(bookingId: string, status: "SCHEDULED" | "DELIVERED" | "PICKUP_REQUESTED" | "COMPLETED") {
    setPendingId(bookingId);
    setError(null);

    try {
      const response = await fetch("/api/waste/driver/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "STATUS",
          tenantSlug,
          bookingId,
          status,
          note: driverNotes[bookingId]?.trim() || undefined,
        }),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to update driver stop.");
      }

      setDriverNotes((current) => ({ ...current, [bookingId]: "" }));
      startTransition(() => router.refresh());
    } catch (driverError) {
      setError(driverError instanceof Error ? driverError.message : "Unable to update driver stop.");
    } finally {
      setPendingId(null);
    }
  }

  async function reportIssue(job: DriverJob) {
    setPendingId(job.id);
    setError(null);

    try {
      const response = await fetch("/api/waste/driver/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EXCEPTION",
          tenantSlug,
          bookingId: job.id,
          code: exceptionCodes[job.id] || exceptionDefaults[job.id],
          note: driverNotes[job.id]?.trim() || "Driver reported an issue from the field.",
        }),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to report that issue.");
      }

      startTransition(() => router.refresh());
    } catch (driverError) {
      setError(driverError instanceof Error ? driverError.message : "Unable to report that issue.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <MetricGrid items={data.metrics} />
      <SectionCard eyebrow="Assigned stops" title={data.driverName}>
        <div className="driver-mobile-shell">
          {data.jobs.map((job, index) => (
            <div key={job.id} className="card nested-card route-stop-card">
              <div className="route-stop-top">
                <div>
                  <strong>Stop {index + 1}</strong>
                  <span>{job.orderNumber}</span>
                </div>
                <StatusBadge label={job.status.replaceAll("_", " ")} />
              </div>
              <div className="summary-list compact">
                <div className="summary-row">
                  <span>{job.customer}</span>
                </div>
                <div className="summary-row">
                  <MapPinned size={14} />
                  <span>{job.address}</span>
                </div>
                <div className="summary-row">
                  <Truck size={14} />
                  <span>
                    {job.truck} • {job.scheduledFor}
                  </span>
                </div>
                <div className="summary-row">
                  <Phone size={14} />
                  <span>{job.customerPhone ?? "Phone pending"}</span>
                </div>
              </div>

              {job.attentionFlags.length ? (
                <div className="ops-chip-row">
                  {job.attentionFlags.map((flag) => (
                    <span key={`${job.id}-${flag}`} className="ops-chip ops-chip-warning">
                      {flag}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="kanban-ticket-note">
                <small>{job.notes}</small>
              </div>

              <label className="field">
                <span>Field note</span>
                <textarea
                  value={driverNotes[job.id] ?? ""}
                  onChange={(event) => setDriverNotes((current) => ({ ...current, [job.id]: event.target.value }))}
                  placeholder="Arrival detail, gate issue, contamination note, or customer instruction."
                />
              </label>

              <div className="inline-select-grid dispatch-card-grid">
                <label className="field">
                  <span>Issue type</span>
                  <select
                    value={exceptionCodes[job.id] ?? exceptionDefaults[job.id]}
                    onChange={(event) => setExceptionCodes((current) => ({ ...current, [job.id]: event.target.value }))}
                  >
                    <option value="BLOCKED_ACCESS">Blocked access</option>
                    <option value="DRY_RUN">Dry run</option>
                    <option value="CONTAMINATION">Contamination</option>
                    <option value="NEED_SWAP">Need swap</option>
                    <option value="NEED_RELOCATE">Need relocate</option>
                    <option value="CUSTOMER_DELAY">Customer delay</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>
                <div className="field">
                  <span>Billing state</span>
                  <div className="ops-static-value">{job.paymentState}</div>
                </div>
              </div>

              <div className="table-button-row">
                {job.customerPhone ? (
                  <a href={`tel:${job.customerPhone}`} className="button-secondary">
                    Call customer
                  </a>
                ) : (
                  <span className="button-secondary button-disabled">Call pending</span>
                )}
                <button type="button" className="button-ghost" disabled={pendingId === job.id} onClick={() => void updateStop(job.id, "SCHEDULED")}>
                  En route
                </button>
                <button type="button" className="button-ghost" disabled={pendingId === job.id} onClick={() => void updateStop(job.id, "DELIVERED")}>
                  Delivered
                </button>
                <button type="button" className="button-ghost" disabled={pendingId === job.id} onClick={() => void updateStop(job.id, "COMPLETED")}>
                  Complete
                </button>
                <button type="button" className="button-primary" disabled={pendingId === job.id} onClick={() => void reportIssue(job)}>
                  Report issue
                </button>
              </div>

              <Link href={`/ops/orders/${job.id}`} className="button-ghost ops-inline-link">
                Open full order workspace
              </Link>
            </div>
          ))}
        </div>
        {error ? <div className="inline-error">{error}</div> : null}
      </SectionCard>
    </>
  );
}
