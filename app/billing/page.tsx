import Link from "next/link";
import { CreditCard, FileBarChart2, ShieldCheck } from "lucide-react";
import { BillingWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getBillingWorkspaceData } from "@/lib/waste-operations";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const session = await requireWasteAdminWorkspacePage("/billing");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const billing = getBillingWorkspaceData(tenant);

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Billing and payments"
          title="Billing that works for homeowners, contractors, deposits, overages, and net terms."
          description="Invoices, receipts, stored payment methods, ACH, auto-charge logic, refunds, and accounting hooks are designed to fit the operational realities of roll-off work."
          actions={
            <>
              <Link href="/reports" className="button-primary">
                Open reporting
              </Link>
              <Link href="/platform-blueprint" className="button-secondary">
                Review API surface
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <BillingWorkspace metrics={billing.metrics} rows={billing.rows} />

        <SectionCard eyebrow="Collection strategy" title="Production billing expectations">
          <div className="summary-list compact">
            <div className="summary-row">
              <CreditCard size={16} />
              <span>Support checkout, invoice pay links, deposits, and post-completion overage collection from the same Stripe customer record.</span>
            </div>
            <div className="summary-row">
              <ShieldCheck size={16} />
              <span>Manual overrides and refund tools should always be permission-gated and logged.</span>
            </div>
            <div className="summary-row">
              <FileBarChart2 size={16} />
              <span>Billing events should feed margin reporting and customer lifetime value automatically.</span>
            </div>
          </div>
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
