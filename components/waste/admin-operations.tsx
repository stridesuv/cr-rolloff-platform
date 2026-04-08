"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { BookingStatus, ContainerStatus, formatCurrency, InvoiceStatus, TenantRecord, serviceAreaLabelFor, sizeLabelFor } from "@/lib/waste-platform";
import { SectionCard, StatusBadge, SummaryList } from "@/components/waste/platform-ui";

const bookingStatuses: BookingStatus[] = [
  "NEW_REQUEST",
  "QUOTED",
  "SCHEDULED",
  "DELIVERED",
  "PICKUP_REQUESTED",
  "COMPLETED",
  "OVERDUE",
];

const invoiceStatuses: InvoiceStatus[] = ["DRAFT", "SENT", "PAID", "PAST_DUE"];
const containerStatuses: ContainerStatus[] = ["AVAILABLE", "RESERVED", "DELIVERED", "PICKUP_REQUESTED", "IN_YARD", "MAINTENANCE"];

export function AdminOperations({ tenant }: { tenant: TenantRecord }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState<BookingStatus | "ALL">("ALL");
  const [containerFilter, setContainerFilter] = useState<ContainerStatus | "ALL">("ALL");
  const [containerSearch, setContainerSearch] = useState("");
  const [sizeDrafts, setSizeDrafts] = useState(
    Object.fromEntries(tenant.dumpsterSizes.map((size) => [size.id, { basePrice: size.basePrice, extraDayFee: size.extraDayFee, includedDays: size.includedDays }])),
  );
  const [areaDrafts, setAreaDrafts] = useState(
    Object.fromEntries(tenant.serviceAreas.map((area) => [area.id, { tripSurcharge: area.tripSurcharge, leadTime: area.leadTime }])),
  );

  async function postUpdate(url: string, payload: Record<string, unknown>, pendingKey: string, successMessage: string) {
    setPendingId(pendingKey);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Unable to save update.");
      }

      setNotice(successMessage);
      startTransition(() => router.refresh());
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to save update.");
    } finally {
      setPendingId(null);
    }
  }

  async function deleteBooking(bookingId: string, orderNumber: string) {
    setPendingId(`delete-${bookingId}`);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/waste/admin/bookings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantSlug: tenant.slug, bookingId }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Unable to delete booking.");
      }

      setNotice(`${orderNumber} removed from the queue.`);
      startTransition(() => router.refresh());
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete booking.");
    } finally {
      setPendingId(null);
    }
  }

  const filteredBookings = tenant.bookings.filter((booking) => {
    const term = bookingSearch.trim().toLowerCase();
    const matchesTerm =
      !term ||
      booking.orderNumber.toLowerCase().includes(term) ||
      booking.serviceAddress.toLowerCase().includes(term) ||
      (tenant.customers.find((customer) => customer.id === booking.customerId)?.name.toLowerCase().includes(term) ?? false);
    const matchesStatus = bookingFilter === "ALL" || booking.status === bookingFilter;
    return matchesTerm && matchesStatus;
  });

  const filteredContainers = tenant.containers.filter((container) => {
    const term = containerSearch.trim().toLowerCase();
    const matchesTerm = !term || container.code.toLowerCase().includes(term) || container.yard.toLowerCase().includes(term);
    const matchesStatus = containerFilter === "ALL" || container.status === containerFilter;
    return matchesTerm && matchesStatus;
  });

  return (
    <>
      <div className="content-grid">
        <SectionCard eyebrow="New and active" title="Booking management">
          <div className="inline-select-grid booking-filter-grid">
            <label className="field">
              <span>Search</span>
              <input value={bookingSearch} onChange={(event) => setBookingSearch(event.target.value)} placeholder="Order, customer, or address" />
            </label>
            <label className="field">
              <span>Status</span>
              <select value={bookingFilter} onChange={(event) => setBookingFilter(event.target.value as BookingStatus | "ALL")}>
                <option value="ALL">All statuses</option>
                {bookingStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="ops-booking-list">
            {filteredBookings.length ? filteredBookings.map((booking) => {
              const customer = tenant.customers.find((item) => item.id === booking.customerId);
              const deleteAllowed = booking.status === "NEW_REQUEST" || booking.status === "QUOTED";

              return (
                <article key={booking.id} className="ops-booking-card">
                  <div className="ops-booking-card-header">
                    <div className="ops-booking-card-title">
                      <div className="ops-booking-card-order">{booking.orderNumber}</div>
                      <h3>{customer?.company ?? customer?.name ?? "Customer record"}</h3>
                      <p>{booking.serviceAddress}</p>
                    </div>
                    <div className="ops-booking-card-headline">
                      <StatusBadge label={booking.status} />
                      <strong>{formatCurrency(booking.quoteTotal)}</strong>
                    </div>
                  </div>

                  <div className="ops-booking-meta">
                    <div className="ops-booking-meta-item">
                      <span>Container</span>
                      <strong>{sizeLabelFor(tenant, booking.sizeId)}</strong>
                    </div>
                    <div className="ops-booking-meta-item">
                      <span>Zone</span>
                      <strong>{serviceAreaLabelFor(tenant, booking.serviceAreaId)}</strong>
                    </div>
                    <div className="ops-booking-meta-item">
                      <span>Drop-off</span>
                      <strong>{booking.dropoffDate}</strong>
                    </div>
                    <div className="ops-booking-meta-item">
                      <span>Pickup</span>
                      <strong>{booking.pickupDate}</strong>
                    </div>
                    <div className="ops-booking-meta-item">
                      <span>Customer</span>
                      <strong>{customer?.email ?? "No email on file"}</strong>
                    </div>
                    <div className="ops-booking-meta-item">
                      <span>Assigned driver</span>
                      <strong>{booking.driverName ?? "Unassigned"}</strong>
                    </div>
                  </div>

                  {(booking.notes || booking.sitePhotoUrl) ? (
                    <div className="ops-booking-notes">
                      {booking.notes ? <p>{booking.notes}</p> : null}
                      {booking.sitePhotoUrl ? (
                        <a href={booking.sitePhotoUrl} target="_blank" rel="noreferrer" className="inline-link">
                          View uploaded site photo
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="ops-booking-controls">
                    <label className="field">
                      <span>Booking status</span>
                      <select
                        value={booking.status}
                        disabled={pendingId === booking.id}
                        onChange={(event) =>
                          postUpdate(
                            "/api/waste/admin/bookings",
                            {
                              tenantSlug: tenant.slug,
                              bookingId: booking.id,
                              status: event.target.value as BookingStatus,
                              invoiceStatus: booking.invoiceStatus,
                              driverName: booking.driverName ?? "",
                            },
                            booking.id,
                            `${booking.orderNumber} updated.`,
                          )
                        }
                      >
                        {bookingStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Invoice status</span>
                      <select
                        value={booking.invoiceStatus}
                        disabled={pendingId === `${booking.id}-invoice`}
                        onChange={(event) =>
                          postUpdate(
                            "/api/waste/admin/bookings",
                            {
                              tenantSlug: tenant.slug,
                              bookingId: booking.id,
                              status: booking.status,
                              invoiceStatus: event.target.value as InvoiceStatus,
                              driverName: booking.driverName ?? "",
                            },
                            `${booking.id}-invoice`,
                            `${booking.orderNumber} invoice state updated.`,
                          )
                        }
                      >
                        {invoiceStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="ops-booking-actions">
                      {deleteAllowed ? (
                        <button
                          type="button"
                          className="button-ghost"
                          disabled={pendingId === `delete-${booking.id}`}
                          onClick={() => void deleteBooking(booking.id, booking.orderNumber)}
                        >
                          Delete request
                        </button>
                      ) : (
                        <span className="ops-booking-action-hint">Protected once scheduled or completed</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            }) : <div className="inline-note"><strong>No bookings match</strong><span>Adjust search or status filters.</span></div>}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Inventory" title="Container tracking">
          <div className="inline-select-grid">
            <label className="field">
              <span>Search</span>
              <input value={containerSearch} onChange={(event) => setContainerSearch(event.target.value)} placeholder="Container code or yard" />
            </label>
            <label className="field">
              <span>Status</span>
              <select value={containerFilter} onChange={(event) => setContainerFilter(event.target.value as ContainerStatus | "ALL")}>
                <option value="ALL">All statuses</option>
                {containerStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="table-stack">
            {filteredContainers.length ? filteredContainers.map((container) => (
              <div key={container.id} className="table-row table-row-stacked">
                <div>
                  <strong>{container.code}</strong>
                  <span>{sizeLabelFor(tenant, container.sizeId)}</span>
                </div>
                <div>
                  <strong>{container.yard}</strong>
                  <span>{container.nextAvailable}</span>
                </div>
                <div className="table-actions table-actions-column">
                  <StatusBadge label={container.status} />
                  <label className="field inline-select">
                    <span>Status</span>
                    <select
                      value={container.status}
                      disabled={pendingId === container.id}
                      onChange={(event) =>
                        postUpdate(
                          "/api/waste/admin/containers",
                          {
                            tenantSlug: tenant.slug,
                            containerId: container.id,
                            status: event.target.value as ContainerStatus,
                          },
                          container.id,
                          `${container.code} inventory status updated.`,
                        )
                      }
                    >
                      {containerStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            )) : <div className="inline-note"><strong>No containers match</strong><span>Adjust search or inventory filters.</span></div>}
          </div>
        </SectionCard>
      </div>

      {notice ? <div className="inline-success">{notice}</div> : null}
      {error ? <div className="inline-error">{error}</div> : null}

      <div className="content-grid">
        <SectionCard eyebrow="Pricing controls" title="Dumpster pricing rules">
          <div className="table-stack">
            {tenant.dumpsterSizes.map((size) => (
              <div key={size.id} className="table-row table-row-stacked">
                <div>
                  <strong>{size.label}</strong>
                  <span>{size.bestFor}</span>
                </div>
                <div className="inline-select-grid">
                  <label className="field">
                    <span>Base price</span>
                    <input
                      type="number"
                      value={sizeDrafts[size.id]?.basePrice ?? size.basePrice}
                      onChange={(event) =>
                        setSizeDrafts((current) => ({
                          ...current,
                          [size.id]: {
                            ...current[size.id],
                            basePrice: Number(event.target.value),
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Extra day</span>
                    <input
                      type="number"
                      value={sizeDrafts[size.id]?.extraDayFee ?? size.extraDayFee}
                      onChange={(event) =>
                        setSizeDrafts((current) => ({
                          ...current,
                          [size.id]: {
                            ...current[size.id],
                            extraDayFee: Number(event.target.value),
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Included days</span>
                    <input
                      type="number"
                      value={sizeDrafts[size.id]?.includedDays ?? size.includedDays}
                      onChange={(event) =>
                        setSizeDrafts((current) => ({
                          ...current,
                          [size.id]: {
                            ...current[size.id],
                            includedDays: Number(event.target.value),
                          },
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="table-actions">
                  <button
                    type="button"
                    className="button-ghost"
                    disabled={pendingId === `size-${size.id}`}
                    onClick={() =>
                      postUpdate(
                        "/api/waste/admin/settings",
                        {
                          tenantSlug: tenant.slug,
                          type: "SIZE",
                          sizeId: size.id,
                          basePrice: sizeDrafts[size.id]?.basePrice ?? size.basePrice,
                          extraDayFee: sizeDrafts[size.id]?.extraDayFee ?? size.extraDayFee,
                          includedDays: sizeDrafts[size.id]?.includedDays ?? size.includedDays,
                        },
                        `size-${size.id}`,
                        `${size.label} pricing updated.`,
                      )
                    }
                  >
                    Save pricing
                  </button>
                </div>
              </div>
            ))}
          </div>
          <SummaryList items={tenant.serviceAreas.map((area) => `${area.name}: ${formatCurrency(area.tripSurcharge)} surcharge, ${area.leadTime}`)} />
          <div className="table-stack">
            {tenant.serviceAreas.map((area) => (
              <div key={area.id} className="table-row table-row-stacked">
                <div>
                  <strong>{area.name}</strong>
                  <span>{area.distanceBand} zone</span>
                </div>
                <div className="inline-select-grid">
                  <label className="field">
                    <span>Trip surcharge</span>
                    <input
                      type="number"
                      value={areaDrafts[area.id]?.tripSurcharge ?? area.tripSurcharge}
                      onChange={(event) =>
                        setAreaDrafts((current) => ({
                          ...current,
                          [area.id]: {
                            ...current[area.id],
                            tripSurcharge: Number(event.target.value),
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Lead time</span>
                    <input
                      value={areaDrafts[area.id]?.leadTime ?? area.leadTime}
                      onChange={(event) =>
                        setAreaDrafts((current) => ({
                          ...current,
                          [area.id]: {
                            ...current[area.id],
                            leadTime: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="table-actions">
                  <button
                    type="button"
                    className="button-ghost"
                    disabled={pendingId === `area-${area.id}`}
                    onClick={() =>
                      postUpdate(
                        "/api/waste/admin/settings",
                        {
                          tenantSlug: tenant.slug,
                          type: "AREA",
                          serviceAreaId: area.id,
                          tripSurcharge: areaDrafts[area.id]?.tripSurcharge ?? area.tripSurcharge,
                          leadTime: areaDrafts[area.id]?.leadTime ?? area.leadTime,
                        },
                        `area-${area.id}`,
                        `${area.name} service settings updated.`,
                      )
                    }
                  >
                    Save area
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Staff users" title="Role-based access">
          <div className="table-stack">
            {tenant.staff.map((member) => (
              <div key={member.id} className="table-row">
                <div>
                  <strong>{member.name}</strong>
                  <span>{member.role.replaceAll("_", " ")}</span>
                </div>
                <div>
                  <strong>{member.status.replaceAll("_", " ")}</strong>
                  <span>{member.lastActive}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </>
  );
}
