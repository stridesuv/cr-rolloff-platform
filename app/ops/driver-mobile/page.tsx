import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, MapPinned, Truck } from "lucide-react";
import { LiveDriverWorkspace } from "@/components/waste/live-ops-workspaces";
import { DriverMobileWorkspace } from "@/components/waste/operations-suite";
import { OpsFooterBand, OpsHeader, PageHero, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getPrismaDriverBoardData } from "@/lib/waste-db";
import { requireWasteAdminRolePageAccess } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function OpsDriverMobilePage() {
  const session = await requireWasteAdminRolePageAccess("/ops/driver-mobile", [
    "COMPANY_ADMIN",
    "DISPATCHER",
    "OFFICE_STAFF",
    "DRIVER",
  ]);
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const driverBoard = await getPrismaDriverBoardData(session.tenantSlug, {
    userId: session.userId,
    role: session.role,
  }).catch(() => null);

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Driver queue"
          title="Field updates and dispatch instructions in a dedicated driver workspace."
          description="The driver side stays separate from public booking, while still reading the same order records and latest office notes."
          actions={
            <>
              <Link href="/ops/dispatch" className="button-primary">
                Open dispatch board
              </Link>
              <Link href="/ops/orders" className="button-secondary">
                Orders workspace
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        {driverBoard ? <LiveDriverWorkspace tenantSlug={tenant.slug} data={driverBoard} /> : <DriverMobileWorkspace />}

        <SectionCard eyebrow="Field-ready controls" title="Designed to reduce mistakes in the truck">
          <div className="summary-list compact">
            <div className="summary-row">
              <Truck size={16} />
              <span>Large buttons for arrive, delivered, pickup complete, relocate, and failed attempt.</span>
            </div>
            <div className="summary-row">
              <Camera size={16} />
              <span>Before, after, pickup, and exception photos all tie back to the same order timeline.</span>
            </div>
            <div className="summary-row">
              <MapPinned size={16} />
              <span>Tap-to-navigate and tap-to-call flows cut context switching in the field.</span>
            </div>
          </div>
        </SectionCard>
      </div>
      <OpsFooterBand />
    </main>
  );
}
