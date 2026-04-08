import Link from "next/link";

export const metadata = {
  title: "Access",
};

export default function SignInPage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero">
        <div>
          <div className="eyebrow">Access</div>
          <h1>Choose the right C&amp;R login.</h1>
          <p className="subheadline">
            Public booking stays separate from internal operations. Customers use the portal, while office staff,
            dispatch, and drivers use the ops workspace.
          </p>
        </div>
      </section>

      <section className="website-section content-grid">
        <article className="panel website-copy-card">
          <div className="eyebrow">Customer portal</div>
          <h2>Open an existing rental or invoice.</h2>
          <p className="meta">
            Use the booking email and order number from your confirmation to check delivery status, request pickup, or
            review billing updates.
          </p>
          <div className="actions">
            <Link href="/portal-access" className="button">
              Customer portal
            </Link>
            <Link href="/book" className="button-ghost">
              New booking
            </Link>
          </div>
        </article>

        <article className="panel website-copy-card">
          <div className="eyebrow">Internal ops</div>
          <h2>Dispatch, driver, billing, and office access.</h2>
          <p className="meta">
            Internal team members sign in through the operations workspace to manage live orders, assignments,
            documents, and invoices.
          </p>
          <div className="actions">
            <Link href="/ops/login" className="button">
              Ops login
            </Link>
            <Link href="/contact" className="button-ghost">
              Request office help
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
