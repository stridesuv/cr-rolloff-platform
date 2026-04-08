"use client";

import { useState } from "react";

const requestTypes = [
  { value: "GENERAL", label: "General inquiry" },
  { value: "MEMBERSHIP", label: "Residential booking help" },
  { value: "CORPORATE", label: "Contractor or commercial account" },
  { value: "EVENT", label: "Special service request" },
] as const;

export function ContactQuoteForm({
  topic,
  booking,
}: {
  topic?: string;
  booking?: string;
}) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    company: "",
    requestType: "GENERAL",
    travelNeed: booking ? `Booking ${booking}: ` : "",
  });
  const [state, setState] = useState<"idle" | "submitting" | "success" | "error">("idle");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");

    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (!response.ok) {
      setState("error");
      return;
    }

    setState("success");
    setForm({
      fullName: "",
      email: "",
      phone: "",
      company: "",
      requestType: "GENERAL",
      travelNeed: booking ? `Booking ${booking}: ` : "",
    });
  }

  return (
    <form className="panel quote-form" onSubmit={handleSubmit}>
      <div className="quote-form-grid">
        <label className="field">
          <span>Full name</span>
          <input
            value={form.fullName}
            onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
            placeholder="Full name"
            required
          />
        </label>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            placeholder="you@company.com"
            required
          />
        </label>
        <label className="field">
          <span>Phone</span>
          <input
            value={form.phone}
            onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
            placeholder="+1 (212) 555-0100"
            required
          />
        </label>
        <label className="field">
          <span>Company</span>
          <input
            value={form.company}
            onChange={(event) => setForm((current) => ({ ...current, company: event.target.value }))}
            placeholder="Optional"
          />
        </label>
      </div>

      <label className="field">
        <span>Request type</span>
        <select
          value={form.requestType}
          onChange={(event) => setForm((current) => ({ ...current, requestType: event.target.value }))}
        >
          {requestTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Tell us what you need</span>
        <textarea
          value={form.travelNeed}
          onChange={(event) => setForm((current) => ({ ...current, travelNeed: event.target.value }))}
          placeholder={
            topic?.includes("support")
              ? "Describe the issue, timing, and anything dispatch should know..."
              : "Container size, address, material type, date needed, or anything the office team should quote..."
          }
          rows={5}
          required
        />
      </label>

      <div className="quote-form-footer">
        <button className="button" type="submit" disabled={state === "submitting"}>
          {state === "submitting" ? "Sending..." : "Send request"}
        </button>
        {state === "success" ? (
          <span className="meta success-copy">Request received. A C&amp;R team member will follow up shortly.</span>
        ) : null}
        {state === "error" ? (
          <span className="meta error-copy">We could not route your request. Please try again or contact the office directly.</span>
        ) : null}
      </div>
    </form>
  );
}
