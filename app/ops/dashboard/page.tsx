import Link from "next/link";
import { notFound } from "next/navigation";
import { Boxes, FileText, ReceiptText, Route, Users } from "lucide-react";
import { OpsPageActions } from "@/components/waste/ops-pages";
import { OpsFooterBand, OpsHeader, MetricGrid, PageHero, SectionCard, StatusBadge, TenantQuickFacts } from "@/components/waste/platform-ui";
import { getDashboardCenterData } from "@/lib/ops-center";
import { getPrismaDashboardData } from "@/lib/waste-db";
import { getTenantStore } from "@/lib/waste-store";
import { requireWasteAdminWorkspacePage } from "@/lib/waste-session";

export const dynamic = "force-dynamic";

type DashboardActivityItem = {
  id: string;
  at: string;
  title: string;
  detail: string;
  href: string;
};

type DashboardAttentionQueue = {
  title: string;
  empty: string;
  items: Array<{
    id: string;
    title: string;
    detail: string;
    href: string;
    tone?: "danger" | "success" | "default";
  }>;
};

export default async function OpsDashboardPage() {
  const session = await requireWasteAdminWorkspacePage("/ops/dashboard");
  const tenant = await getTenantStore(session.tenantSlug);

  if (!tenant) {
    notFound();
  }

  const fallback = getDashboardCenterData(tenant);
  const dashboard =
    (await getPrismaDashboardData(session.tenantSlug).catch(() => null)) ?? {
      metrics: fallback.metrics,
      revenueSummary: {
        openRevenue: fallback.revenueSummary.openRevenue,
        paidRevenue: fallback.revenueSummary.paidRevenue,
      },
      activity: fallback.activity as DashboardActivityItem[],
      attention: [] as DashboardAttentionQueue[],
    };

  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Operations dashboard"
          title="One internal workspace for dispatch, billing, drivers, and order control."
          description="This is the office-side product: today’s jobs, recent activity, unpaid invoices, and the fastest next actions all in one place."
          actions={
            <OpsPageActions
              actions={[
                { label: "Orders", href: "/ops/orders" },
                { label: "Dispatch", href: "/ops/dispatch", tone: "secondary" },
                { label: "Invoices", href: "/ops/invoices", tone: "secondary" },
              ]}
            />
          }
          aside={<TenantQuickFacts tenant={tenant} />}
        />

        <MetricGrid items={dashboard.metrics} />

        <div className="content-grid">
          <SectionCard eyebrow="Recent activity" title="What changed most recently">
            <div className="table-stack">
              {dashboard.activity.map((item: DashboardActivityItem) => (
                <Link
                  key={item.id}
                  href={item.href.startsWith("/orders/") ? item.href.replace("/orders/", "/ops/orders/") : item.href.replace("/invoices", "/ops/invoices")}
                  className="table-row table-link-row"
                >
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </div>
                  <div className="table-actions table-actions-column">
                    <strong>{item.at.slice(0, 10)}</strong>
                    <span>Open</span>
                  </div>
                </Link>
              ))}
            </div>
          </SectionCard>

          <SectionCard eyebrow="Revenue snapshot" title="Open versus collected">
            <div className="ops-kpi-panel">
              <div className="card nested-card">
                <ReceiptText size={18} />
                <strong>{dashboard.revenueSummary.openRevenue}</strong>
                <span>Open receivables</span>
              </div>
              <div className="card nested-card">
                <FileText size={18} />
                <strong>{dashboard.revenueSummary.paidRevenue}</strong>
                <span>Collected revenue</span>
              </div>
            </div>
          </SectionCard>
        </div>

        <SectionCard eyebrow="Attention center" title="What needs office action right now">
          <div className="ops-grid-3">
            {dashboard.attention.map((queue: DashboardAttentionQueue) => (
              <div key={queue.title} className="card nested-card">
                <div className="section-header">
                  <div>
                    <div className="mini-eyebrow">{queue.title}</div>
                    <h3>{queue.items.length ? `${queue.items.length} items` : "Clear"}</h3>
                  </div>
                </div>
                <div className="summary-list compact">
                  {queue.items.length ? (
                    queue.items.map((item) => (
                      <Link key={item.id} href={item.href} className="summary-row summary-row-stacked ops-summary-link">
                        <div>
                          <strong>{item.title}</strong>
                          <span>{item.detail}</span>
                        </div>
                        <StatusBadge label={item.tone === "danger" ? "Action" : item.tone === "success" ? "Ready" : "Review"} />
                      </Link>
                    ))
                  ) : (
                    <span>{queue.empty}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Quick actions" title="Move through the day faster">
          <div className="ops-grid-3">
            <Link href="/ops/orders" className="card nested-card ops-link-card">
              <Users size={18} />
              <strong>Customer orders</strong>
              <span>Jump straight into live customer jobs and open the right order workspace.</span>
            </Link>
            <Link href="/ops/orders" className="card nested-card ops-link-card">
              <FileText size={18} />
              <strong>Orders</strong>
              <span>Review incoming booking requests and move live jobs forward.</span>
            </Link>
            <Link href="/ops/dispatch" className="card nested-card ops-link-card">
              <Route size={18} />
              <strong>Assign dispatch</strong>
              <span>Move unassigned orders onto today’s route lanes.</span>
            </Link>
            <Link href="/ops/invoices" className="card nested-card ops-link-card">
              <ReceiptText size={18} />
              <strong>Invoices</strong>
              <span>Create or follow up on receivables from completed work.</span>
            </Link>
            <Link href="/ops/driver-mobile" className="card nested-card ops-link-card">
              <Boxes size={18} />
              <strong>Driver queue</strong>
              <span>See what drivers are working from and how office notes appear in the field.</span>
            </Link>
          </div>
        </SectionCard>
      </div>
      <OpsFooterBand />
    </main>
  );
}
