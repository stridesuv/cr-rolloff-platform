"use client";

import Link from "next/link";
import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CreditCard, RefreshCcw, TimerReset, Truck } from "lucide-react";
import { SectionCard, StatusBadge, SummaryList } from "@/components/waste/platform-ui";
import { BookingRecord, CustomerRecord, formatCurrency, InvoiceRecord, TenantRecord, sizeLabelFor } from "@/lib/waste-platform";

export function PortalWorkspace({
  tenant,
  customer,
  bookings,
  invoices,
  paymentsReady,
  paymentNotice,
  paymentError,
}: {
  tenant: TenantRecord;
  customer: CustomerRecord;
  bookings: BookingRecord[];
  invoices: InvoiceRecord[];
  paymentsReady: boolean;
  paymentNotice?: string | null;
  paymentError?: string | null;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submitAction(payload: Record<string, unknown>, pendingKey: string, successMessage: string) {
    setPendingId(pendingKey);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/waste/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Unable to complete request.");
      }

      setNotice(successMessage);
      startTransition(() => router.refresh());
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to complete request.");
    } finally {
      setPendingId(null);
    }
  }

  async function startInvoiceCheckout(invoiceId: string) {
    setPendingId(invoiceId);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/waste/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantSlug: tenant.slug, invoiceId }),
      });
      const result = (await response.json()) as { error?: string; url?: string };

      if (!response.ok || !result.url) {
        throw new Error(result.error ?? "Unable to open secure invoice checkout.");
      }

      window.location.assign(result.url);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Unable to open secure invoice checkout.");
      setPendingId(null);
    }
  }

  return (
    <>
      {paymentNotice ? <div className="inline-success">{paymentNotice}</div> : null}
      {paymentError ? <div className="inline-error">{paymentError}</div> : null}
      <div className="content-grid">
        <SectionCard eyebrow="Current bookings" title="Rental timeline">
          <div className="table-stack">
            {bookings.map((booking) => (
              <div key={booking.id} className="table-row table-row-stacked">
                <div>
                  <strong>{booking.orderNumber}</strong>
                  <span>{sizeLabelFor(tenant, booking.sizeId)}</span>
                </div>
                <div>
                  <strong>{booking.serviceAddress}</strong>
                  <span>
                    {booking.dropoffDate} to {booking.pickupDate}
                  </span>
                </div>
                <div className="table-actions table-actions-column">
                  <StatusBadge label={booking.status} />
                  <strong>{formatCurrency(booking.quoteTotal)}</strong>
                  <div className="table-button-row">
                    <button
                      className="button-ghost"
                      type="button"
                      disabled={pendingId === booking.id}
                      onClick={() =>
                        submitAction(
                          { tenantSlug: tenant.slug, bookingId: booking.id, action: "REQUEST_PICKUP" },
                          booking.id,
                          `${booking.orderNumber} was marked ready for pickup.`,
                        )
                      }
                    >
                      Request pickup
                    </button>
                    <button
                      className="button-ghost"
                      type="button"
                      disabled={pendingId === `${booking.id}-swap`}
                      onClick={() =>
                        submitAction(
                          { tenantSlug: tenant.slug, bookingId: booking.id, action: "REQUEST_SWAP", note: "Customer asked for a swap-out." },
                          `${booking.id}-swap`,
                          `${booking.orderNumber} swap-out request sent to dispatch.`,
                        )
                      }
                    >
                      Request swap
                    </button>
                    <button
                      className="button-ghost"
                      type="button"
                      disabled={pendingId === `${booking.id}-extend`}
                      onClick={() =>
                        submitAction(
                          { tenantSlug: tenant.slug, bookingId: booking.id, action: "REQUEST_EXTENSION", extraDays: 2 },
                          `${booking.id}-extend`,
                          `${booking.orderNumber} extension request submitted.`,
                        )
                      }
                    >
                      Add 2 days
                    </button>
                    <Link className="button-ghost" href={`/book?size=${encodeURIComponent(booking.sizeId)}`}>
                      Rebook this size
                    </Link>
                  </div>
                </div>
                {booking.notes ? <div className="table-note">{booking.notes}</div> : null}
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Self-service actions" title="Customer requests">
          <div className="module-grid">
            <div className="card nested-card">
              <Truck size={18} />
              <h3>Request pickup</h3>
              <p>Mark the container as ready so office staff can place it on the next route board.</p>
            </div>
            <div className="card nested-card">
              <RefreshCcw size={18} />
              <h3>Swap-out request</h3>
              <p>Ask for a full container exchange while preserving the site address and customer record.</p>
            </div>
            <div className="card nested-card">
              <TimerReset size={18} />
              <h3>Rental extension</h3>
              <p>Submit extra-day requests for review against availability and pricing rules.</p>
            </div>
          </div>
          {notice ? <div className="inline-success">{notice}</div> : null}
          {error ? <div className="inline-error">{error}</div> : null}
        </SectionCard>
      </div>

      <div className="content-grid">
        <SectionCard eyebrow="Invoices" title="Billing center">
          <div className="table-stack">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="table-row">
                <div>
                  <strong>{invoice.invoiceNumber}</strong>
                  <span>Due {invoice.dueDate}</span>
                </div>
                <div>
                  <strong>{formatCurrency(invoice.amount)}</strong>
                  <span>{invoice.status.replaceAll("_", " ")}</span>
                </div>
                <div className="table-actions">
                  <StatusBadge label={invoice.status} />
                  <button
                    className="button-ghost"
                    type="button"
                    disabled={!paymentsReady || invoice.status === "PAID" || pendingId === invoice.id}
                    onClick={() => (paymentsReady ? void startInvoiceCheckout(invoice.id) : undefined)}
                  >
                    {invoice.status === "PAID" ? "Paid" : pendingId === invoice.id ? "Opening checkout..." : paymentsReady ? "Pay invoice" : "Stripe setup required"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Notification channels" title="Customer communication settings">
          <div className="summary-list compact">
            <div className="summary-row">
              <Bell size={16} />
              <span>Booking emails: {customer.notificationPreferences?.bookingEmails ? "enabled" : "disabled"}</span>
            </div>
            <div className="summary-row">
              <Bell size={16} />
              <span>SMS updates: {customer.notificationPreferences?.smsUpdates ? "enabled" : "disabled"}</span>
            </div>
            <div className="summary-row">
              <CreditCard size={16} />
              <span>
                {paymentsReady
                  ? "Online payments are enabled for this account."
                  : "Online payments are disabled until Stripe credentials are configured."}
              </span>
            </div>
          </div>
          <SummaryList items={tenant.emailTemplates.map((template) => `${template.name}: ${template.summary}`)} />
        </SectionCard>
      </div>
    </>
  );
}
