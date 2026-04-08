import Link from "next/link";
import { AlertTriangle, FileBarChart2, Truck } from "lucide-react";
import { ReportingWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getReportingWorkspaceData } from "@/lib/waste-operations";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await requireWasteAdminWorkspacePage("/reports");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const reporting = getReportingWorkspaceData(tenant);

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Reporting"
          title="The dashboards owners actually need to run a healthier roll-off operation."
          description="Revenue, utilization, on-time service, dry runs, repeat business, customer value, and profit warnings all belong in one reporting surface."
          actions={
            <>
              <Link href="/billing" className="button-primary">
                Open billing
              </Link>
              <Link href="/dispatch" className="button-secondary">
                Open dispatch
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <ReportingWorkspace metrics={reporting.metrics} highlights={reporting.highlights} />

        <SectionCard eyebrow="What good reporting changes" title="Move from hindsight to action">
          <div className="summary-list compact">
            <div className="summary-row">
              <FileBarChart2 size={16} />
              <span>Show revenue by zone and dumpster size so underperforming lanes are obvious.</span>
            </div>
            <div className="summary-row">
              <Truck size={16} />
              <span>Expose dry run and on-time metrics where dispatchers can act on them immediately.</span>
            </div>
            <div className="summary-row">
              <AlertTriangle size={16} />
              <span>Flag jobs with weak pricing or rising dump costs before they become normal.</span>
            </div>
          </div>
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
