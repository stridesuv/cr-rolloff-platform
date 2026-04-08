import Link from "next/link";
import { ArrowRight, Clock3, MapPinned, ShieldCheck, Truck } from "lucide-react";
import {
  MetricGrid,
  PageHero,
  RevenueBars,
  SectionCard,
  SizeComparisonGrid,
  StatusBadge,
  SummaryList,
  TenantQuickFacts,
} from "@/components/waste/platform-ui";
import {
  formatCurrency,
  getDashboardSnapshot,
  getRevenueBySize,
  getTopCustomers,
  serviceAreaLabelFor,
  sizeLabelFor,
} from "@/lib/waste-platform";
import { getTenantStore } from "@/lib/waste-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TenantLandingPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantSlug } = await params;
  const tenant = await getTenantStore(tenantSlug);

  if (!tenant) {
    notFound();
  }

  const snapshot = getDashboardSnapshot(tenant);
  const topCustomers = getTopCustomers(tenant);

  return (
    <>
      <PageHero
        eyebrow={tenant.shortName}
        title={tenant.heroTitle}
        description={tenant.heroSubtitle}
        actions={
          <>
            <Link href={`/t/${tenant.slug}/book`} className="button-primary">
              Book a dumpster
            </Link>
            <Link href="/ops/login" className="button-secondary">
              Internal ops login
            </Link>
          </>
        }
        aside={<TenantQuickFacts tenant={tenant} />}
      />

      <MetricGrid
        items={[
          { label: "Active rentals", value: snapshot.metrics[1].value },
          { label: "Overdue rentals", value: String(snapshot.overdueCount), tone: snapshot.overdueCount > 0 ? "danger" : "default" },
          { label: "Available containers", value: String(snapshot.availableContainers), tone: "success" },
          { label: "Collected revenue", value: formatCurrency(snapshot.revenue), tone: "success" },
        ]}
      />

      <div className="content-grid">
        <SectionCard eyebrow="Dumpster catalog" title="Configured sizes for this tenant">
          <SizeComparisonGrid tenant={tenant} />
        </SectionCard>

        <SectionCard eyebrow="Service rules" title="Trust builders for the customer-facing experience">
          <SummaryList items={tenant.serviceTerms} />
        </SectionCard>
      </div>

      <div className="content-grid">
        <SectionCard eyebrow="Recent jobs" title="Live booking examples">
          <div className="table-stack">
            {tenant.bookings.map((booking) => (
              <div key={booking.id} className="table-row">
                <div>
                  <strong>{booking.orderNumber}</strong>
                  <span>{sizeLabelFor(tenant, booking.sizeId)}</span>
                </div>
                <div>
                  <strong>{serviceAreaLabelFor(tenant, booking.serviceAreaId)}</strong>
                  <span>{booking.serviceAddress}</span>
                </div>
                <div className="table-actions">
                  <StatusBadge label={booking.status} />
                  <strong>{formatCurrency(booking.quoteTotal)}</strong>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Operational snapshot" title="Customer and routing confidence">
          <div className="summary-list compact">
            <div className="summary-row">
              <Truck size={16} />
              <span>Route-aware scheduling windows by service area</span>
            </div>
            <div className="summary-row">
              <MapPinned size={16} />
              <span>Address, site-photo, and placement notes collected at intake</span>
            </div>
            <div className="summary-row">
              <Clock3 size={16} />
              <span>Pickup, swap-out, and extension requests staged for office review</span>
            </div>
            <div className="summary-row">
              <ShieldCheck size={16} />
              <span>Office controls keep booking, routing, billing, and customer communication aligned</span>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="content-grid">
        <SectionCard eyebrow="Revenue by size" title="Basic reporting">
          <RevenueBars items={getRevenueBySize(tenant)} />
        </SectionCard>

        <SectionCard eyebrow="Top customers" title="High-value accounts">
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
                <Link href="/portal" className="button-ghost">
                  Portal <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </>
  );
}
