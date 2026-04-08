export const platformModules = [
  {
    title: "Dispatch board",
    href: "/dispatch",
    summary: "Day view, week view, urgent queue, overbooking alerts, route sequencing, and live assignment controls.",
  },
  {
    title: "Driver mobile",
    href: "/driver-mobile",
    summary: "Touch-first route queue, one-tap status changes, proof-of-service photos, signatures, and closeout tools.",
  },
  {
    title: "Asset tracking",
    href: "/assets",
    summary: "Dumpster status, location history, maintenance, utilization, idle alerts, and missing asset tracking.",
  },
  {
    title: "CRM",
    href: "/crm",
    summary: "Customers, contractors, leads, agreements, notes, failed payment follow-up, and quote workflows.",
  },
  {
    title: "Billing",
    href: "/billing",
    summary: "Stripe-ready invoicing, ACH/card collection, deposits, refunds, net terms, and payment recovery flows.",
  },
  {
    title: "Reporting",
    href: "/reports",
    summary: "Revenue, utilization, on-time delivery, dry run rate, repeat booking rate, and profit warning insight cards.",
  },
  {
    title: "Settings",
    href: "/settings",
    summary: "Pricing rules, service zones, branch settings, permit prompts, user permissions, and audit controls.",
  },
  {
    title: "Contractors",
    href: "/contractors",
    summary: "Multi-site dashboards, team members, custom pricing, rebook flows, and account-level controls.",
  },
  {
    title: "Blueprint",
    href: "/platform-blueprint",
    summary: "Architecture, schema, flows, API surface, permissions, folder structure, and launch checklist.",
  },
];

export const dispatchMetrics = [
  { label: "Jobs on board", value: "42" },
  { label: "Urgent jobs", value: "5", tone: "danger" as const },
  { label: "Open capacity", value: "7 slots", tone: "success" as const },
  { label: "Ready assets", value: "19", tone: "success" as const },
];

export const dispatchColumns = [
  {
    title: "Needs assignment",
    tone: "danger",
    jobs: [
      { orderNumber: "CR-2604051", label: "20 Yard Delivery", customer: "Gen Construction", address: "West Broad St, Bethlehem", eta: "8:00-10:00", notes: "Permit prompt triggered" },
      { orderNumber: "CR-2604052", label: "Swap", customer: "Nina Polk", address: "Linden St, Allentown", eta: "Urgent", notes: "Contractor requested same-day" },
    ],
  },
  {
    title: "Assigned",
    tone: "default",
    jobs: [
      { orderNumber: "CR-2604053", label: "Delivery", customer: "Lehigh Demo", address: "Mauch Chunk Rd", eta: "10:30-12:00", notes: "Driver: Corey Neal" },
      { orderNumber: "CR-2604054", label: "Pickup", customer: "Paul Zimmerman", address: "1240 Win Dr", eta: "1:00-3:00", notes: "Photo instructions attached" },
    ],
  },
  {
    title: "In progress",
    tone: "success",
    jobs: [
      { orderNumber: "CR-2604055", label: "Relocate", customer: "Red Oak Builders", address: "Center Valley", eta: "Arriving in 18 min", notes: "Truck 14 + Javier override" },
      { orderNumber: "CR-2604056", label: "Emergency haul", customer: "Valley Roofing", address: "Easton", eta: "Dump run after stop 3", notes: "Extra tonnage expected" },
    ],
  },
];

export const routeSuggestions = [
  "Best truck suggestion: Truck 14 has the right hoist and 22 minutes of deadhead savings.",
  "Predictive pickup: 6 active rentals are past the usual contractor threshold and should be prompted for pickup.",
  "Overbooking alert: Bethlehem AM window is nearly full. Offer waitlist or Easton truck crossover.",
];

export const driverMetrics = [
  { label: "Stops today", value: "8" },
  { label: "On-time", value: "92%", tone: "success" as const },
  { label: "Exceptions", value: "1", tone: "danger" as const },
  { label: "Proof uploads", value: "14", tone: "success" as const },
];

export const driverStops = [
  {
    stop: "01",
    status: "EN_ROUTE",
    title: "20 Yard delivery",
    customer: "Gen Construction",
    address: "720 Stefko Blvd, Bethlehem",
    actions: ["Navigate", "Call customer", "Arrived", "Upload before photo"],
  },
  {
    stop: "02",
    status: "READY",
    title: "Pickup",
    customer: "Paul Zimmerman",
    address: "1240 Win Dr, Bethlehem",
    actions: ["Navigate", "Call customer", "Upload pickup photo", "Weight ticket"],
  },
  {
    stop: "03",
    status: "HOLD",
    title: "Swap",
    customer: "Valley Roofing",
    address: "31 Bushkill St, Easton",
    actions: ["Blocked access report", "Voice note", "Signature", "Exception"],
  },
];

export const assetMetrics = [
  { label: "In yard", value: "31", tone: "success" as const },
  { label: "Delivered", value: "18" },
  { label: "Maintenance", value: "4", tone: "danger" as const },
  { label: "Idle over 10 days", value: "3" },
];

export const assetRows = [
  { assetId: "CR-118", size: "20 Yard", status: "IN_YARD", location: "Bethlehem Yard", utilization: "79%", history: "Delivered 14 times this month" },
  { assetId: "CR-141", size: "10 Yard", status: "MAINTENANCE", location: "Bay 2", utilization: "31%", history: "Door repair opened yesterday" },
  { assetId: "CR-129", size: "40 Yard", status: "DELIVERED", location: "Gen Construction jobsite", utilization: "88%", history: "Expected pickup Apr 7" },
  { assetId: "CR-154", size: "20 Yard", status: "MISSING", location: "Last scan: Easton", utilization: "Unknown", history: "No QR scan in 11 days" },
];

export const crmMetrics = [
  { label: "Open leads", value: "14" },
  { label: "Contractor accounts", value: "22", tone: "success" as const },
  { label: "Quotes pending", value: "9" },
  { label: "Failed payments", value: "3", tone: "danger" as const },
];

export const leadRows = [
  { name: "Valley Exterior Group", stage: "Quoted", source: "Abandoned cart recovery", owner: "Mia", nextStep: "Send custom tonnage pricing" },
  { name: "Nina Polk", stage: "Booked", source: "Instant quote", owner: "Javier", nextStep: "Promote self-serve pickup" },
  { name: "Lehigh Demo", stage: "Lead", source: "Website + text", owner: "Dan", nextStep: "Call before noon" },
];

export const billingMetrics = [
  { label: "Invoices due today", value: "$8,420" },
  { label: "Cards on file", value: "61", tone: "success" as const },
  { label: "ACH accounts", value: "18" },
  { label: "Auto-charge eligible", value: "26", tone: "success" as const },
];

export const billingRows = [
  { invoice: "INV-CR-24052", customer: "Paul Zimmerman", status: "SENT", amount: "$480", method: "Card on file", action: "Auto-charge on pickup" },
  { invoice: "INV-CR-24053", customer: "Gen Construction", status: "PAST_DUE", amount: "$1,240", method: "Net 15", action: "Escalate account manager" },
  { invoice: "INV-CR-24054", customer: "Red Oak Builders", status: "DRAFT", amount: "$690", method: "ACH", action: "Collect deposit" },
];

export const reportingMetrics = [
  { label: "Revenue this week", value: "$48.2k", tone: "success" as const },
  { label: "On-time deliveries", value: "94%", tone: "success" as const },
  { label: "Dry run rate", value: "3.1%" },
  { label: "Repeat booking rate", value: "42%", tone: "success" as const },
];

export const reportHighlights = [
  "Margin warning: 4 Easton swaps are below target after dump fee adjustment.",
  "Average rental length is 7.8 days; contractor jobs over 10 days should trigger predictive pickup prompts.",
  "Driver productivity leader: Corey Neal with 6.4 completed stops per shift and 97% proof completeness.",
  "Top zone this month: Bethlehem with 38% of total revenue and lowest dry run rate.",
];

export const settingsGroups = [
  {
    title: "Pricing engine controls",
    items: [
      "Base price by size + service type",
      "Zone and distance fees",
      "Rush / same-day premiums",
      "Fuel, dump, relocation, and dry run rules",
      "Promo codes and contractor custom pricing",
    ],
  },
  {
    title: "Operations settings",
    items: [
      "Service zone validation and waitlist rules",
      "Truck downtime blocking",
      "Driver permissions and audit logging",
      "Permit guidance by municipality or zip code",
      "Twilio notification templates and fallback channels",
    ],
  },
];

export const contractorMetrics = [
  { label: "Active contractor sites", value: "47" },
  { label: "Team members", value: "83" },
  { label: "Custom pricing profiles", value: "12" },
  { label: "Rebooked this month", value: "27", tone: "success" as const },
];

export const contractorSites = [
  { account: "Gen Construction", site: "Bethlehem buildout", activeRentals: "3", nextAction: "Swap tomorrow", contact: "ops@genbuild.com" },
  { account: "Red Oak Builders", site: "Center Valley remodel", activeRentals: "1", nextAction: "Pickup suggested", contact: "projects@redoak.com" },
  { account: "Valley Roofing", site: "Easton reroof", activeRentals: "2", nextAction: "Approve custom same-day rate", contact: "dispatch@valleyroofing.com" },
];

export const architectureLayers = [
  {
    title: "Experience layer",
    items: [
      "Marketing homepage + instant quote widget",
      "Guided booking flow with pricing and checkout",
      "Customer portal, contractor dashboard, dispatcher workspace, driver mobile views",
      "Admin settings, billing center, asset tracking, and reporting dashboards",
    ],
  },
  {
    title: "Application layer",
    items: [
      "Booking orchestration service",
      "Pricing engine service",
      "Dispatch planning and route sequencing service",
      "Driver proof-of-service service",
      "Payments, notifications, CRM, and audit services",
    ],
  },
  {
    title: "Data and integration layer",
    items: [
      "PostgreSQL + Prisma",
      "Stripe for cards, ACH, deposits, refunds, and saved payment methods",
      "Twilio for SMS-first notifications and abandoned cart recovery",
      "Google Maps or Mapbox for autocomplete, route views, live ETA, and placement pins",
      "QuickBooks-ready accounting sync boundary",
    ],
  },
];

export const userFlows = [
  {
    name: "Instant quote to booking",
    steps: [
      "Customer enters address, size, material, service type, and dates without creating an account first.",
      "Pricing engine validates service zone, date availability, fees, and surcharges in real time.",
      "Customer uploads site photo, confirms placement pin, reviews prohibited materials, and checks out.",
      "Order enters dispatch queue, confirmation goes out by SMS and email, and portal access is created post-booking.",
    ],
  },
  {
    name: "Dispatch to driver execution",
    steps: [
      "Dispatcher sees new jobs in the assignment lane with best truck, driver, and time-slot suggestions.",
      "Jobs are dragged onto routes, sequenced, and pushed to the driver mobile queue.",
      "Driver updates status, captures photos/signature, uploads weight tickets, and reports exceptions.",
      "Billing and asset history update automatically when the stop is closed out.",
    ],
  },
  {
    name: "Customer self-service",
    steps: [
      "Customer views active rentals, ETA windows, receipts, and proof timeline.",
      "Pickup, extension, swap, and issue requests route back to dispatch with internal context attached.",
      "Portal shows status changes instantly and uses SMS-first reminders to reduce inbound calls.",
      "Past jobs can be rebooked in one click with the same jobsite and placement instructions.",
    ],
  },
];

export const wireframePages = [
  "Marketing homepage: hero, quote widget, size cards, trust bar, live ops preview, CTA ladder.",
  "Booking flow: address -> container -> service details -> site conditions -> add-ons -> checkout -> confirmation.",
  "Customer portal: active rentals, proof timeline, invoices, cards, support, rebook history.",
  "Dispatch center: KPI strip, urgent queue, drag-and-drop lanes, route map, driver panel, exception tray.",
  "Driver mobile: stop queue, stop detail, proof capture, navigation/call, inspection, maintenance report.",
  "CRM and contractor accounts: lead board, quotes, jobsites, agreements, pricing profiles, notes.",
  "Assets and maintenance: yard inventory, location history, QR scan view, utilization, missing/idle alerts.",
  "Billing and reporting: invoices, payment recovery, deposits, profit warnings, ops and revenue dashboards.",
  "Settings: service zones, pricing rules, permit prompts, user roles, notification templates, integrations.",
];

export const apiDomains = [
  {
    domain: "Public booking APIs",
    routes: [
      "POST /api/quote",
      "POST /api/orders",
      "POST /api/orders/:id/checkout-session",
      "GET /api/service-zones/validate",
      "POST /api/carts/recover",
    ],
  },
  {
    domain: "Portal APIs",
    routes: [
      "GET /api/portal/orders",
      "POST /api/portal/orders/:id/pickup-request",
      "POST /api/portal/orders/:id/extension",
      "POST /api/portal/orders/:id/rebook",
      "POST /api/portal/support/messages",
    ],
  },
  {
    domain: "Dispatch APIs",
    routes: [
      "GET /api/dispatch/board",
      "POST /api/dispatch/assignments",
      "PATCH /api/routes/:id/sequence",
      "POST /api/routes/:id/publish",
      "POST /api/exceptions/:id/resolve",
    ],
  },
  {
    domain: "Driver APIs",
    routes: [
      "GET /api/driver/routes/today",
      "POST /api/driver/stops/:id/status",
      "POST /api/driver/stops/:id/photos",
      "POST /api/driver/stops/:id/signature",
      "POST /api/driver/inspections",
    ],
  },
  {
    domain: "Admin and finance APIs",
    routes: [
      "GET /api/reports/summary",
      "POST /api/invoices/:id/collect",
      "POST /api/payments/:id/refund",
      "POST /api/pricing/rules",
      "GET /api/audit-logs",
    ],
  },
];

export const permissionsMatrix = [
  { role: "Customer", access: "Booking, portal, payment methods, self-serve pickup/extension, support center" },
  { role: "Contractor account manager", access: "Multi-site dashboard, team members, custom pricing view, rebook, invoice approvals" },
  { role: "Dispatcher", access: "Dispatch board, route sequencing, assignment, notes, urgent queue, failed attempts" },
  { role: "Driver", access: "Assigned routes, stop actions, photos, signature, inspections, maintenance reporting" },
  { role: "Admin / Owner", access: "Full company access including pricing, billing overrides, reporting, settings, audit logs" },
];

export const folderStructureBlueprint = [
  "app/(marketing) for homepage and public quote surfaces",
  "app/(customer) for booking, portal, and contractor dashboard routes",
  "app/(operations) for dispatch, assets, billing, CRM, reporting, and settings",
  "app/(driver) for mobile-first route and stop flows",
  "app/api for public, portal, dispatch, driver, billing, and reporting route handlers",
  "components/rolloff for shared booking, ops, driver, and reporting UI",
  "lib/domain for pricing, dispatch, notifications, payments, maps, and audit services",
  "prisma for schema, migrations, and realistic seed data",
  "types for contracts, enums, and API DTOs",
];

export const launchChecklist = [
  "Finalize PostgreSQL schema and first migration set.",
  "Implement real auth with role-based guards for customer, contractor, dispatcher, driver, and admin.",
  "Wire Stripe checkout, saved methods, ACH, and refund flows.",
  "Connect Twilio notifications and abandoned cart recovery jobs.",
  "Connect Google Maps or Mapbox for autocomplete, service-zone validation, placement pinning, and route views.",
  "Replace JSON runtime store with Prisma-backed services.",
  "Add audit logging for pricing overrides, dispatch reassignments, invoice actions, and exception resolution.",
  "Add end-to-end tests for booking, dispatch, driver proof, and customer self-service flows.",
  "Prepare onboarding scripts for branches, yards, service zones, pricing profiles, and assets.",
  "Set up observability, backups, rate limiting, and deployment environments.",
];

export const dispatcherWorkloadTips = [
  "Default every new order into a best-fit lane with suggested driver, truck, and route window so dispatchers are editing, not building from scratch.",
  "Keep site photos, gate codes, low-wire warnings, and placement notes visible in every dispatch and driver surface to cut repeat calls.",
  "Use exception queues for failed attempts, truck downtime, and underpriced jobs instead of burying problems in generic order lists.",
  "Bundle pickup suggestions and waitlist logic into the board so dispatchers are not manually juggling calendar overflow.",
];

export const reducePhoneCallTips = [
  "Make instant quotes available before signup and send SMS-first confirmations with clear next steps.",
  "Show ETA windows, proof photos, and pickup/extension buttons inside the portal so customers do not need to call for status.",
  "Use proactive reminders for delivery readiness, permit needs, blocked access, and overdue rentals.",
  "Let customers and contractors rebook past jobs with one click using the same jobsite and placement instructions.",
];

export const easeOfUseTips = [
  "Keep booking under three minutes by using progressive disclosure: only show add-ons, permit prompts, and overage guidance when relevant.",
  "Use large touch targets and high-contrast status badges everywhere, especially in driver and contractor flows.",
  "Save jobsites, preferred placement notes, and materials per customer to minimize repeat data entry.",
  "Separate homeowner copy from contractor copy so each audience sees the right level of detail without clutter.",
];

export const premiumUpsells = [
  "White-labeled contractor portals with branded subdomains and custom pricing catalogs.",
  "Live delivery tracking with map ETA and customer-facing proof timeline.",
  "AI dumpster assistant for prohibited materials, size recommendations, and permit guidance.",
  "Advanced margin optimization with dynamic pricing, dump fee forecasting, and route profitability scoring.",
  "GPS-backed asset telemetry and QR/NFC scan workflows for yards and field crews.",
];
