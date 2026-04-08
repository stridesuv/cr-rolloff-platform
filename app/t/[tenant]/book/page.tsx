import Link from "next/link";
import { BadgeCheck, FileText, MapPinned } from "lucide-react";
import { BookingForm } from "@/components/waste/booking-form";
import { PageHero, RoleFeatureGrid, SectionCard, SummaryList } from "@/components/waste/platform-ui";
import { getTenantStore } from "@/lib/waste-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TenantBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ size?: string }>;
}) {
  const { tenant: tenantSlug } = await params;
  const { size } = await searchParams;
  const tenant = await getTenantStore(tenantSlug);

  if (!tenant) {
    notFound();
  }

  return (
    <>
      <PageHero
        eyebrow="Customer booking portal"
        title={`Book a ${tenant.shortName} container in minutes.`}
        description="This intake experience is designed to feel quick and legible on desktop or mobile: pick a size, set dates, confirm the address, upload a photo, and review pricing in one pass."
        actions={
          <>
            <Link href="/portal" className="button-secondary">
              Open customer portal
            </Link>
            <Link href="/ops/login" className="button-ghost">
              Internal ops login
            </Link>
          </>
        }
      />

      <BookingForm tenant={tenant} initialSizeId={size} />

      <SectionCard eyebrow="Made for everyone" title="Who this workflow supports out of the box">
        <RoleFeatureGrid />
      </SectionCard>

      <div className="content-grid">
        <SectionCard eyebrow="After submission" title="What the real workflow would trigger">
          <SummaryList
            items={[
              "Create booking and customer records instantly.",
              "Store uploaded site photos and attach them to the job.",
              "Save notification preferences and contact history for future updates.",
              "Create invoice drafts immediately, with online payment available from the customer portal.",
            ]}
          />
        </SectionCard>

        <SectionCard eyebrow="Prepared for scale" title="Hooks already accounted for">
          <div className="summary-list compact">
            <div className="summary-row">
              <BadgeCheck size={16} />
              <span>Pricing rules, service areas, and operational controls built into the booking flow</span>
            </div>
            <div className="summary-row">
              <MapPinned size={16} />
              <span>Address and service area normalization for future map / dispatch tools</span>
            </div>
            <div className="summary-row">
              <FileText size={16} />
              <span>Terms, disclaimers, and message templates controlled from the internal ops side</span>
            </div>
            <div className="summary-row">
              <BadgeCheck size={16} />
              <span>Operational intake fields for dispatch, billing, customers, and drivers in a single request</span>
            </div>
          </div>
        </SectionCard>
      </div>
    </>
  );
}
