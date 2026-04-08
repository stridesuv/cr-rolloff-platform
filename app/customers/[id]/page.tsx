import Link from "next/link";
import { notFound } from "next/navigation";
import { FooterBand, PageHero, PlatformHeader, SectionCard, StatusBadge } from "@/components/waste/platform-ui";
import { formatCurrency, formatDate, getCustomerDetailData, statusLabel } from "@/lib/ops-center";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireWasteAdminWorkspacePage("/customers");
  const tenant = await getTenantStore(session.tenantSlug);
  const { id } = await params;

  if (!tenant) {
    notFound();
  }

  const detail = getCustomerDetailData(tenant, id);

  if (!detail) {
    notFound();
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Customer record"
          title={detail.customer.company ?? detail.customer.name}
          description={`${detail.customer.email} • ${detail.customer.phone ?? "No phone on file"} • ${detail.jobsites.length} service locations`}
          actions={
            <div className="hero-actions">
              <Link href="/customers" className="button-secondary">
                Back to customers
              </Link>
              <Link href="/orders" className="button-primary">
                View orders
              </Link>
            </div>
          }
        />

        <div className="content-grid">
          <SectionCard eyebrow="Profile" title="Account snapshot">
            <div className="summary-list compact">
              <div className="summary-row">
                <span>Outstanding balance</span>
                <strong>{formatCurrency(detail.outstandingBalance)}</strong>
              </div>
              <div className="summary-row">
                <span>Lifetime value</span>
                <strong>{formatCurrency(detail.customer.lifetimeValue)}</strong>
              </div>
              <div className="summary-row">
                <span>Notification prefs</span>
                <strong>
                  {detail.customer.notificationPreferences?.smsUpdates ? "SMS on" : "SMS off"} /{" "}
                  {detail.customer.notificationPreferences?.bookingEmails ? "Email on" : "Email off"}
                </strong>
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="Service locations" title="Jobsites and addresses">
            <div className="table-stack">
              {detail.jobsites.map((jobsite) => (
                <div key={jobsite} className="table-row">
                  <div>
                    <strong>{jobsite}</strong>
                    <span>Saved service location</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <div className="content-grid">
          <SectionCard eyebrow="Order history" title="Service activity">
            <div className="table-stack">
              {detail.bookings.map((booking) => (
                <Link key={booking.id} href={`/orders/${booking.id}`} className="table-row table-link-row">
                  <div>
                    <strong>{booking.orderNumber}</strong>
                    <span>{booking.serviceAddress}</span>
                  </div>
                  <div>
                    <strong>{formatDate(booking.dropoffDate)}</strong>
                    <span>{booking.materialType}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <StatusBadge label={statusLabel(booking.status)} />
                    <span>{formatCurrency(booking.quoteTotal)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </SectionCard>

          <SectionCard eyebrow="Invoices" title="Outstanding and paid">
            <div className="table-stack">
              {detail.invoices.map((invoice) => (
                <div key={invoice.id} className="table-row">
                  <div>
                    <strong>{invoice.invoiceNumber}</strong>
                    <span>Due {formatDate(invoice.dueDate)}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <StatusBadge label={statusLabel(invoice.status)} />
                    <strong>{formatCurrency(invoice.amount)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
      <FooterBand />
    </main>
  );
}
