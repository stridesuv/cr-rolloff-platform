import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Building2,
  CircleDollarSign,
  Globe,
  HardHat,
  House,
  LayoutDashboard,
  MapPinned,
  Phone,
  Ruler,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { DumpsterSize, formatCurrency, TenantRecord } from "@/lib/waste-platform";

function CRLogoBadge({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`cr-logo-badge ${compact ? "cr-logo-badge-compact" : ""} ${className}`.trim()}>
      <Image
        src="/brand/cr-container-logo.jpg"
        alt="C&R Container Services logo"
        fill
        sizes={compact ? "40px" : "56px"}
        className="cr-logo-image"
      />
    </span>
  );
}

export function createTenantTheme(tenant: TenantRecord) {
  return {
    "--tenant-primary": tenant.brand.primary,
    "--tenant-accent": tenant.brand.accent,
    "--tenant-surface": tenant.brand.surface,
    "--tenant-muted-surface": tenant.brand.mutedSurface,
    "--tenant-highlight": tenant.brand.highlight,
  } as CSSProperties;
}

export function BrandLockup({ tenant, platform = false }: { tenant: TenantRecord; platform?: boolean }) {
  return (
    <div className="brand-lockup">
      {tenant.slug === "cr-waste" || platform ? <CRLogoBadge /> : <div className="brand-mark">{tenant.logoText}</div>}
      <div>
        <div className="brand-title">{platform ? "C&R Container Services" : tenant.companyName}</div>
        <div className="brand-subtitle">{platform ? "Roll-off booking and dispatch" : tenant.servicePromise}</div>
      </div>
    </div>
  );
}

export function PlatformHeader() {
  return (
    <header className="topbar-shell">
      <div className="page-frame topbar">
        <Link href="/" className="topbar-logo">
          <CRLogoBadge compact className="topbar-logo-badge" />
          <span>C&amp;R Container Services</span>
        </Link>
        <nav className="topbar-nav">
          <Link href="/">Home</Link>
          <Link href="/book">Book</Link>
          <Link href="/portal">Portal</Link>
          <Link href="/service-area">Service area</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/ops/login" className="button-link">
            Ops login
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function OpsHeader() {
  return (
    <header className="topbar-shell topbar-shell-ops">
      <div className="page-frame topbar">
        <Link href="/ops/dashboard" className="topbar-logo">
          <CRLogoBadge compact className="topbar-logo-badge" />
          <span>C&amp;R Ops</span>
        </Link>
        <nav className="topbar-nav">
          <Link href="/ops/dashboard">Dashboard</Link>
          <Link href="/ops/orders">Orders</Link>
          <Link href="/ops/dispatch">Dispatch</Link>
          <Link href="/ops/driver-mobile">Driver queue</Link>
          <Link href="/ops/invoices">Invoices</Link>
          <Link href="/book">Booking site</Link>
        </nav>
      </div>
    </header>
  );
}

function appLinkFor(tenant: TenantRecord, section: "home" | "book" | "portal" | "admin") {
  if (tenant.slug === "cr-waste") {
    if (section === "home") return "/";
    if (section === "book") return "/book";
    if (section === "portal") return "/portal";
    return "/admin-portal";
  }

  if (section === "home") return `/t/${tenant.slug}`;
  if (section === "book") return `/t/${tenant.slug}/book`;
  if (section === "portal") return `/t/${tenant.slug}/portal`;
  return `/t/${tenant.slug}/admin`;
}

export function TenantHeader({ tenant }: { tenant: TenantRecord }) {
  return (
    <header className="tenant-topbar">
      <div className="page-frame tenant-topbar-inner">
        <BrandLockup tenant={tenant} />
        <nav className="tenant-nav">
          <Link href={appLinkFor(tenant, "home")}>Home</Link>
          <Link href={appLinkFor(tenant, "book")}>Book</Link>
          <Link href={appLinkFor(tenant, "portal")}>Customer portal</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/ops/login">Ops login</Link>
        </nav>
      </div>
    </header>
  );
}

export function FooterBand() {
  return (
    <footer className="footer-band">
      <div className="page-frame footer-band-inner">
        <div>
          <div className="eyebrow">C&amp;R booking app</div>
          <h3>Fast online booking for customers, with a separate internal ops workspace for dispatch, drivers, and billing.</h3>
        </div>
        <div className="footer-actions">
          <Link href="/book" className="button-primary">
            Open C&R booking
          </Link>
          <Link href="/portal" className="button-secondary">
            Customer portal
          </Link>
          <Link href="/ops/login" className="button-ghost">
            Internal ops login
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function OpsFooterBand() {
  return (
    <footer className="footer-band footer-band-ops">
      <div className="page-frame footer-band-inner">
        <div>
          <div className="eyebrow">Internal ops</div>
          <h3>Dispatch, driver, billing, and customer communication now run from a separate internal workspace.</h3>
        </div>
        <div className="footer-actions">
          <Link href="/ops/orders" className="button-secondary">
            Orders
          </Link>
          <Link href="/ops/dispatch" className="button-primary">
            Dispatch
          </Link>
          <Link href="/book" className="button-ghost">
            Open booking site
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  actions,
  aside,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="hero-grid">
      <div className="hero-copy card card-hero">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
        {actions ? <div className="hero-actions">{actions}</div> : null}
      </div>
      <div className="hero-visual card">{aside ?? <HeroIllustration />}</div>
    </section>
  );
}

export function HeroIllustration() {
  return (
    <div className="phone-showcase">
      <div className="showcase-stage">
        <div className="dashboard-shell">
          <div className="dashboard-topbar">
            <div className="dashboard-brand">
              <CRLogoBadge compact className="dashboard-brand-badge" />
              <span>C&amp;R</span>
            </div>
            <div className="dashboard-nav">
              <span>Sizes</span>
              <span>Pricing</span>
              <span>Portal</span>
            </div>
            <div className="dashboard-cta">Book a container</div>
          </div>

          <div className="dashboard-hero">
            <div className="dashboard-hero-copy">
              <div className="screen-badge">Welcome to C&amp;R</div>
              <h3>Book roll-off service for your project.</h3>
              <p>Fast quotes, clearer size comparisons, and dispatch-ready requests for waste, hauling, and job-site cleanups.</p>
              <div className="dashboard-hero-actions">
                <div className="splash-button">Instant quote</div>
                <div className="splash-button ghost">Learn more</div>
              </div>
            </div>
          </div>

          <div className="booking-dock">
            <div className="booking-dock-title">Book your container</div>
            <div className="booking-dock-grid">
              <div className="dock-field">Service address</div>
              <div className="dock-field">Container size</div>
              <div className="dock-field">Drop-off date</div>
              <div className="dock-field">Pickup date</div>
              <div className="dock-field">Material type</div>
              <div className="dock-field dock-field-accent">Get quote</div>
            </div>
          </div>
        </div>

        <div className="admin-panel-mock">
          <div className="admin-panel-title">Live fleet</div>
          <div className="admin-filter-row">
            <span className="admin-chip">20 yard</span>
            <span className="admin-chip">Available</span>
          </div>
          <div className="vehicle-card-stack">
            <div className="vehicle-card">
              <div className="vehicle-thumb vehicle-thumb-orange" />
              <div>
                <strong>CR-118 • 20 Yard</strong>
                <span>Bethlehem Yard</span>
              </div>
            </div>
            <div className="vehicle-card">
              <div className="vehicle-thumb vehicle-thumb-green" />
              <div>
                <strong>CR-154 • Pickup Requested</strong>
                <span>Easton route</span>
              </div>
            </div>
            <div className="vehicle-card">
              <div className="vehicle-thumb vehicle-thumb-dark" />
              <div>
                <strong>CR-129 • Reserved</strong>
                <span>Commercial delivery</span>
              </div>
            </div>
          </div>
        </div>

        <PhoneMockup variant="profile" className="phone-right">
          <div className="mobile-booking-shell">
            <div className="mobile-booking-header">Book now</div>
            <div className="mobile-booking-hero" />
            <div className="mobile-booking-body">
              <div className="mobile-booking-title">20 Yard Container</div>
              <div className="mobile-booking-copy">Best for deck removal, renovation debris, and basement cleanouts.</div>
              <div className="mobile-booking-steps">
                <div className="mobile-step">
                  <span>A</span>
                  <div>
                    <strong>Pickup</strong>
                    <small>1240 Win Dr, Bethlehem</small>
                  </div>
                </div>
                <div className="mobile-step">
                  <span>B</span>
                  <div>
                    <strong>Drop window</strong>
                    <small>Tomorrow, 8 AM - 12 PM</small>
                  </div>
                </div>
              </div>
              <div className="mobile-booking-stats">
                <div>
                  <strong>4 tons</strong>
                  <span>included</span>
                </div>
                <div>
                  <strong>7 days</strong>
                  <span>rental</span>
                </div>
                <div>
                  <strong>$525</strong>
                  <span>base</span>
                </div>
              </div>
              <div className="profile-call">Book now</div>
            </div>
          </div>
        </PhoneMockup>

        <div className="floating-prompt prompt-top">
          <CircleDollarSign size={18} />
          <strong>Instant quote + size compare</strong>
        </div>
      </div>
    </div>
  );
}

function PhoneMockup({
  children,
  className,
  variant,
}: {
  children: ReactNode;
  className?: string;
  variant: "map" | "booking" | "profile";
}) {
  return (
    <div className={`phone-device phone-${variant} ${className ?? ""}`.trim()}>
      <div className="phone-chrome">
        <div className="phone-notch" />
        <div className="phone-screen">{children}</div>
      </div>
    </div>
  );
}

export function MetricGrid({ items }: { items: Array<{ label: string; value: string; tone?: "danger" | "success" | "default" }> }) {
  return (
    <div className="metric-grid">
      {items.map((item) => (
        <div key={item.label} className="card metric-card">
          <div className="metric-label">{item.label}</div>
          <div className="metric-value" data-tone={item.tone ?? "default"}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SectionCard({
  eyebrow,
  title,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function StatusBadge({ label }: { label: string }) {
  return <span className="status-badge">{label.replaceAll("_", " ")}</span>;
}

export function FeatureFlagList({ tenant }: { tenant: TenantRecord }) {
  return (
    <div className="flag-grid">
      {Object.entries(tenant.featureFlags).map(([key, value]) => (
        <div key={key} className="flag-row">
          <span>{humanize(key)}</span>
          <span className={`flag-pill ${value ? "enabled" : "disabled"}`}>{value ? "On" : "Off"}</span>
        </div>
      ))}
    </div>
  );
}

export function TenantQuickFacts({ tenant }: { tenant: TenantRecord }) {
  return (
    <div className="facts-grid">
      <div className="fact-tile">
        <Phone size={18} />
        <div>
          <strong>{tenant.phone}</strong>
          <span>Dispatch line</span>
        </div>
      </div>
      <div className="fact-tile">
        <Building2 size={18} />
        <div>
          <strong>{tenant.headquarters}</strong>
          <span>Operating base</span>
        </div>
      </div>
      <div className="fact-tile">
        <Globe size={18} />
        <div>
          <strong>{tenant.serviceAreas.map((area) => area.name).join(" • ")}</strong>
          <span>Service coverage</span>
        </div>
      </div>
    </div>
  );
}

export function RevenueBars({ items }: { items: Array<{ label: string; total: number }> }) {
  const maxValue = Math.max(...items.map((item) => item.total), 1);

  return (
    <div className="chart-stack">
      {items.map((item) => (
        <div key={item.label} className="bar-row">
          <div className="bar-label">
            <span>{item.label}</span>
            <strong>{formatCurrency(item.total)}</strong>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(item.total / maxValue) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TenantPreviewCard({ tenant }: { tenant: TenantRecord }) {
  return (
    <div className="card tenant-preview-card" style={createTenantTheme(tenant)}>
      <BrandLockup tenant={tenant} />
      <p>{tenant.heroSubtitle}</p>
      <div className="tenant-preview-metrics">
        <div>
          <strong>{tenant.dumpsterSizes.length}</strong>
          <span>Container sizes</span>
        </div>
        <div>
          <strong>{tenant.serviceAreas.length}</strong>
          <span>Service areas</span>
        </div>
        <div>
          <strong>{tenant.staff.length}</strong>
          <span>Staff logins</span>
        </div>
      </div>
      <div className="tenant-preview-actions">
        <Link href={`/t/${tenant.slug}`} className="button-secondary">
          View tenant
        </Link>
        <Link href={`/t/${tenant.slug}/admin`} className="button-ghost">
          Open admin
        </Link>
      </div>
    </div>
  );
}

export function ModuleGrid() {
  const modules = [
    { icon: LayoutDashboard, title: "Company admin", detail: "Bookings, overdue rentals, pricing, and inventory status in one place." },
    { icon: HardHat, title: "Customer portal", detail: "Request pickups, swap-outs, extensions, invoices, and account notes." },
    { icon: Boxes, title: "Inventory tracking", detail: "Availability, reserved, delivered, in yard, and maintenance-ready statuses." },
    { icon: Globe, title: "Service coverage", detail: "Service areas, route windows, placement notes, and locality-specific surcharges." },
    { icon: CircleDollarSign, title: "Billing center", detail: "Invoice tracking now, online payment and accounting integrations next." },
    { icon: BadgeCheck, title: "Admin portal", detail: "Dispatch-ready intake, order status changes, customer records, and reporting from one system." },
  ];

  return (
    <div className="module-grid">
      {modules.map((module) => (
        <div key={module.title} className="card module-card">
          <module.icon size={20} />
          <h3>{module.title}</h3>
          <p>{module.detail}</p>
        </div>
      ))}
    </div>
  );
}

export function SummaryList({ items }: { items: string[] }) {
  return (
    <div className="summary-list">
      {items.map((item) => (
        <div key={item} className="summary-row">
          <ArrowRight size={16} />
          <span>{item}</span>
        </div>
      ))}
    </div>
  );
}

export function RoleFeatureGrid() {
  const roles = [
    {
      icon: House,
      title: "Homeowners",
      detail: "Fast size selection, site photos, driveway placement notes, and invoice pay links.",
    },
    {
      icon: HardHat,
      title: "Contractors",
      detail: "Multi-job scheduling, swap-outs, material notes, and office-friendly repeat booking.",
    },
    {
      icon: LayoutDashboard,
      title: "Office staff",
      detail: "Route visibility, overdue rentals, pricing rules, customer history, and notification controls.",
    },
    {
      icon: Truck,
      title: "Drivers",
      detail: "Clear placement notes, contact details, route windows, and future photo-based proof of service.",
    },
    {
      icon: ShieldCheck,
      title: "Admins",
      detail: "Pricing controls, staff access, inventory status, and overdue-rental oversight.",
    },
    {
      icon: MapPinned,
      title: "Dispatch",
      detail: "Service-area windows, pickup queues, swap routing, and day-of-delivery coordination.",
    },
  ];

  return (
    <div className="module-grid">
      {roles.map((role) => (
        <div key={role.title} className="card module-card">
          <role.icon size={20} />
          <h3>{role.title}</h3>
          <p>{role.detail}</p>
        </div>
      ))}
    </div>
  );
}

export function SizeComparisonGrid({
  tenant,
  selectedSizeId,
  bookingHrefBase,
  onSelectSize,
}: {
  tenant: TenantRecord;
  selectedSizeId?: string;
  bookingHrefBase?: string;
  onSelectSize?: (sizeId: string) => void;
}) {
  const baseBookingHref =
    bookingHrefBase ?? (tenant.slug === "cr-waste" ? "/book" : `/t/${tenant.slug}/book`);

  return (
    <div className="size-comparison-grid">
      {tenant.dumpsterSizes.map((size) => {
        const isSelected = size.id === selectedSizeId;
        const href = `${baseBookingHref}?size=${encodeURIComponent(size.id)}#booking-form`;
        const cardClassName = `card nested-card size-compare-card size-compare-link ${isSelected ? "selected" : ""}`.trim();
        const cardContent = (
          <>
            <div className="size-card-top">
              <div>
                <h3>{size.label}</h3>
                <p>{size.bestFor}</p>
              </div>
              {size.popular ? <span className="highlight-pill">Most booked</span> : null}
            </div>

            <DumpsterVisual size={size} />

            <div className="detail-grid">
              <div className="detail-row">
                <span>Base price</span>
                <strong>{formatCurrency(size.basePrice)}</strong>
              </div>
              <div className="detail-row">
                <span>Dimensions</span>
                <strong>{size.dimensionsFeet}</strong>
              </div>
              <div className="detail-row">
                <span>Tonnage included</span>
                <strong>{size.tonAllowanceTons} tons</strong>
              </div>
              <div className="detail-row">
                <span>Truck-load equivalent</span>
                <strong>{size.pickupTruckLoads}</strong>
              </div>
              <div className="detail-row">
                <span>Driveway fit</span>
                <strong>{size.drivewayFit}</strong>
              </div>
              <div className="detail-row">
                <span>Included rental</span>
                <strong>{size.includedDays} days</strong>
              </div>
            </div>

            <div className="size-use-cases">
              <div className="mini-eyebrow">Common use cases</div>
              <div className="summary-list compact">
                {size.useCases.map((item) => (
                  <div key={item} className="summary-row">
                    <Truck size={14} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="size-spec-strip">
              <div className="size-spec-pill">
                <Ruler size={14} />
                <span>{size.cubicYards} yd</span>
              </div>
              <div className="size-spec-pill">
                <ShieldCheck size={14} />
                <span>{formatCurrency(size.extraDayFee)}/extra day</span>
              </div>
            </div>

            <div className="size-card-action">
              <span>{isSelected ? "Selected for booking" : "Book this container"}</span>
              <ArrowRight size={16} />
            </div>
          </>
        );

        if (onSelectSize) {
          return (
            <button
              key={size.id}
              type="button"
              className={cardClassName}
              aria-pressed={isSelected}
              onClick={() => onSelectSize(size.id)}
            >
              {cardContent}
            </button>
          );
        }

        return (
          <Link key={size.id} href={href} className={cardClassName} aria-label={`Book the ${size.label} container`}>
            {cardContent}
          </Link>
        );
      })}
    </div>
  );
}

function DumpsterVisual({ size }: { size: DumpsterSize }) {
  if (size.imagePath) {
    const imageTuning = getDumpsterImageTuning(size.id);

    return (
      <div className="dumpster-visual dumpster-photo">
        <div className="dumpster-photo-frame">
          <div
            className="dumpster-photo-stage"
            style={
              {
                "--dumpster-scale": imageTuning.scale,
                "--dumpster-offset-x": imageTuning.offsetX,
                "--dumpster-offset-y": imageTuning.offsetY,
                "--dumpster-width": imageTuning.width,
              } as CSSProperties
            }
          >
            <Image
              src={size.imagePath}
              alt={`${size.label} C&R container`}
              width={1600}
              height={1600}
              sizes="(max-width: 760px) 100vw, (max-width: 1080px) 50vw, 33vw"
              className="dumpster-photo-image"
            />
          </div>
        </div>

        <div className="blueprint-meta">
          <div className="blueprint-meta-pill">
            <strong>Dimensions</strong>
            <span>{size.dimensionsFeet}</span>
          </div>
          <div className="blueprint-meta-pill">
            <strong>Tonnage</strong>
            <span>{size.tonAllowanceTons} tons included</span>
          </div>
          <div className="blueprint-meta-pill">
            <strong>Best fit</strong>
            <span>{size.drivewayFit}</span>
          </div>
          <div className="blueprint-meta-pill">
            <strong>Rental</strong>
            <span>{size.includedDays} days + {formatCurrency(size.extraDayFee)}/day</span>
          </div>
        </div>
      </div>
    );
  }

  const { length, width, height } = parseContainerDimensions(size.dimensionsFeet, size.cubicYards);
  const profile = getBlueprintProfile(size);
  const sideWidth = 148 + (length - 10) * 7.2;
  const sideHeight = 48 + (height - 4) * 13;
  const topWidth = 126 + (length - 10) * 6.8;
  const topHeight = 54 + Math.max(0, (width - 7.5) * 16);
  const rearWidth = 66 + Math.max(0, (width - 7.5) * 18);
  const rearHeight = sideHeight;
  const ribCount = Math.max(4, Math.round(length / 2.8));
  const ribSpacing = sideWidth / (ribCount + 1);

  return (
    <div className="dumpster-visual dumpster-blueprint">
      <svg viewBox="0 0 430 300" role="img" aria-label={`${size.label} dumpster technical specification drawing`}>
        <defs>
          <linearGradient id={`body-${size.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1b6b55" />
            <stop offset="100%" stopColor="#0c4e3e" />
          </linearGradient>
          <linearGradient id={`frame-${size.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0b3329" />
            <stop offset="100%" stopColor="#175343" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="426" height="296" rx="22" fill="#f7f2e8" stroke="rgba(17,23,20,0.08)" />

        <text x="34" y="26" className="dumpster-sheet-title">
          {size.label} Technical Layout
        </text>
        <text x="34" y="42" className="dumpster-sheet-subtitle">
          Side, top, and gate views with key dimensions
        </text>

        <g transform="translate(32 54)">
          <rect x="0" y="0" width={sideWidth} height={sideHeight} rx="6" fill={`url(#body-${size.id})`} stroke="#0b3329" strokeWidth="3" />
          <rect x="0" y={sideHeight - 12} width={sideWidth} height="12" rx="4" fill={`url(#frame-${size.id})`} />
          {Array.from({ length: ribCount }).map((_, index) => {
            const x = ribSpacing * (index + 0.72);
            return (
              <g key={`${size.id}-rib-${index}`}>
                <rect x={x} y="4" width="6" height={sideHeight - 16} fill="#0c3a2f" opacity="0.88" />
                <rect x={x + 1} y={Math.max(12, sideHeight * 0.52)} width="4" height="4" fill="#1a7b61" />
              </g>
            );
          })}
          <rect x={sideWidth - 22} y="8" width="16" height={sideHeight - 16} fill="#155341" stroke="#0b3329" strokeWidth="2" />
          <path d={`M${sideWidth - 34} ${sideHeight - 16} h20`} stroke="#0b3329" strokeWidth="3" />
          <circle cx={sideWidth - 10} cy={sideHeight - 8} r="7" fill="#124839" stroke="#08251e" strokeWidth="2" />
          <circle cx={sideWidth - 10} cy={sideHeight - 8} r="3" fill="#2d9d74" />

          <line x1="0" y1="-14" x2={sideWidth} y2="-14" stroke="#2f312c" strokeWidth="1.5" />
          <line x1="0" y1="-20" x2="0" y2="-8" stroke="#2f312c" strokeWidth="1.5" />
          <line x1={sideWidth} y1="-20" x2={sideWidth} y2="-8" stroke="#2f312c" strokeWidth="1.5" />
          <text x={sideWidth / 2} y="-24" textAnchor="middle" className="dumpster-svg-label">
            {formatFeetMeasurement(length)}
          </text>

          <line x1="-14" y1="0" x2="-14" y2={sideHeight} stroke="#2f312c" strokeWidth="1.5" />
          <line x1="-20" y1="0" x2="-8" y2="0" stroke="#2f312c" strokeWidth="1.5" />
          <line x1="-20" y1={sideHeight} x2="-8" y2={sideHeight} stroke="#2f312c" strokeWidth="1.5" />
          <text
            x="-26"
            y={sideHeight / 2}
            textAnchor="middle"
            className="dumpster-svg-label"
            dominantBaseline="middle"
            transform={`rotate(-90 -26 ${sideHeight / 2})`}
          >
            {formatFeetMeasurement(height)}
          </text>
          <text x="0" y={sideHeight + 18} className="dumpster-view-label">
            Side view
          </text>
        </g>

        <g transform="translate(32 188)">
          <rect x="0" y="0" width={topWidth} height={topHeight} rx="4" fill={`url(#body-${size.id})`} stroke="#0b3329" strokeWidth="3" />
          <rect x="10" y="10" width={topWidth - 20} height={topHeight - 20} fill="#13614d" opacity="0.92" />
          <line x1="0" y1="-14" x2={topWidth} y2="-14" stroke="#2f312c" strokeWidth="1.5" />
          <line x1="0" y1="-20" x2="0" y2="-8" stroke="#2f312c" strokeWidth="1.5" />
          <line x1={topWidth} y1="-20" x2={topWidth} y2="-8" stroke="#2f312c" strokeWidth="1.5" />
          <text x={topWidth / 2} y="-24" textAnchor="middle" className="dumpster-svg-label">
            {formatFeetMeasurement(length)}
          </text>
          <line x1="-14" y1="0" x2="-14" y2={topHeight} stroke="#2f312c" strokeWidth="1.5" />
          <line x1="-20" y1="0" x2="-8" y2="0" stroke="#2f312c" strokeWidth="1.5" />
          <line x1="-20" y1={topHeight} x2="-8" y2={topHeight} stroke="#2f312c" strokeWidth="1.5" />
          <text
            x="-26"
            y={topHeight / 2}
            textAnchor="middle"
            className="dumpster-svg-label"
            dominantBaseline="middle"
            transform={`rotate(-90 -26 ${topHeight / 2})`}
          >
            {formatFeetMeasurement(width)}
          </text>
          <text x="0" y={topHeight + 18} className="dumpster-view-label">
            Top view
          </text>
        </g>

        <g transform={`translate(${288 + Math.max(0, (length - 18) * 1.5)} 188)`}>
          <rect x="0" y="0" width={rearWidth} height={rearHeight} rx="4" fill={`url(#body-${size.id})`} stroke="#0b3329" strokeWidth="3" />
          <line x1={rearWidth / 2} y1="2" x2={rearWidth / 2} y2={rearHeight - 2} stroke="#0b3329" strokeWidth="3" />
          <line x1="8" y1={rearHeight * 0.34} x2={rearWidth - 8} y2={rearHeight * 0.34} stroke="#0b3329" strokeWidth="2.5" />
          <line x1="8" y1={rearHeight * 0.68} x2={rearWidth - 8} y2={rearHeight * 0.68} stroke="#0b3329" strokeWidth="2.5" />
          <path d={`M${rearWidth * 0.62} ${rearHeight - 18} l16 0`} stroke="#0b3329" strokeWidth="3" />
          <line x1="0" y1="-14" x2={rearWidth} y2="-14" stroke="#2f312c" strokeWidth="1.5" />
          <line x1="0" y1="-20" x2="0" y2="-8" stroke="#2f312c" strokeWidth="1.5" />
          <line x1={rearWidth} y1="-20" x2={rearWidth} y2="-8" stroke="#2f312c" strokeWidth="1.5" />
          <text x={rearWidth / 2} y="-24" textAnchor="middle" className="dumpster-svg-label">
            {profile.doorOpening}
          </text>
          <text x="0" y={rearHeight + 18} className="dumpster-view-label">
            Rear gate
          </text>
        </g>
      </svg>

      <div className="blueprint-meta">
        <div className="blueprint-meta-pill">
          <strong>Floor</strong>
          <span>{profile.floor}</span>
        </div>
        <div className="blueprint-meta-pill">
          <strong>Walls</strong>
          <span>{profile.sideWall}</span>
        </div>
        <div className="blueprint-meta-pill">
          <strong>Posts</strong>
          <span>{profile.posts}</span>
        </div>
        <div className="blueprint-meta-pill">
          <strong>Gate</strong>
          <span>{profile.gate}</span>
        </div>
      </div>
    </div>
  );
}

function parseContainerDimensions(dimensionsFeet: string, cubicYards: number) {
  const match = dimensionsFeet.match(/(\d+(?:\.\d+)?)' L x (\d+(?:\.\d+)?)' W x (\d+(?:\.\d+)?)' H/);
  return {
    length: Number(match?.[1] ?? Math.max(12, cubicYards * 0.75)),
    width: Number(match?.[2] ?? 8),
    height: Number(match?.[3] ?? Math.max(4, cubicYards / 6)),
  };
}

function formatFeetMeasurement(value: number) {
  const totalInches = Math.round(value * 12);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'-${String(inches).padStart(2, "0")}"`;
}

function getBlueprintProfile(size: DumpsterSize) {
  if (size.cubicYards <= 10) {
    return {
      floor: "7 GA floor pan",
      sideWall: "10 GA side panels",
      posts: `3"x3" rib posts`,
      gate: "Walk-in rear gate",
      doorOpening: `8'-0"`,
    };
  }

  if (size.cubicYards <= 15) {
    return {
      floor: "7 GA base / sides",
      sideWall: "10 GA panel walls",
      posts: `3"x4" rib posts`,
      gate: "Easy-load tailgate",
      doorOpening: `8'-0"`,
    };
  }

  if (size.cubicYards <= 20) {
    return {
      floor: "7 GA contractor floor",
      sideWall: "10 GA reinforced sides",
      posts: `3"x4" upright posts`,
      gate: "Full swing rear gate",
      doorOpening: `8'-0"`,
    };
  }

  return {
    floor: "7 GA heavy-duty floor",
    sideWall: "7 GA high-wall body",
    posts: `3"x4" structural posts`,
    gate: "Commercial swing gate",
    doorOpening: `8'-0"`,
  };
}

function getDumpsterImageTuning(sizeId: string) {
  switch (sizeId) {
    case "ten-yard":
      return { scale: 1.08, width: "88%", offsetX: "0%", offsetY: "3%" };
    case "fifteen-yard":
      return { scale: 1.06, width: "91%", offsetX: "0%", offsetY: "2%" };
    case "twenty-yard":
      return { scale: 1.06, width: "91%", offsetX: "0%", offsetY: "2%" };
    case "forty-yard":
      return { scale: 0.96, width: "97%", offsetX: "0%", offsetY: "0%" };
    default:
      return { scale: 1, width: "92%", offsetX: "0%", offsetY: "0%" };
  }
}

function humanize(input: string) {
  return input
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase())
    .trim();
}
