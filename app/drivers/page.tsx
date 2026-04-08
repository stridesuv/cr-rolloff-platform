import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsEmptyState, OpsFilterBar, OpsPagination } from "@/components/waste/ops-pages";
import { FooterBand, PageHero, PlatformHeader, SectionCard, StatusBadge, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getDriversIndexData, pageHref, statusLabel } from "@/lib/ops-center";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function DriversPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const session = await requireWasteAdminWorkspacePage("/drivers");
  const tenant = await getTenantStore(session.tenantSlug);
  const params = await searchParams;

  if (!tenant) {
    notFound();
  }

  const data = getDriversIndexData(tenant, params);
  const currentParams = new URLSearchParams();

  if (params.search) {
    currentParams.set("search", params.search);
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Drivers"
          title="Who is on route, available, or waiting on the next assignment."
          description="This office view makes it easier to balance driver workload before the dispatch board gets overloaded."
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <OpsFilterBar>
          <label className="field">
            <span>Search drivers</span>
            <input name="search" defaultValue={params.search ?? ""} placeholder="Driver name or status" />
          </label>
          <div className="ops-filter-actions">
            <button type="submit" className="button-primary">
              Apply
            </button>
            <Link href="/drivers" className="button-secondary">
              Reset
            </Link>
          </div>
        </OpsFilterBar>

        <SectionCard eyebrow="Driver roster" title={`${data.pagination.total} driver records`}>
          <div className="table-stack">
            {data.pagination.items.length ? (
              data.pagination.items.map((driver) => (
                <div key={driver.id} className="table-row table-row-stacked">
                  <div>
                    <strong>{driver.name}</strong>
                    <span>{driver.lastActive}</span>
                  </div>
                  <div>
                    <strong>{driver.assignedJobs.length} assigned job{driver.assignedJobs.length === 1 ? "" : "s"}</strong>
                    <span>{driver.assignedJobs[0]?.orderNumber ?? "No active orders"}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <StatusBadge label={statusLabel(driver.status as never)} />
                    <Link href="/driver-mobile" className="button-link">
                      Open driver app
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <OpsEmptyState title="No drivers found" detail="Try a different search term." />
            )}
          </div>

          <OpsPagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            previousHref={data.pagination.page > 1 ? pageHref("/drivers", data.pagination.page - 1, currentParams) : null}
            nextHref={data.pagination.page < data.pagination.totalPages ? pageHref("/drivers", data.pagination.page + 1, currentParams) : null}
          />
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
