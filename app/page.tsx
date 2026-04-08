import Link from "next/link";
import { Clock3, MapPinned, ShieldCheck, Truck } from "lucide-react";
import {
  FooterBand,
  MetricGrid,
  PageHero,
  PlatformHeader,
  SectionCard,
  SizeComparisonGrid,
  SummaryList,
  TenantQuickFacts,
} from "@/components/waste/platform-ui";
import { formatCurrency, getDashboardSnapshot, getRevenueBySize } from "@/lib/waste-platform";
import { listPublicTenantsStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const publicTenants = await listPublicTenantsStore();
  const tenant = publicTenants[0];

  if (!tenant) {
    return null;
  }

  const snapshot = getDashboardSnapshot(tenant);
  const revenueBySize = getRevenueBySize(tenant);
  const maxRevenue = Math.max(...revenueBySize.map((item) => item.total), 1);

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="C&R Container Services"
          title="Book roll-off containers online and keep the office team synced in one system."
          description="Compare container sizes, choose dates, upload site details, and submit a booking request without phone-tag. The separate internal ops workspace handles dispatch, invoices, and live inventory for the office."
          actions={
            <>
              <Link href="/book" className="button-primary">
                Book a container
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
            { label: "Available containers", value: String(snapshot.availableContainers), tone: "success" },
            { label: "Active rentals", value: snapshot.metrics[1].value },
            { label: "Upcoming pickups", value: snapshot.metrics[2].value },
            { label: "Collected revenue", value: formatCurrency(snapshot.revenue), tone: "success" },
          ]}
        />

        <section className="content-grid">
          <SectionCard eyebrow="Compare containers" title="See every size with visual scale, specs, and best-fit use cases">
            <SizeComparisonGrid tenant={tenant} />
          </SectionCard>

          <SectionCard eyebrow="How booking works" title="What customers and the office team get">
            <SummaryList
              items={[
                "Choose the container size, service area, drop-off date, pickup date, material type, and placement in one flow.",
                "Upload a site photo so dispatch and drivers can verify access before the truck is sent out.",
                "Create the booking, customer record, and invoice draft right away so the office does not need to re-enter anything.",
                "Use the customer portal for self-service, while the internal ops workspace handles dispatch, invoice follow-up, and inventory changes.",
              ]}
            />
          </SectionCard>
        </section>

        <section className="content-grid">
          <SectionCard eyebrow="Operations" title="Booking app plus internal ops workspace">
            <div className="summary-list compact">
              <div className="summary-row">
                <Truck size={16} />
                <span>Inventory moves through available, reserved, delivered, pickup requested, in yard, and maintenance.</span>
              </div>
              <div className="summary-row">
                <MapPinned size={16} />
                <span>Service-area pricing and route windows stay attached to each job from the first request.</span>
              </div>
              <div className="summary-row">
                <Clock3 size={16} />
                <span>Customers can request pickups, swaps, and rental extensions without waiting for office hours.</span>
              </div>
              <div className="summary-row">
                <ShieldCheck size={16} />
                <span>Office staff can update booking status, invoice status, and container availability from one dashboard.</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="Quick links" title="Go straight to the right place">
            <div className="hero-actions">
              <Link href="/book" className="button-primary">
                Customer booking
              </Link>
              <Link href="/portal" className="button-ghost">
                Customer portal
              </Link>
              <Link href="/ops/login" className="button-ghost">
                Internal ops
              </Link>
            </div>
          </SectionCard>
        </section>

        <section className="content-grid">
          <SectionCard eyebrow="Revenue by size" title="Booked volume by container type">
            <div className="chart-stack">
              {revenueBySize.map((item) => (
                <div key={item.label} className="bar-row">
                  <div className="bar-label">
                    <span>{item.label}</span>
                    <strong>{formatCurrency(item.total)}</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(item.total / maxRevenue) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard eyebrow="Current status" title="Office snapshot">
            <SummaryList
              items={[
                `${snapshot.metrics[0].value} new requests are waiting for office review.`,
                `${snapshot.metrics[1].value} active rentals are currently out on site.`,
                `${snapshot.metrics[2].value} pickups are already queued for dispatch.`,
                `${snapshot.metrics[3].value} invoices still need payment follow-up.`,
              ]}
            />
          </SectionCard>
        </section>
      </div>
      <FooterBand />
    </main>
  );
}
