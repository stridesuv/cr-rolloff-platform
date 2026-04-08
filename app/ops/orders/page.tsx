import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsEmptyState, OpsFilterBar, OpsPagination } from "@/components/waste/ops-pages";
import { OpsFooterBand, OpsHeader, PageHero, SectionCard, StatusBadge, TenantQuickFacts } from "@/components/waste/platform-ui";
import { formatCurrency, formatDate, getOrdersIndexData, pageHref, statusLabel } from "@/lib/ops-center";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function OpsOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    page?: string;
    status?: string;
    payment?: string;
    serviceType?: string;
    driver?: string;
  }>;
}) {
  const session = await requireWasteAdminWorkspacePage("/ops/orders");
  const tenant = await getTenantStore(session.tenantSlug);
  const params = await searchParams;

  if (!tenant) {
    notFound();
  }

  const data = getOrdersIndexData(tenant, params);
  const currentParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value && key !== "page") {
      currentParams.set(key, value);
    }
  }

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Orders"
          title="Every booking, now living inside the internal ops workspace."
          description="Search by status, payment, driver, or service type, then open the order workspace to send instructions, offers, and invoices."
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <OpsFilterBar>
          <label className="field">
            <span>Search orders</span>
            <input name="search" defaultValue={params.search ?? ""} placeholder="Order number, customer, driver, or address" />
          </label>
          <label className="field">
            <span>Status</span>
            <select name="status" defaultValue={params.status ?? "ALL"}>
              {data.statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "ALL" ? "All statuses" : statusLabel(status as never)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Payment</span>
            <select name="payment" defaultValue={params.payment ?? "ALL"}>
              {data.paymentStates.map((status) => (
                <option key={status} value={status}>
                  {status === "ALL" ? "All payment states" : statusLabel(status as never)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Service type</span>
            <select name="serviceType" defaultValue={params.serviceType ?? "ALL"}>
              {data.serviceTypes.map((type) => (
                <option key={type} value={type}>
                  {type === "ALL" ? "All service types" : type}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Driver</span>
            <select name="driver" defaultValue={params.driver ?? "ALL"}>
              {data.drivers.map((driver) => (
                <option key={driver} value={driver}>
                  {driver === "ALL" ? "All drivers" : driver}
                </option>
              ))}
            </select>
          </label>
          <div className="ops-filter-actions">
            <button type="submit" className="button-primary">
              Apply
            </button>
            <Link href="/ops/orders" className="button-secondary">
              Reset
            </Link>
          </div>
        </OpsFilterBar>

        <SectionCard eyebrow="Order table" title={`${data.pagination.total} orders`}>
          <div className="table-stack">
            {data.pagination.items.length ? (
              data.pagination.items.map((order) => (
                <Link key={order.id} href={`/ops/orders/${order.id}`} className="table-row table-link-row">
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <span>{order.customerName}</span>
                  </div>
                  <div>
                    <strong>{order.sizeLabel}</strong>
                    <span>{order.serviceTypeLabel} • {order.areaLabel}</span>
                  </div>
                  <div>
                    <strong>{formatDate(order.dropoffDate)}</strong>
                    <span>{order.driverName ?? "Driver pending"}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <StatusBadge label={statusLabel(order.status)} />
                    <span>{statusLabel(order.paymentState as never)}</span>
                    <strong>{formatCurrency(order.quoteTotal)}</strong>
                  </div>
                </Link>
              ))
            ) : (
              <OpsEmptyState title="No orders match these filters" detail="Try a broader search or clear one of the filters." />
            )}
          </div>

          <OpsPagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            previousHref={data.pagination.page > 1 ? pageHref("/ops/orders", data.pagination.page - 1, currentParams) : null}
            nextHref={data.pagination.page < data.pagination.totalPages ? pageHref("/ops/orders", data.pagination.page + 1, currentParams) : null}
          />
        </SectionCard>
      </div>
      <OpsFooterBand />
    </main>
  );
}
