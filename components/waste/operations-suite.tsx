"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  FileBarChart2,
  MapPinned,
  Truck,
  Users,
} from "lucide-react";
import { MetricGrid, SectionCard, StatusBadge, SummaryList } from "@/components/waste/platform-ui";
import {
  apiDomains,
  assetMetrics,
  assetRows,
  billingMetrics,
  billingRows,
  contractorMetrics,
  contractorSites,
  crmMetrics,
  dispatchColumns,
  dispatchMetrics,
  dispatcherWorkloadTips,
  driverMetrics,
  driverStops,
  easeOfUseTips,
  folderStructureBlueprint,
  launchChecklist,
  leadRows,
  permissionsMatrix,
  platformModules,
  premiumUpsells,
  reducePhoneCallTips,
  reportHighlights,
  reportingMetrics,
  routeSuggestions,
  settingsGroups,
  userFlows,
  wireframePages,
  architectureLayers,
} from "@/lib/rolloff-suite";

type MetricItem = {
  label: string;
  value: string;
  tone?: "danger" | "success" | "default";
};

type DispatchColumn = {
  title: string;
  tone: string;
  jobs: Array<{
    orderNumber: string;
    label: string;
    customer: string;
    address: string;
    eta: string;
    notes: string;
  }>;
};

type AssetRow = {
  assetId: string;
  size: string;
  location: string;
  history: string;
  status: string;
  utilization: string;
};

type BillingRow = {
  invoice: string;
  customer: string;
  amount: string;
  method: string;
  status: string;
  action: string;
};

export function ModuleLinkGrid() {
  return (
    <div className="ops-grid-3">
      {platformModules.map((module) => (
        <Link key={module.href} href={module.href} className="card nested-card ops-link-card">
          <strong>{module.title}</strong>
          <span>{module.summary}</span>
          <div className="size-card-action">
            <span>Open module</span>
            <ArrowRight size={16} />
          </div>
        </Link>
      ))}
    </div>
  );
}

export function DispatchWorkspace({
  metrics = dispatchMetrics,
  columns = dispatchColumns,
}: {
  metrics?: MetricItem[];
  columns?: DispatchColumn[];
}) {
  return (
    <>
      <MetricGrid items={metrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Board view" title="Drag-and-drop dispatch lanes">
          <div className="kanban-board">
            {columns.map((column) => (
              <div key={column.title} className="kanban-column">
                <div className="kanban-column-header">
                  <strong>{column.title}</strong>
                  <StatusBadge label={column.tone === "danger" ? "Attention" : column.tone === "success" ? "Moving" : "Queued"} />
                </div>
                <div className="kanban-stack">
                  {column.jobs.map((job) => (
                    <div key={job.orderNumber} className="card nested-card kanban-card">
                      <div className="kanban-ticket-top">
                        <strong>{job.orderNumber}</strong>
                        <span className="kanban-ticket-label">{job.label}</span>
                      </div>
                      <div className="kanban-ticket-body">
                        <div className="kanban-ticket-customer">{job.customer}</div>
                        <div className="summary-row kanban-ticket-address">
                          <MapPinned size={14} />
                          <span>{job.address}</span>
                        </div>
                      </div>
                      <div className="kanban-ticket-meta">
                        <div className="kanban-ticket-meta-item">
                          <span>Window</span>
                          <strong>{job.eta}</strong>
                        </div>
                      </div>
                      <div className="kanban-ticket-note">
                        <small>{job.notes}</small>
                      </div>
                      <div className="table-button-row">
                        <Link href="/ops/orders" className="button-secondary">
                          Open orders
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Dispatch guidance" title="What keeps the board operationally efficient">
          <SummaryList items={routeSuggestions} />
          <div className="summary-list compact">
            <div className="summary-row">
              <MapPinned size={16} />
              <span>Map mode, list mode, and calendar mode share the same assignment state.</span>
            </div>
            <div className="summary-row">
              <Truck size={16} />
              <span>Truck downtime blocks capacity automatically before dispatchers overbook a route.</span>
            </div>
            <div className="summary-row">
              <AlertTriangle size={16} />
              <span>Urgent jobs, failed attempts, and low-margin stops stay in dedicated exception queues.</span>
            </div>
          </div>
        </SectionCard>
      </div>
    </>
  );
}

export function DriverMobileWorkspace() {
  return (
    <>
      <MetricGrid items={driverMetrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Driver mobile" title="Touch-first route queue">
          <div className="driver-mobile-shell">
            {driverStops.map((stop) => (
              <div key={stop.stop} className="card nested-card route-stop-card">
                <div className="route-stop-top">
                  <div>
                    <strong>Stop {stop.stop}</strong>
                    <span>{stop.title}</span>
                  </div>
                  <StatusBadge label={stop.status} />
                </div>
                <div className="summary-list compact">
                  <div className="summary-row">
                    <Users size={16} />
                    <span>{stop.customer}</span>
                  </div>
                  <div className="summary-row">
                    <MapPinned size={16} />
                    <span>{stop.address}</span>
                  </div>
                </div>
                <div className="tag-grid">
                  {stop.actions.map((action) => (
                    <span key={action} className="status-badge">
                      {action}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Proof of service" title="Driver workflow features">
          <SummaryList
            items={[
              "One-tap arrival, delivered, pickup complete, and failed attempt states.",
              "Before, after, and pickup photos with GPS timestamp proof.",
              "Signature capture, weight ticket upload, voice notes, and exception reporting.",
              "Vehicle inspection and maintenance issue reporting during end-of-day closeout.",
            ]}
          />
        </SectionCard>
      </div>
    </>
  );
}

export function AssetTrackingWorkspace({
  metrics = assetMetrics,
  rows = assetRows,
}: {
  metrics?: MetricItem[];
  rows?: AssetRow[];
}) {
  return (
    <>
      <MetricGrid items={metrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Asset registry" title="Dumpster history and status">
          <div className="table-stack">
            {rows.map((asset) => (
              <div key={asset.assetId} className="table-row">
                <div>
                  <strong>{asset.assetId}</strong>
                  <span>{asset.size}</span>
                </div>
                <div>
                  <strong>{asset.location}</strong>
                  <span>{asset.history}</span>
                </div>
                <div className="table-actions table-actions-column">
                  <StatusBadge label={asset.status} />
                  <strong>{asset.utilization}</strong>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Tracking controls" title="Practical asset features">
          <SummaryList
            items={[
              "Unique asset ID with optional QR support for yard and field scans.",
              "Full location history across yard, jobsite, route, dump, and maintenance events.",
              "Maintenance history, utilization tracking, and idle/missing asset alerts.",
              "Customer and jobsite history per container to reduce investigative phone calls.",
            ]}
          />
        </SectionCard>
      </div>
    </>
  );
}

export function CrmWorkspace() {
  return (
    <>
      <MetricGrid items={crmMetrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Lead and customer board" title="CRM for homeowners and contractors">
          <div className="table-stack">
            {leadRows.map((lead) => (
              <div key={lead.name} className="table-row">
                <div>
                  <strong>{lead.name}</strong>
                  <span>{lead.source}</span>
                </div>
                <div>
                  <strong>{lead.stage}</strong>
                  <span>{lead.nextStep}</span>
                </div>
                <div className="table-actions">
                  <span className="status-badge">{lead.owner}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Back office tools" title="Reduce manual follow-up">
          <SummaryList
            items={[
              "Quote builder tied to the same pricing engine as public booking so quotes do not drift from live pricing.",
              "Manual order entry for phone calls, referrals, and branch walk-ins.",
              "Agreement uploads, permit notes, internal comments, and document storage inside the customer record.",
              "Failed payment, deposit collection, and refund workflows routed back to the responsible owner.",
            ]}
          />
        </SectionCard>
      </div>
    </>
  );
}

export function BillingWorkspace({
  metrics = billingMetrics,
  rows = billingRows,
}: {
  metrics?: MetricItem[];
  rows?: BillingRow[];
}) {
  return (
    <>
      <MetricGrid items={metrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Billing queue" title="Invoices and collection actions">
          <div className="table-stack">
            {rows.map((row) => (
              <div key={row.invoice} className="table-row">
                <div>
                  <strong>{row.invoice}</strong>
                  <span>{row.customer}</span>
                </div>
                <div>
                  <strong>{row.amount}</strong>
                  <span>{row.method}</span>
                </div>
                <div className="table-actions table-actions-column">
                  <StatusBadge label={row.status} />
                  <span>{row.action}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Payments and accounting" title="Production billing posture">
          <SummaryList
            items={[
              "Stripe checkout for cards, ACH, Apple Pay, Google Pay, deposits, and saved methods.",
              "Auto-charge on completion or overage when customer terms allow it.",
              "Corporate net terms for contractor accounts with approval controls and audit logs.",
              "QuickBooks-ready sync boundary for invoices, payments, and refunds.",
            ]}
          />
        </SectionCard>
      </div>
    </>
  );
}

export function ReportingWorkspace({
  metrics = reportingMetrics,
  highlights = reportHighlights,
}: {
  metrics?: MetricItem[];
  highlights?: string[];
}) {
  return (
    <>
      <MetricGrid items={metrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Operational insight" title="What owners and dispatchers should notice first">
          <SummaryList items={highlights} />
        </SectionCard>

        <SectionCard eyebrow="Reporting categories" title="Core dashboards">
          <div className="ops-grid-2">
            <div className="card nested-card">
              <FileBarChart2 size={18} />
              <h3>Revenue and margin</h3>
              <p>Daily bookings, revenue by period/zone/size, low-profit warnings, and dump fee impact.</p>
            </div>
            <div className="card nested-card">
              <Truck size={18} />
              <h3>Ops performance</h3>
              <p>On-time delivery, dry run rate, missed jobs, pickup lag, and driver productivity.</p>
            </div>
            <div className="card nested-card">
              <Users size={18} />
              <h3>Customer health</h3>
              <p>Repeat booking rate, customer lifetime value, top customers, and contractor retention.</p>
            </div>
            <div className="card nested-card">
              <Boxes size={18} />
              <h3>Asset utilization</h3>
              <p>Idle asset alerts, maintenance downtime, turns per container, and yard availability.</p>
            </div>
          </div>
        </SectionCard>
      </div>
    </>
  );
}

export function SettingsWorkspace() {
  return (
    <div className="ops-grid-2">
      {settingsGroups.map((group) => (
        <SectionCard key={group.title} eyebrow="Settings" title={group.title}>
          <SummaryList items={group.items} />
        </SectionCard>
      ))}
    </div>
  );
}

export function ContractorWorkspace() {
  return (
    <>
      <MetricGrid items={contractorMetrics} />
      <div className="ops-grid-2">
        <SectionCard eyebrow="Multi-site view" title="Contractor account dashboard">
          <div className="table-stack">
            {contractorSites.map((site) => (
              <div key={`${site.account}-${site.site}`} className="table-row">
                <div>
                  <strong>{site.account}</strong>
                  <span>{site.site}</span>
                </div>
                <div>
                  <strong>{site.activeRentals} active rentals</strong>
                  <span>{site.contact}</span>
                </div>
                <div className="table-actions table-actions-column">
                  <StatusBadge label={site.nextAction} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Why contractors stay" title="Low-friction account features">
          <SummaryList
            items={[
              "Rebook previous jobsites in one click with saved placement photos and notes.",
              "Assign team members under one account with role-limited access to the same jobsites.",
              "Support custom pricing, net terms, and account-level approvals without hiding live order status.",
              "Surface pickup suggestions and aging rentals so the account manager can act before the office calls.",
            ]}
          />
        </SectionCard>
      </div>
    </>
  );
}

export function BlueprintWorkspace() {
  return (
    <>
      <SectionCard eyebrow="App architecture" title="Production system layers">
        <div className="ops-grid-3">
          {architectureLayers.map((layer) => (
            <div key={layer.title} className="card nested-card">
              <strong>{layer.title}</strong>
              <SummaryList items={layer.items} />
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="ops-grid-2">
        <SectionCard eyebrow="User flows" title="Core product journeys">
          <div className="table-stack">
            {userFlows.map((flow) => (
              <div key={flow.name} className="card nested-card">
                <strong>{flow.name}</strong>
                <SummaryList items={flow.steps} />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Wireframes" title="Page planning">
          <SummaryList items={wireframePages} />
        </SectionCard>
      </div>

      <div className="ops-grid-2">
        <SectionCard eyebrow="API routes" title="Suggested route surface">
          <div className="table-stack">
            {apiDomains.map((domain) => (
              <div key={domain.domain} className="card nested-card">
                <strong>{domain.domain}</strong>
                <SummaryList items={domain.routes} />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Permissions" title="Role matrix">
          <div className="table-stack">
            {permissionsMatrix.map((row) => (
              <div key={row.role} className="table-row table-row-stacked">
                <div>
                  <strong>{row.role}</strong>
                  <span>{row.access}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="ops-grid-2">
        <SectionCard eyebrow="Folder structure" title="Suggested code organization">
          <SummaryList items={folderStructureBlueprint} />
        </SectionCard>

        <SectionCard eyebrow="Launch checklist" title="MVP launch readiness">
          <SummaryList items={launchChecklist} />
        </SectionCard>
      </div>

      <div className="ops-grid-3">
        <SectionCard eyebrow="Reduce dispatcher workload" title="Operational best practices">
          <SummaryList items={dispatcherWorkloadTips} />
        </SectionCard>
        <SectionCard eyebrow="Reduce phone calls" title="Communication best practices">
          <SummaryList items={reducePhoneCallTips} />
        </SectionCard>
        <SectionCard eyebrow="Ease of use" title="Contractor and homeowner UX">
          <SummaryList items={easeOfUseTips} />
        </SectionCard>
      </div>

      <SectionCard eyebrow="Premium roadmap" title="Future features and upsells">
        <SummaryList items={premiumUpsells} />
      </SectionCard>
    </>
  );
}
