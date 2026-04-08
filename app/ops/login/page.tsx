import { OpsFooterBand, OpsHeader, PageHero, SectionCard, SummaryList } from "@/components/waste/platform-ui";
import { AdminAccessForm } from "@/components/waste/access-forms";
import { getTenantStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function OpsLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const tenant = await getTenantStore("cr-waste");
  const { email, next } = await searchParams;

  if (!tenant) {
    return null;
  }

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Operations access"
          title="Sign in to dispatch, drivers, billing, and internal order control."
          description="The internal ops workspace is separate from public booking so office users can manage live work without cluttering the customer experience."
        />

        <div className="content-grid">
          <AdminAccessForm tenantSlug={tenant.slug} initialEmail={email} nextPath={next ?? "/ops/dashboard"} />

          <SectionCard eyebrow="Ops workspace" title="What lives inside internal operations">
            <SummaryList
              items={[
                "Shared order timeline for admin, dispatch, and driver communication.",
                "Dispatch board and driver queue reading from the same live bookings.",
                "Invoice sends, customer updates, and custom offers from the order workspace.",
                "Internal changes stay out of the public booking flow while remaining synced to customers.",
              ]}
            />
          </SectionCard>
        </div>
      </div>
      <OpsFooterBand />
    </main>
  );
}
