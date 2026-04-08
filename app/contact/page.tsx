import Link from "next/link";
import { ContactQuoteForm } from "@/components/marketing/contact-quote-form";

const pathways = [
  {
    title: "Residential booking help",
    copy: "For homeowners who need help choosing the right container size, schedule, or material type.",
  },
  {
    title: "Contractor account setup",
    copy: "For builders, roofers, and repeat customers who need multi-jobsite coordination and billing support.",
  },
  {
    title: "Commercial and special requests",
    copy: "For office clean-outs, urgent haul requests, swaps, relocates, and custom pricing questions.",
  },
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; booking?: string }>;
}) {
  const { topic, booking } = await searchParams;

  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero website-contact-hero">
        <div>
          <div className="eyebrow">Contact and quotes</div>
          <h1>Tell C&amp;R what kind of container service you need.</h1>
          <p className="subheadline">
            Use this form for booking help, contractor setup, pricing questions, service-area checks, or anything the
            office team should review before dispatch.
          </p>
        </div>
        <div className="marketing-chip-column">
          {pathways.map((pathway) => (
            <div className="panel marketing-info-card" key={pathway.title}>
              <strong>{pathway.title}</strong>
              <span className="meta">{pathway.copy}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="website-section website-contact-grid">
        <ContactQuoteForm topic={topic} booking={booking} />
        <div className="panel website-copy-card">
          <div className="eyebrow">Direct paths</div>
          <h2>Need something immediate?</h2>
          <p className="subheadline">
            If you already know the container size and service window you need, go straight into the booking flow or
            open your customer portal to manage an existing order.
          </p>
          <div className="actions">
            <Link href="/book" className="button">
              Book a container
            </Link>
            <Link href="/portal-access" className="button-secondary">
              Open portal
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
