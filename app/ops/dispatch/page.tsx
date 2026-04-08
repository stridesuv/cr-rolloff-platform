import Link from "next/link";
import { CalendarDays, MapPinned, ShieldCheck } from "lucide-react";
import { LiveDispatchWorkspace } from "@/components/waste/live-ops-workspaces";
import { DispatchWorkspace } from "@/components/waste/operations-suite";
import { OpsFooterBand, OpsHeader, PageHero, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getDispatchWorkspaceData } from "@/lib/waste-operations";
import { getPrismaDispatchBoardData } from "@/lib/waste-db";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OpsDispatchPage() {
  const session = await requireWasteAdminWorkspacePage("/ops/dispatch");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const dispatch = await getPrismaDispatchBoardData(session.tenantSlug).catch(() => null);
  const fallbackDispatch = getDispatchWorkspaceData(tenant);

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Dispatch center"
          title="Board, lane assignments, and route sequencing without leaving internal ops."
          description="Dispatchers can assign jobs in seconds, spot urgent exceptions, and jump directly from a lane card into the full order workspace."
          actions={
            <>
              <Link href="/ops/orders" className="button-primary">
                Open order workspace
              </Link>
              <Link href="/ops/driver-mobile" className="button-secondary">
                Driver queue
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        {dispatch ? (
          <LiveDispatchWorkspace tenantSlug={tenant.slug} data={dispatch} />
        ) : (
          <DispatchWorkspace metrics={fallbackDispatch.metrics} columns={fallbackDispatch.columns} />
        )}

        <div className="ops-grid-3">
          <SectionCard eyebrow="Day and week view" title="Visual planning first">
            <div className="summary-list compact">
              <div className="summary-row">
                <CalendarDays size={16} />
                <span>Drag-and-drop assignments by day, lane, and driver.</span>
              </div>
              <div className="summary-row">
                <MapPinned size={16} />
                <span>Map and list modes share the same route state.</span>
              </div>
              <div className="summary-row">
                <ShieldCheck size={16} />
                <span>Manual pricing overrides and dispatch changes stay audited.</span>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
      <OpsFooterBand />
    </main>
  );
}
