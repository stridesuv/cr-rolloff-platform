import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, MessageSquare, Users } from "lucide-react";
import { CrmWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function CrmPage() {
  const session = await requireWasteAdminWorkspacePage("/crm");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="CRM and quotes"
          title="Customers, contractors, leads, quotes, and agreements in one back-office workspace."
          description="This module is built to reduce repeat data entry and keep sales, service, and billing teams aligned around the same customer and jobsite context."
          actions={
            <>
              <Link href="/contractors" className="button-primary">
                Open contractor dashboard
              </Link>
              <Link href="/billing" className="button-secondary">
                Open billing
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <CrmWorkspace />

        <SectionCard eyebrow="Why this matters" title="Reduce manual follow-up and quote drift">
          <div className="summary-list compact">
            <div className="summary-row">
              <Users size={16} />
              <span>Homeowners and contractors share one CRM backbone with audience-specific UX on top.</span>
            </div>
            <div className="summary-row">
              <Building2 size={16} />
              <span>Contractor pricing, team members, and jobsites stay attached to the account instead of scattered notes.</span>
            </div>
            <div className="summary-row">
              <MessageSquare size={16} />
              <span>Support, quote follow-up, and payment recovery all benefit from one timeline.</span>
            </div>
          </div>
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
