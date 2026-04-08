import { BarChart3, CalendarRange, FileCog, ReceiptText, ShieldCheck, Users } from "lucide-react";
import { SessionLogoutButton } from "@/components/waste/account-tools";
import { AdminOperations } from "@/components/waste/admin-operations";
import { MetricGrid, RevenueBars, SectionCard } from "@/components/waste/platform-ui";
import {
  formatCurrency,
  getDashboardSnapshot,
  getRevenueBySize,
  getTopCustomers,
} from "@/lib/waste-platform";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminPageAccess } from "@/lib/waste-session";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TenantAdminPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantSlug } = await params;
  const tenant = await getTenantStore(tenantSlug);

  if (!tenant) {
    notFound();
  }

  await requireWasteAdminPageAccess(tenant.slug, `/t/${tenant.slug}/admin`);

  const snapshot = getDashboardSnapshot(tenant);
  const topCustomers = getTopCustomers(tenant);
  const activeRentalsCount = tenant.bookings.filter((booking) =>
    ["SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"].includes(booking.status),
  ).length;

  return (
    <>
      <section className="hero-grid">
        <div className="card card-hero">
          <div className="eyebrow">Operations center</div>
          <h1>{tenant.companyName} office workspace</h1>
          <p>
            Run the day from one place: review incoming orders, keep dispatch moving, track containers, and stay ahead of invoices and overdue pickups.
          </p>
        </div>
        <div className="card section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Shift overview</div>
              <h2>What needs attention right now</h2>
            </div>
            <SessionLogoutButton variant="admin" />
          </div>
          <div className="summary-list compact">
            <div className="summary-row">
              <CalendarRange size={16} />
              <span>{activeRentalsCount} active rentals are currently out with customers.</span>
            </div>
            <div className="summary-row">
              <ReceiptText size={16} />
              <span>{tenant.invoices.filter((invoice) => invoice.status !== "PAID").length} invoices still need collection follow-up.</span>
            </div>
            <div className="summary-row">
              <ShieldCheck size={16} />
              <span>{snapshot.availableContainers} containers are available for the next scheduling window.</span>
            </div>
          </div>
        </div>
      </section>

      <MetricGrid items={snapshot.metrics} />

      <AdminOperations tenant={tenant} />

      <div className="content-grid">
        <SectionCard eyebrow="Basic reporting" title="Bookings and revenue">
          <RevenueBars items={getRevenueBySize(tenant)} />
          <div className="summary-list compact">
            <div className="summary-row">
              <BarChart3 size={16} />
              <span>Bookings by month: {tenant.monthlyBookings.map((item) => `${item.month} ${item.total}`).join(" • ")}</span>
            </div>
            <div className="summary-row">
              <ReceiptText size={16} />
              <span>Overdue rentals: {snapshot.overdueCount}</span>
            </div>
            <div className="summary-row">
              <FileCog size={16} />
              <span>Unpaid invoices: {tenant.invoices.filter((invoice) => invoice.status !== "PAID").length}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard eyebrow="Top customers" title="Priority accounts">
          <div className="table-stack">
            {topCustomers.map((customer) => (
              <div key={customer.id} className="table-row">
                <div>
                  <strong>{customer.company ?? customer.name}</strong>
                  <span>{customer.email}</span>
                </div>
                <div>
                  <strong>{formatCurrency(customer.lifetimeValue)}</strong>
                  <span>{customer.activeRentals} active rentals</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard eyebrow="Operations controls" title="Connected views for the office team">
        <div className="module-grid">
          <div className="card nested-card">
            <Users size={18} />
            <h3>Customers + dispatch</h3>
            <p>Customer history, live order state, and dispatch context stay tied to the same booking record.</p>
          </div>
          <div className="card nested-card">
            <ReceiptText size={18} />
            <h3>Billing workflow</h3>
            <p>Invoice status, payment collection, and overdue follow-up stay visible directly from completed work.</p>
          </div>
          <div className="card nested-card">
            <FileCog size={18} />
            <h3>Operational accountability</h3>
            <p>Status changes, assignment changes, and payment updates stay visible across the office team.</p>
          </div>
        </div>
      </SectionCard>
    </>
  );
}
