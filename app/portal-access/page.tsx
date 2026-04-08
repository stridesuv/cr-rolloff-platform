import { FooterBand, PageHero, PlatformHeader, SectionCard, SummaryList } from "@/components/waste/platform-ui";
import { PortalAccessForm } from "@/components/waste/access-forms";
import { getTenantStore } from "@/lib/waste-store";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function PortalAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; order?: string; next?: string }>;
}) {
  const tenant = await getTenantStore("cr-waste");
  const { email, order, next } = await searchParams;

  if (!tenant) {
    return null;
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Customer portal access"
          title="Open your C&R rental details without calling the office."
          description="Use the same email address and order number from your booking confirmation to view status, request pickup, extend a rental, or review invoice updates."
        />

        <div className="content-grid">
          <PortalAccessForm
            tenantSlug={tenant.slug}
            initialEmail={email}
            initialOrderNumber={order}
            nextPath={next}
            useSupabaseAuth={hasSupabaseEnv()}
          />

          <SectionCard eyebrow="What you can do" title="Customer self-service in one place">
            <SummaryList
              items={[
                "View active rentals, delivery and pickup dates, and container details.",
                "Request pickup or swap-out without waiting for office hours.",
                "Add rental days and see the invoice update inside the same portal.",
                "Keep the office, driver, and billing view aligned to the same booking record.",
              ]}
            />
          </SectionCard>
        </div>
      </div>
      <FooterBand />
    </main>
  );
}
