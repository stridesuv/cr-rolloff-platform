export const metadata = {
  title: "Service Area",
};

const serviceAreaGroups = [
  {
    title: "Primary coverage",
    items: ["Bethlehem", "Allentown", "Easton", "Nazareth", "Hellertown"],
  },
  {
    title: "Extended service zone",
    items: ["Lehigh Valley", "Northampton County", "Carbon County by request", "Monroe County by request"],
  },
  {
    title: "Special handling coverage",
    items: ["Construction sites", "Commercial clean-outs", "Residential driveway drop-offs", "Contractor multi-site service"],
  },
];

export default function ServiceAreaPage() {
  return (
    <main className="page-shell website-shell">
      <section className="website-page-hero">
        <div>
          <div className="eyebrow">Coverage</div>
          <h1>Service area for roll-off dumpster delivery, pickup, and swap service.</h1>
          <p className="subheadline">
            C&R Container Services covers the Lehigh Valley for fast residential, contractor, and commercial container
            service, with extended-area dispatch available by request.
          </p>
        </div>
      </section>

      <section className="website-section">
        <div className="membership-landing-grid">
          {serviceAreaGroups.map((group) => (
            <article className="panel membership-landing-card" key={group.title}>
              <h2>{group.title}</h2>
              <div className="marketing-chip-column">
                {group.items.map((item) => (
                  <div className="website-benefit-row" key={item}>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
