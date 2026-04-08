import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, CalendarDays, Users } from "lucide-react";
import { ContractorWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function ContractorsPage() {
  const session = await requireWasteAdminWorkspacePage("/contractors");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Contractor dashboard"
          title="A multi-site account experience that contractors actually want to use."
          description="Contractor teams can manage multiple jobsites, team members, pricing profiles, invoices, and rebook flows without calling dispatch for every change."
          actions={
            <>
              <Link href="/crm" className="button-primary">
                Open CRM
              </Link>
              <Link href="/book" className="button-secondary">
                Open booking flow
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <ContractorWorkspace />

        <SectionCard eyebrow="Why contractors stay" title="Practical account-management wins">
          <div className="summary-list compact">
            <div className="summary-row">
              <Building2 size={16} />
              <span>Account managers can view every active rental across all sites from one dashboard.</span>
            </div>
            <div className="summary-row">
              <Users size={16} />
              <span>Team members can be scoped to jobsites without exposing billing or pricing controls they do not need.</span>
            </div>
            <div className="summary-row">
              <CalendarDays size={16} />
              <span>Rebooking and pickup requests should be faster than a phone call for repeat contractor work.</span>
            </div>
          </div>
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
