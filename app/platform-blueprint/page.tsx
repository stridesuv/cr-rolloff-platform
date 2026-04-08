import Link from "next/link";
import { BlueprintWorkspace } from "@/components/waste/operations-suite";
import { FooterBand, PageHero, PlatformHeader, TenantQuickFacts } from "@/components/waste/platform-ui";
import { listPublicTenantsStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export default async function PlatformBlueprintPage() {
  const tenant = (await listPublicTenantsStore())[0];

  if (!tenant) {
    return null;
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Platform blueprint"
          title="Architecture, schema, flows, permissions, and launch planning for a production roll-off platform."
          description="This blueprint packages the app architecture, database direction, role model, API surface, operational best practices, and MVP launch plan into one pitch-ready product view."
          actions={
            <>
              <Link href="/dispatch" className="button-primary">
                Open product modules
              </Link>
              <Link href="/book" className="button-secondary">
                Open customer booking
              </Link>
            </>
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <BlueprintWorkspace />
      </div>
      <FooterBand />
    </main>
  );
}
