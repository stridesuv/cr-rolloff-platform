import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderCommandCenter } from "@/components/waste/order-command-center";
import { OpsFooterBand, OpsHeader, PageHero, SectionCard, StatusBadge } from "@/components/waste/platform-ui";
import { formatCurrency, formatDate, getOrderDetailData, statusLabel } from "@/lib/ops-center";
import { getPrismaOrderWorkspaceDetail } from "@/lib/waste-db";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

export default async function OpsOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireWasteAdminWorkspacePage("/ops/orders");
  const tenant = await getTenantStore(session.tenantSlug);
  const { id } = await params;

  if (!tenant) {
    notFound();
  }

  const detail = getOrderDetailData(tenant, id);
  const workspace = await getPrismaOrderWorkspaceDetail(session.tenantSlug, id).catch(() => null);

  if (!detail) {
    notFound();
  }

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Order workspace"
          title={detail.booking.orderNumber}
          description={`${detail.customerName} • ${detail.serviceTypeLabel} • ${detail.sizeLabel} • ${detail.booking.serviceAddress}`}
          actions={
            <div className="hero-actions">
              <Link href="/ops/orders" className="button-secondary">
                Back to orders
              </Link>
              <Link href="/ops/dispatch" className="button-primary">
                Open dispatch
              </Link>
            </div>
          }
        />

        <div className="content-grid">
          <SectionCard eyebrow="Operational detail" title="Current order state">
            <div className="summary-list compact">
              <div className="summary-row">
                <span>Status</span>
                <StatusBadge label={statusLabel(detail.booking.status)} />
              </div>
              <div className="summary-row">
                <span>Payment state</span>
                <strong>{statusLabel((detail.invoice?.status ?? detail.booking.invoiceStatus) as never)}</strong>
              </div>
              <div className="summary-row">
                <span>Drop-off</span>
                <strong>{formatDate(detail.booking.dropoffDate)}</strong>
              </div>
              <div className="summary-row">
                <span>Pickup</span>
                <strong>{formatDate(detail.booking.pickupDate)}</strong>
              </div>
              <div className="summary-row">
                <span>Assigned driver</span>
                <strong>{workspace?.driverName ?? detail.booking.driverName ?? "Unassigned"}</strong>
              </div>
              <div className="summary-row">
                <span>Assigned truck</span>
                <strong>{workspace?.truckName ?? "Truck pending"}</strong>
              </div>
              {workspace?.contractorName ? (
                <div className="summary-row">
                  <span>Contractor account</span>
                  <strong>{workspace.contractorName}</strong>
                </div>
              ) : null}
              <div className="summary-row">
                <span>Quoted total</span>
                <strong>{formatCurrency(detail.booking.quoteTotal)}</strong>
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="Timeline" title="History and milestones">
            <div className="table-stack">
              {detail.timeline.map((event) => (
                <div key={`${event.title}-${event.when}`} className="table-row">
                  <div>
                    <strong>{event.title}</strong>
                    <span>{event.detail}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <span>{event.when}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {workspace?.attentionFlags.length ? (
          <SectionCard eyebrow="Attention flags" title="What operations should see immediately">
            <div className="ops-chip-row">
              {workspace.attentionFlags.map((flag) => (
                <span key={flag} className="ops-chip ops-chip-warning">
                  {flag}
                </span>
              ))}
            </div>
          </SectionCard>
        ) : null}

        <div className="content-grid">
          <SectionCard eyebrow="Site detail" title="Placement and dispatch notes">
            <div className="summary-list compact">
              <div className="summary-row">
                <span>Material</span>
                <strong>{detail.booking.materialType}</strong>
              </div>
              <div className="summary-row">
                <span>Property type</span>
                <strong>{detail.booking.propertyType ?? "Not specified"}</strong>
              </div>
              <div className="summary-row">
                <span>Placement</span>
                <strong>{detail.booking.placement ?? "Standard driveway placement"}</strong>
              </div>
              <div className="summary-row">
                <span>Instructions</span>
                <strong>{detail.booking.notes ?? "No extra notes on file."}</strong>
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="Billing" title="Invoice linkage">
            {detail.invoice ? (
              <div className="summary-list compact">
                <div className="summary-row">
                  <span>Invoice</span>
                  <strong>{detail.invoice.invoiceNumber}</strong>
                </div>
                <div className="summary-row">
                  <span>Due date</span>
                  <strong>{formatDate(detail.invoice.dueDate)}</strong>
                </div>
                <div className="summary-row">
                  <span>Status</span>
                  <StatusBadge label={statusLabel(detail.invoice.status)} />
                </div>
                <div className="summary-row">
                  <span>Amount</span>
                  <strong>{formatCurrency(detail.invoice.amount)}</strong>
                </div>
              </div>
            ) : (
              <div className="inline-note">
                <strong>No invoice linked yet</strong>
                <span>Create and send one from the commercial actions panel below.</span>
              </div>
            )}
          </SectionCard>
        </div>

        {workspace ? (
          <OrderCommandCenter
            key={`${workspace.id}-${workspace.assignedDriverId ?? "none"}-${workspace.assignedTruckId ?? "none"}-${workspace.status}`}
            tenantSlug={tenant.slug}
            detail={workspace}
          />
        ) : null}
      </div>
      <OpsFooterBand />
    </main>
  );
}
