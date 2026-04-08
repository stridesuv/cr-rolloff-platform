export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero legal-page">
        <div>
          <div className="eyebrow">Legal</div>
          <h1>Privacy Policy</h1>
          <p className="subheadline">
            C&amp;R Container Services collects only the personal, service, jobsite, and billing information required to
            fulfill container bookings, support customer accounts, and operate dispatch safely and lawfully.
          </p>
        </div>
      </section>
      <section className="panel legal-content">
        <h2>Information we collect</h2>
        <p>
          We collect booking details, service addresses, jobsite notes, uploaded photos, payment references, and
          communications submitted through the website or office team.
        </p>
        <h2>How we use it</h2>
        <p>
          We use this information to quote, confirm, dispatch, monitor, invoice, and support container rentals,
          pickups, swaps, relocates, and customer service matters.
        </p>
        <h2>Sharing</h2>
        <p>
          We share information only with the operational vendors required to deliver service, including payment,
          mapping, communications, and hosting providers.
        </p>
        <h2>Retention</h2>
        <p>
          Booking and billing records are retained for service, legal, operational, and tax obligations. You may
          request updates to your profile information through office support.
        </p>
      </section>
    </main>
  );
}
