import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPinned, ShieldCheck } from "lucide-react";
import { SettingsWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";
import { getTenantStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireWasteAdminWorkspacePage("/settings");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Settings and pricing"
          title="Pricing rules, zones, permissions, and permit prompts tuned for the way roll-off companies actually operate."
          description="The settings layer is where the pricing engine, service validation, user controls, and municipal guidance all stay manageable as the business grows."
          actions={
            <>
              <Link href="/platform-blueprint" className="button-primary">
                Review blueprint
              </Link>
              <Link href="/admin-portal" className="button-secondary">
                Open admin portal
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <SettingsWorkspace />

        <SectionCard eyebrow="Guardrails" title="Why settings quality matters">
          <div className="summary-list compact">
            <div className="summary-row">
              <MapPinned size={16} />
              <span>Bad service-zone configuration creates quote errors, dispatch confusion, and avoidable phone calls.</span>
            </div>
            <div className="summary-row">
              <CalendarDays size={16} />
              <span>Waitlist and date-capacity rules should be explicit so the booking flow never overpromises.</span>
            </div>
            <div className="summary-row">
              <ShieldCheck size={16} />
              <span>Pricing overrides, refunds, and contractor custom pricing need permissions and audit trails by default.</span>
            </div>
          </div>
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
