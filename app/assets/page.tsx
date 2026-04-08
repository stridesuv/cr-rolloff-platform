import Link from "next/link";
import { Boxes, ScanLine, Wrench } from "lucide-react";
import { AssetTrackingWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getAssetWorkspaceData } from "@/lib/waste-operations";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AssetsPage() {
  const session = await requireWasteAdminWorkspacePage("/assets");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const assets = getAssetWorkspaceData(tenant);

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Asset tracking"
          title="Track every dumpster like an operating asset, not a loose spreadsheet row."
          description="Statuses, jobsite history, yard visibility, maintenance, and missing asset alerts all live in one surface so teams know where containers are and what they should do next."
          actions={
            <>
              <Link href="/dispatch" className="button-primary">
                Open dispatch
              </Link>
              <Link href="/platform-blueprint" className="button-secondary">
                See schema
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <AssetTrackingWorkspace metrics={assets.metrics} rows={assets.rows} />

        <div className="ops-grid-3">
          <SectionCard eyebrow="Tracking stack" title="Operational coverage">
            <div className="summary-list compact">
              <div className="summary-row">
                <Boxes size={16} />
                <span>Status history for in yard, delivered, pickup scheduled, at dump, maintenance, and missing.</span>
              </div>
              <div className="summary-row">
                <ScanLine size={16} />
                <span>Optional QR support for yard scans and field validation.</span>
              </div>
              <div className="summary-row">
                <Wrench size={16} />
                <span>Maintenance history and utilization metrics prevent silent asset downtime.</span>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
      <FooterBand />
    </main>
  );
}
