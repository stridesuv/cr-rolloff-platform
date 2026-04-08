import { PortalAccountSettings, SessionLogoutButton } from "@/components/waste/account-tools";
import { MetricGrid } from "@/components/waste/platform-ui";
import { PortalWorkspace } from "@/components/waste/portal-workspace";
import { formatCurrency, getPortalSnapshot } from "@/lib/waste-platform";
import { confirmWasteInvoiceCheckoutSession, getTenantStore } from "@/lib/waste-store";
import { requireWastePortalPageAccess } from "@/lib/waste-session";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TenantPortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ payment?: string; session_id?: string; invoice?: string }>;
}) {
  const { tenant: tenantSlug } = await params;
  const { payment, session_id: sessionId } = await searchParams;
  const tenant = await getTenantStore(tenantSlug);

  if (!tenant) {
    notFound();
  }

  const session = await requireWastePortalPageAccess(tenant.slug, `/t/${tenant.slug}/portal`);
  const paymentsReady = Boolean(process.env.STRIPE_SECRET_KEY);

  let paymentNotice: string | null = null;
  let paymentError: string | null = null;

  if (payment === "success" && sessionId && paymentsReady) {
    try {
      const confirmation = await confirmWasteInvoiceCheckoutSession({
        tenantSlug: tenant.slug,
        sessionId,
        customerId: session.customerId,
      });
      paymentNotice = confirmation.message;
    } catch (error) {
      paymentError = error instanceof Error ? error.message : "We could not verify that payment yet.";
    }
  }

  if (payment === "cancelled") {
    paymentError = "Stripe checkout was cancelled before payment was completed.";
  }

  const refreshedTenant = (payment === "success" && sessionId && paymentsReady ? await getTenantStore(tenant.slug) : tenant) ?? tenant;
  const portal = getPortalSnapshot(refreshedTenant, session.customerId);

  if (!portal) {
    notFound();
  }

  return (
    <>
      <section className="hero-grid">
        <div className="card card-hero">
          <div className="eyebrow">Customer portal</div>
          <h1>{portal.customer.company ?? portal.customer.name}</h1>
          <p>
            Customers can review current rentals, request pickup or swap-out, ask for an extension, check invoice
            status, and manage account notes without calling the office every time.
          </p>
        </div>
        <div className="card section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Account snapshot</div>
              <h2>{portal.customer.email}</h2>
            </div>
            <SessionLogoutButton variant="portal" />
          </div>
          <div className="detail-grid">
            <div className="detail-row">
              <span>Phone</span>
              <strong>{portal.customer.phone}</strong>
            </div>
            <div className="detail-row">
              <span>Lifetime value</span>
              <strong>{formatCurrency(portal.customer.lifetimeValue)}</strong>
            </div>
            <div className="detail-row">
              <span>Active rentals</span>
              <strong>{portal.customer.activeRentals}</strong>
            </div>
          </div>
        </div>
      </section>

      <MetricGrid
        items={[
          { label: "Open rentals", value: String(portal.bookings.length) },
          { label: "Invoices", value: String(portal.invoices.length) },
          { label: "Paid", value: String(portal.invoices.filter((invoice) => invoice.status === "PAID").length), tone: "success" },
          { label: "Past due", value: String(portal.invoices.filter((invoice) => invoice.status === "PAST_DUE").length), tone: "danger" },
        ]}
      />

      <div className="content-grid">
        <PortalAccountSettings tenantSlug={tenant.slug} customer={portal.customer} />
      </div>

      <PortalWorkspace
        tenant={refreshedTenant}
        customer={portal.customer}
        bookings={portal.bookings}
        invoices={portal.invoices}
        paymentsReady={paymentsReady}
        paymentNotice={paymentNotice}
        paymentError={paymentError}
      />
    </>
  );
}
