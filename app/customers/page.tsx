import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsEmptyState, OpsFilterBar, OpsPagination } from "@/components/waste/ops-pages";
import { FooterBand, PageHero, PlatformHeader, SectionCard, TenantQuickFacts } from "@/components/waste/platform-ui";
import { formatCurrency, getCustomersIndexData, pageHref } from "@/lib/ops-center";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const session = await requireWasteAdminWorkspacePage("/customers");
  const tenant = await getTenantStore(session.tenantSlug);
  const params = await searchParams;

  if (!tenant) {
    notFound();
  }

  const data = getCustomersIndexData(tenant, params);
  const currentParams = new URLSearchParams();

  if (params.search) {
    currentParams.set("search", params.search);
  }

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Customer CRM"
          title="Customers, contacts, balances, and service history."
          description="Search homeowners and contractor accounts quickly, then jump into their service locations, open invoices, and previous orders."
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <OpsFilterBar>
          <label className="field">
            <span>Search customers</span>
            <input name="search" defaultValue={params.search ?? ""} placeholder="Name, company, email, or phone" />
          </label>
          <div className="ops-filter-actions">
            <button type="submit" className="button-primary">
              Apply
            </button>
            <Link href="/customers" className="button-secondary">
              Reset
            </Link>
          </div>
        </OpsFilterBar>

        <SectionCard eyebrow="Customer list" title={`${data.pagination.total} customer records`}>
          <div className="table-stack">
            {data.pagination.items.length ? (
              data.pagination.items.map((customer) => (
                <Link key={customer.id} href={`/customers/${customer.id}`} className="table-row table-link-row">
                  <div>
                    <strong>{customer.company ?? customer.name}</strong>
                    <span>{customer.email}</span>
                  </div>
                  <div>
                    <strong>{customer.phone}</strong>
                    <span>{customer.activeRentals} active rentals</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <strong>{formatCurrency(customer.outstandingBalance)}</strong>
                    <span>{customer.lastOrderDate ? `Last order ${customer.lastOrderDate.slice(0, 10)}` : "No orders yet"}</span>
                  </div>
                </Link>
              ))
            ) : (
              <OpsEmptyState title="No customers found" detail="Adjust the search and try again." />
            )}
          </div>

          <OpsPagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            previousHref={data.pagination.page > 1 ? pageHref("/customers", data.pagination.page - 1, currentParams) : null}
            nextHref={
              data.pagination.page < data.pagination.totalPages
                ? pageHref("/customers", data.pagination.page + 1, currentParams)
                : null
            }
          />
        </SectionCard>
      </div>
      <FooterBand />
    </main>
  );
}
