import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsEmptyState, OpsFilterBar, OpsPagination } from "@/components/waste/ops-pages";
import { OpsFooterBand, OpsHeader, PageHero, SectionCard, StatusBadge, TenantQuickFacts } from "@/components/waste/platform-ui";
import { formatCurrency, formatDate, getInvoicesIndexData, pageHref, statusLabel } from "@/lib/ops-center";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function OpsInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string; status?: string }>;
}) {
  const session = await requireWasteAdminWorkspacePage("/ops/invoices");
  const tenant = await getTenantStore(session.tenantSlug);
  const params = await searchParams;

  if (!tenant) {
    notFound();
  }

  const data = getInvoicesIndexData(tenant, params);
  const currentParams = new URLSearchParams();

  if (params.search) {
    currentParams.set("search", params.search);
  }

  if (params.status) {
    currentParams.set("status", params.status);
  }

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Invoices"
          title="Billing queue and send history inside the ops workspace."
          description="Track draft, sent, paid, and past-due invoices without leaving internal operations."
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <OpsFilterBar>
          <label className="field">
            <span>Search invoices</span>
            <input name="search" defaultValue={params.search ?? ""} placeholder="Invoice number, order, or customer" />
          </label>
          <label className="field">
            <span>Status</span>
            <select name="status" defaultValue={params.status ?? "ALL"}>
              {data.statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "ALL" ? "All invoice states" : statusLabel(status as never)}
                </option>
              ))}
            </select>
          </label>
          <div className="ops-filter-actions">
            <button type="submit" className="button-primary">
              Apply
            </button>
            <Link href="/ops/invoices" className="button-secondary">
              Reset
            </Link>
          </div>
        </OpsFilterBar>

        <SectionCard eyebrow="Invoice list" title={`${data.pagination.total} invoices`}>
          <div className="table-stack">
            {data.pagination.items.length ? (
              data.pagination.items.map((invoice) => (
                <div key={invoice.id} className="table-row table-row-stacked">
                  <div>
                    <strong>{invoice.invoiceNumber}</strong>
                    <span>{invoice.customerName}</span>
                  </div>
                  <div>
                    <strong>{invoice.orderNumber}</strong>
                    <span>Due {formatDate(invoice.dueDate)}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <StatusBadge label={statusLabel(invoice.status)} />
                    <strong>{formatCurrency(invoice.amount)}</strong>
                  </div>
                </div>
              ))
            ) : (
              <OpsEmptyState title="No invoices found" detail="Adjust the search or status filter." />
            )}
          </div>

          <OpsPagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            previousHref={data.pagination.page > 1 ? pageHref("/ops/invoices", data.pagination.page - 1, currentParams) : null}
            nextHref={data.pagination.page < data.pagination.totalPages ? pageHref("/ops/invoices", data.pagination.page + 1, currentParams) : null}
          />
        </SectionCard>
      </div>
      <OpsFooterBand />
    </main>
  );
}
