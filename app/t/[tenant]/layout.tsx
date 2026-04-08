import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FooterBand, TenantHeader, createTenantTheme } from "@/components/waste/platform-ui";
import { getTenantStore } from "@/lib/waste-store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string }>;
}): Promise<Metadata> {
  const { tenant: tenantSlug } = await params;
  const tenant = await getTenantStore(tenantSlug);

  if (!tenant) {
    return {};
  }

  return {
    title: tenant.companyName,
    description: tenant.heroSubtitle,
  };
}

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantSlug } = await params;
  const tenant = await getTenantStore(tenantSlug);

  if (!tenant) {
    notFound();
  }

  return (
    <main className="platform-root tenant-theme" style={createTenantTheme(tenant)}>
      <TenantHeader tenant={tenant} />
      <div className="page-frame page-stack">{children}</div>
      <FooterBand />
    </main>
  );
}
