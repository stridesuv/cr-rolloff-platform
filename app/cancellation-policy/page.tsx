export const metadata = {
  title: "Cancellation Policy",
};

export default function CancellationPolicyPage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero legal-page">
        <div>
          <div className="eyebrow">Legal</div>
          <h1>Cancellation Policy</h1>
          <p className="subheadline">
            Cancellation timing, minimum charges, and wait-time handling vary by trip type, service class, and
            membership plan.
          </p>
        </div>
      </section>
      <section className="panel legal-content">
        <h2>Standard reservations</h2>
        <p>Reservations canceled too close to the scheduled pickup time may incur a minimum charge or a partial trip charge.</p>
        <h2>Airport arrivals</h2>
        <p>
          Airport reservations may include monitored grace periods. Additional waiting time or meet-and-greet service
          may be billed where applicable.
        </p>
        <h2>Hourly and event bookings</h2>
        <p>
          Hourly, event, and multi-vehicle reservations may require longer notice and may be subject to stronger
          cancellation protection for the scheduled equipment and staff.
        </p>
        <h2>No-shows</h2>
        <p>No-shows may be billed at the applicable minimum trip or reserved-service amount.</p>
      </section>
    </main>
  );
}
