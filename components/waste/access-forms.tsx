"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function PortalAccessForm({
  tenantSlug,
  initialEmail = "",
  initialOrderNumber = "",
  nextPath = "/portal",
  useSupabaseAuth = false,
}: {
  tenantSlug: string;
  initialEmail?: string;
  initialOrderNumber?: string;
  nextPath?: string;
  useSupabaseAuth?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [mode, setMode] = useState<"lookup" | "sign-in" | "register">(useSupabaseAuth ? "sign-in" : "lookup");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">Customer access</div>
          <h2>Open your rental portal</h2>
        </div>
      </div>

      {useSupabaseAuth ? (
        <div className="hero-actions">
          <button type="button" className={mode === "sign-in" ? "button-primary" : "button-ghost"} onClick={() => setMode("sign-in")}>
            Sign in
          </button>
          <button type="button" className={mode === "register" ? "button-primary" : "button-ghost"} onClick={() => setMode("register")}>
            Create portal login
          </button>
        </div>
      ) : null}

      <div className="form-grid">
        <label className="field">
          <span>Email address</span>
          <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Invoice email" />
        </label>
        {useSupabaseAuth ? (
          <label className="field">
            <span>{mode === "register" ? "Create password" : "Password"}</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === "register" ? "Create a portal password" : "Enter your portal password"}
            />
          </label>
        ) : null}
        <label className="field">
          <span>{useSupabaseAuth ? "Order number (first login only)" : "Order number"}</span>
          <input
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value.toUpperCase())}
            placeholder="Example: CR-2604001"
          />
        </label>
      </div>

      <div className="hero-actions">
        <button
          type="button"
          className="button-primary"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              setMessage(null);

              const endpoint =
                useSupabaseAuth && mode === "register"
                  ? "/api/waste/session/portal/register"
                  : "/api/waste/session/portal";
              const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  tenantSlug,
                  email,
                  password: useSupabaseAuth ? password : undefined,
                  orderNumber,
                  nextPath,
                }),
              });
              const payload = (await response.json()) as { error?: string; next?: string };

              if (!response.ok || !payload.next) {
                setMessage(payload.error ?? "We could not verify that portal request.");
                return;
              }

              router.push(payload.next);
              router.refresh();
            })
          }
        >
          {isPending ? "Opening..." : mode === "register" ? "Create portal login" : "Open portal"}
        </button>
      </div>

      <div className="summary-list compact">
        <div className="summary-row">
          <span>
            {useSupabaseAuth
              ? "Use your booking email to sign in. First-time customers can create a portal login from the order number on their confirmation."
              : "Use the same email and order number from your booking confirmation."}
          </span>
        </div>
        <div className="summary-row">
          <span>Once verified, you can request pickup, swap-outs, extensions, and view invoice status.</span>
        </div>
      </div>

      {message ? <div className="inline-error">{message}</div> : null}
    </div>
  );
}

export function AdminAccessForm({
  tenantSlug,
  initialEmail = "",
  nextPath = "/ops/dashboard",
}: {
  tenantSlug: string;
  initialEmail?: string;
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">Office access</div>
          <h2>Sign in to internal operations</h2>
        </div>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Work email</span>
          <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="dispatch.cr@outlook.com" />
        </label>
        <label className="field">
          <span>Office password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter the office password"
          />
        </label>
      </div>

      <div className="hero-actions">
        <button
          type="button"
          className="button-primary"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              setMessage(null);

              const response = await fetch("/api/waste/session/admin", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tenantSlug, email, password, nextPath }),
              });
              const payload = (await response.json()) as { error?: string; next?: string };

              if (!response.ok || !payload.next) {
                setMessage(payload.error ?? "We could not sign you in.");
                return;
              }

              router.push(payload.next);
              router.refresh();
            })
          }
        >
          {isPending ? "Opening..." : "Open ops workspace"}
        </button>
      </div>

      <div className="summary-list compact">
        <div className="summary-row">
          <span>Admins, dispatchers, and billing staff use the same portal for jobs, invoices, and inventory.</span>
        </div>
      </div>

      <div className="hero-actions">
        <button
          type="button"
          className="button-ghost"
          disabled={isPending || !email}
          onClick={() =>
            startTransition(async () => {
              setMessage(null);
              setResetNotice(null);
              setResetLink(null);

              const response = await fetch("/api/waste/session/admin/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tenantSlug, email }),
              });
              const payload = (await response.json()) as { error?: string; message?: string; resetPath?: string };

              if (!response.ok) {
                setMessage(payload.error ?? "We could not start a reset request.");
                return;
              }

              setResetNotice(payload.message ?? "Reset link created.");
              setResetLink(payload.resetPath ?? null);
            })
          }
        >
          {isPending ? "Please wait..." : "Forgot password?"}
        </button>
        {resetLink ? (
          <Link href={resetLink} className="button-secondary">
            Open reset form
          </Link>
        ) : null}
      </div>

      {message ? <div className="inline-error">{message}</div> : null}
      {resetNotice ? <div className="inline-success">{resetNotice}</div> : null}
    </div>
  );
}
