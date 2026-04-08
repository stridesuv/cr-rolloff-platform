export const metadata = {
  title: "Terms of Service",
};

export default function TermsOfServicePage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero legal-page">
        <div>
          <div className="eyebrow">Legal</div>
          <h1>Terms of Service</h1>
          <p className="subheadline">
            These terms govern use of the C&amp;R Container Services website, customer portal, booking platform, and
            roll-off dumpster rental services.
          </p>
        </div>
      </section>
      <section className="panel legal-content">
        <h2>Bookings</h2>
        <p>
          Bookings are subject to container availability, service-area coverage, pricing confirmation, placement
          conditions, and operational acceptance by C&amp;R Container Services.
        </p>
        <h2>Site conditions</h2>
        <p>
          Customers are responsible for safe and lawful placement conditions, including access, permits when required,
          and compliance with prohibited-material rules. Service may be refused or rescheduled when conditions are
          unsafe or materially different from the booking details.
        </p>
        <h2>Billing</h2>
        <p>
          Rates, add-ons, overages, extra rental days, dry-run fees, relocation charges, and other applicable fees will
          be disclosed in the booking or invoice terms when available and may vary by service type.
        </p>
        <h2>Limitation</h2>
        <p>
          C&amp;R Container Services is not responsible for delays caused by weather, traffic, landfill conditions,
          public restrictions, customer readiness issues, or other events outside its reasonable control.
        </p>
      </section>
    </main>
  );
}
