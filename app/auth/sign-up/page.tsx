import Link from "next/link";

export const metadata = {
  title: "Get Started",
};

export default function SignUpPage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero">
        <div>
          <div className="eyebrow">Get started</div>
          <h1>Start with booking, not a complicated signup flow.</h1>
          <p className="subheadline">
            C&amp;R customers can book first and open the portal from the same confirmation details. Internal ops access
            is provisioned by the office team.
          </p>
        </div>
      </section>

      <section className="website-section content-grid">
        <article className="panel website-copy-card">
          <div className="eyebrow">Customers</div>
          <h2>Book a container in minutes.</h2>
          <p className="meta">
            Compare sizes, choose dates, upload site photos, and create a live booking record that the office sees
            right away.
          </p>
          <div className="actions">
            <Link href="/book" className="button">
              Book a container
            </Link>
            <Link href="/portal-access" className="button-ghost">
              Open existing booking
            </Link>
          </div>
        </article>

        <article className="panel website-copy-card">
          <div className="eyebrow">Office-managed access</div>
          <h2>Dispatch, driver, and billing logins.</h2>
          <p className="meta">
            Drivers, dispatchers, office staff, and admins are added through internal operations controls rather than a
            public sign-up page.
          </p>
          <div className="actions">
            <Link href="/ops/login" className="button">
              Internal ops login
            </Link>
            <Link href="/contact" className="button-ghost">
              Contact the office
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
