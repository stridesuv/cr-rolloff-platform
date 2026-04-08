"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

export function OnboardingForm() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [shortName, setShortName] = useState("");
  const [logoText, setLogoText] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [headquarters, setHeadquarters] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#f47b20");
  const [accentColor, setAccentColor] = useState("#163a2f");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleCreateWorkspace() {
    setIsSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/waste/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          shortName,
          logoText,
          contactEmail,
          phone,
          headquarters,
          primaryColor,
          accentColor,
        }),
      });

      const payload = (await response.json()) as { error?: string; tenant?: { slug: string; companyName: string } };

      if (!response.ok || !payload.tenant) {
        throw new Error(payload.error ?? "Unable to create workspace.");
      }

      const nextTenant = payload.tenant;
      setNotice(`${nextTenant.companyName} workspace created.`);
      startTransition(() => {
        router.refresh();
        router.push(`/t/${nextTenant.slug}`);
      });
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create workspace.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">Launch a workspace</div>
          <h2>Create a new tenant</h2>
        </div>
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Company name</span>
          <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="Acme Roll-Off" />
        </label>
        <label className="field">
          <span>Short name</span>
          <input value={shortName} onChange={(event) => setShortName(event.target.value)} placeholder="Acme Waste" />
        </label>
        <label className="field">
          <span>Logo text</span>
          <input value={logoText} onChange={(event) => setLogoText(event.target.value)} placeholder="ACME" />
        </label>
        <label className="field">
          <span>Dispatch email</span>
          <input value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="dispatch@acme.com" />
        </label>
        <label className="field">
          <span>Phone</span>
          <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="(555) 555-0100" />
        </label>
        <label className="field">
          <span>Headquarters</span>
          <input value={headquarters} onChange={(event) => setHeadquarters(event.target.value)} placeholder="123 Yard Lane, Columbus, OH" />
        </label>
        <label className="field">
          <span>Primary color</span>
          <input type="color" value={primaryColor} onChange={(event) => setPrimaryColor(event.target.value)} />
        </label>
        <label className="field">
          <span>Accent color</span>
          <input type="color" value={accentColor} onChange={(event) => setAccentColor(event.target.value)} />
        </label>
      </div>
      <div className="hero-actions">
        <button className="button-primary" type="button" disabled={isSubmitting} onClick={handleCreateWorkspace}>
          {isSubmitting ? "Creating..." : "Create workspace"}
        </button>
      </div>
      {notice ? <div className="inline-success">{notice}</div> : null}
      {error ? <div className="inline-error">{error}</div> : null}
    </div>
  );
}
