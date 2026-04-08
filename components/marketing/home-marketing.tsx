import Image from "next/image";
import Link from "next/link";
import { HomeQuickBook } from "@/components/customer/home-quick-book";
import { BrandLogo } from "@/components/shared/brand-logo";
import { membershipPlans, vehicles } from "@/lib/data/demo";

const featuredVehicle = vehicles[0] ?? vehicles.find((vehicle) => Boolean(vehicle.imageUrl));
const featuredVehicleImage = featuredVehicle?.imageUrl ?? "/brand/stride-escalade.png";

const quickStats = [
  { label: "Service focus", value: "Airport, executive, and member rides" },
  { label: "Fleet standard", value: "Black luxury SUVs and executive group transport" },
  { label: "Booking style", value: "Book now, schedule later, or reserve hourly" },
];

const serviceHighlights = [
  "Airport transfers timed around departures, arrivals, and meet-and-greet requests.",
  "Executive hourly chauffeur coverage for roadshows, meetings, and evening schedules.",
  "Membership access with preferred rates, concierge support, and priority dispatch.",
  "Protected movement and event transportation for high-profile or multi-stop service.",
];

const trustHighlights = [
  {
    title: "Airport precision",
    copy: "Reserve black SUV transfers for JFK, LaGuardia, Newark, Teterboro, and private aviation terminals.",
  },
  {
    title: "Executive reliability",
    copy: "Built for assistants, family offices, and recurring travelers who need consistency and discretion.",
  },
  {
    title: "Membership convenience",
    copy: "Use Signature or Black Card access to simplify booking, billing, and concierge support.",
  },
];

export function HomeMarketing() {
  if (!featuredVehicle) {
    return (
      <main className="page-shell website-shell">
        <section className="website-page-hero">
          <div>
            <div className="eyebrow">StRide</div>
            <h1>Luxury SUV chauffeur service</h1>
            <p className="subheadline">Fleet content is being updated. Please continue into booking or contact concierge.</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell website-shell">
      <section className="stride-home-hero panel">
        <div className="stride-home-copy">
          <div className="stride-brand-row">
            <BrandLogo href="/" showWordmark size="md" />
            <span className="status-pill" data-tone="accent">Luxury SUV chauffeur service</span>
          </div>
          <div className="eyebrow">Executive black SUV transportation</div>
          <h1>Airport, executive, and membership rides handled with private-car discretion.</h1>
          <p className="subheadline">
            StRide is a premium chauffeur company focused on black SUV transportation for airport transfers, executive
            travel, family logistics, and recurring member service throughout the New York area.
          </p>
          <div className="actions">
            <Link href="/book" className="button">
              Reserve a ride
            </Link>
            <Link href="/memberships" className="button-secondary">
              Explore memberships
            </Link>
            <Link href="/contact" className="button-ghost">
              Request a quote
            </Link>
          </div>
          <div className="stride-stat-grid">
            {quickStats.map((stat) => (
              <div key={stat.label} className="tracking-stat">
                <span className="meta">{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="stride-home-visual">
          <div className="stride-vehicle-card">
            <div className="eyebrow">Flagship vehicle</div>
            <h2>{featuredVehicle.label}</h2>
            <p className="meta">{featuredVehicle.summary}</p>
            <div className="stride-vehicle-image-wrap">
              <Image
                src={featuredVehicleImage}
                alt={featuredVehicle.label}
                fill
                className="stride-vehicle-image"
                sizes="(max-width: 860px) 100vw, 40vw"
              />
            </div>
          </div>

          <div className="stride-driver-card panel">
            <div className="eyebrow">Membership service</div>
            <strong>{membershipPlans[1]?.name ?? "Black Card"}</strong>
            <p className="meta">
              Priority dispatch, preferred pricing, concierge coordination, and a smoother booking path for recurring
              riders and executive assistants.
            </p>
            <div className="tag-row">
              <span className="chip">Priority dispatch</span>
              <span className="chip">Preferred rates</span>
              <span className="chip">Concierge support</span>
            </div>
          </div>
        </div>
      </section>

      <section className="website-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Quick booking</div>
            <h2>Map-first booking from the home screen.</h2>
          </div>
          <p className="section-copy">
            Enter any address, review the route, and submit a reservation request with schedule-later support,
            chauffeur preferences, and premium add-ons.
          </p>
        </div>
        <HomeQuickBook />
      </section>

      <section className="website-section stride-overview-grid">
        <article className="panel stride-overview-card">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Why riders choose StRide</div>
              <h2>Built to feel like a trusted private transportation desk</h2>
            </div>
          </div>
          <div className="marketing-chip-column">
            {trustHighlights.map((item) => (
              <div className="website-benefit-row" key={item.title}>
                <strong>{item.title}</strong>
                <span className="meta">{item.copy}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="panel stride-overview-card">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Service model</div>
              <h2>Built for premium riders, families, and executive teams</h2>
            </div>
          </div>
          <div className="marketing-chip-column">
            {serviceHighlights.map((item) => (
              <div key={item} className="website-benefit-row">
                <span>{item}</span>
              </div>
            ))}
          </div>
          <div className="actions">
            <Link href="/fleet" className="button-secondary">
              View fleet
            </Link>
            <Link href="/memberships" className="button-ghost">
              Explore memberships
            </Link>
            <Link href="/auth/sign-up" className="button-ghost">
              Create account
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
