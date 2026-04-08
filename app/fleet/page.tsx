import Link from "next/link";
import { notFound } from "next/navigation";
import { AssetTrackingWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, MetricGrid, PageHero, PlatformHeader, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getAssetWorkspaceData } from "@/lib/waste-operations";
import { getFleetOverviewData } from "@/lib/ops-center";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  const session = await requireWasteAdminWorkspacePage("/fleet");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const assets = getAssetWorkspaceData(tenant);
  const overview = getFleetOverviewData(tenant);

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Fleet and containers"
          title="Container visibility for dispatch, service, and yard operations."
          description="See which boxes are in the yard, out on rent, under maintenance, or waiting on pickup before you commit the next route."
          actions={
            <div className="hero-actions">
              <Link href="/dispatch" className="button-primary">
                Open dispatch
              </Link>
              <Link href="/drivers" className="button-secondary">
                View drivers
              </Link>
            </div>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <MetricGrid items={overview.metrics} />
        <AssetTrackingWorkspace metrics={assets.metrics} rows={assets.rows} />
      </div>
      <FooterBand />
    </main>
  );
}
