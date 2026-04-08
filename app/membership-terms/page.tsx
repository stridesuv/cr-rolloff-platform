export const metadata = {
  title: "Account And Billing Terms",
};

export default function MembershipTermsPage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero legal-page">
        <div>
          <div className="eyebrow">Legal</div>
          <h1>Account and billing terms</h1>
          <p className="subheadline">
            Customer portal access, contractor billing arrangements, deposits, and recurring service terms are handled
            under the active C&amp;R Container Services agreement.
          </p>
        </div>
      </section>
      <section className="panel legal-content">
        <h2>Account access</h2>
        <p>
          Customer portal access is tied to the booking email address and order information provided at checkout or by
          the office team. Internal operations access is provisioned separately for office staff, dispatchers, and
          drivers.
        </p>
        <h2>Deposits and payment terms</h2>
        <p>
          Orders may require payment in full, a deposit, or approved net terms depending on the account type, service
          scope, and pricing agreement. Overages, extensions, contamination charges, and added services may be billed
          after delivery.
        </p>
        <h2>Recurring contractor service</h2>
        <p>
          Contractor and commercial pricing programs apply only to the approved account and service locations on file.
          Rebookings, custom rates, and scheduled swaps follow the current agreement unless updated in writing by
          C&amp;R.
        </p>
        <h2>Changes and cancellations</h2>
        <p>
          Booking changes remain subject to inventory, routing, and service-area availability. Same-day edits, failed
          delivery attempts, permit issues, and blocked access may result in additional charges under the current
          service terms.
        </p>
      </section>
    </main>
  );
}
