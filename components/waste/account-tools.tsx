"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CustomerRecord } from "@/lib/waste-platform";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function SessionLogoutButton({
  variant,
  className = "button-ghost",
}: {
  variant: "admin" | "portal";
  className?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={className}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await fetch(variant === "admin" ? "/api/waste/session/admin" : "/api/waste/session/portal", {
            method: "DELETE",
          });
          router.push(variant === "admin" ? "/ops/login" : "/portal-access");
          router.refresh();
        })
      }
    >
      {isPending ? "Signing out..." : "Sign out"}
    </button>
  );
}

export function AdminPasswordResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">Reset admin password</div>
          <h2>Create a new office password</h2>
        </div>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>New password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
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

              if (password.length < 8) {
                setMessage("Passwords must be at least 8 characters.");
                return;
              }

              if (password !== confirmPassword) {
                setMessage("Passwords do not match.");
                return;
              }

              const response = await fetch("/api/waste/session/admin/reset", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password }),
              });
              const payload = (await response.json()) as { error?: string; next?: string };

              if (!response.ok || !payload.next) {
                setMessage(payload.error ?? "Unable to reset that password.");
                return;
              }

              router.push(payload.next);
              router.refresh();
            })
          }
        >
          {isPending ? "Saving..." : "Save new password"}
        </button>
      </div>

      {message ? <div className="inline-error">{message}</div> : null}
    </div>
  );
}

export function SupabasePasswordRecoveryForm({
  nextPath = "/ops/login",
}: {
  nextPath?: string;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">Supabase recovery</div>
          <h2>Set a new office password</h2>
        </div>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>New password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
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

              if (password.length < 8) {
                setMessage("Passwords must be at least 8 characters.");
                return;
              }

              if (password !== confirmPassword) {
                setMessage("Passwords do not match.");
                return;
              }

              const supabase = createBrowserSupabaseClient();
              const { error } = await supabase.auth.updateUser({ password });

              if (error) {
                setMessage(error.message);
                return;
              }

              router.push(nextPath);
              router.refresh();
            })
          }
        >
          {isPending ? "Saving..." : "Save new password"}
        </button>
      </div>

      {message ? <div className="inline-error">{message}</div> : null}
    </div>
  );
}

export function PortalAccountSettings({
  tenantSlug,
  customer,
}: {
  tenantSlug: string;
  customer: CustomerRecord;
}) {
  const router = useRouter();
  const [name, setName] = useState(customer.name);
  const [company, setCompany] = useState(customer.company ?? "");
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone);
  const [bookingEmails, setBookingEmails] = useState(customer.notificationPreferences?.bookingEmails ?? true);
  const [smsUpdates, setSmsUpdates] = useState(customer.notificationPreferences?.smsUpdates ?? true);
  const [invoiceReminders, setInvoiceReminders] = useState(customer.notificationPreferences?.invoiceReminders ?? true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function refreshAfter(action: () => Promise<void>) {
    setError(null);
    setMessage(null);

    try {
      await action();
      startTransition(() => router.refresh());
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to save account settings.");
    }
  }

  return (
    <div className="card section-card">
      <div className="section-header">
        <div>
          <div className="eyebrow">Account settings</div>
          <h2>Profile and notifications</h2>
        </div>
      </div>

      <div className="profile-settings-grid">
        <div className="profile-photo-panel">
          <div className="profile-photo-frame">
            {customer.profilePhotoUrl ? (
              <Image src={customer.profilePhotoUrl} alt={customer.name} fill sizes="120px" className="profile-avatar-image" />
            ) : (
              <span>{customer.name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <label className="button-secondary profile-upload-button">
            Upload photo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (!file) {
                  return;
                }

                void refreshAfter(async () => {
                  const formData = new FormData();
                  formData.set("tenantSlug", tenantSlug);
                  formData.set("file", file);

                  const response = await fetch("/api/waste/profile", {
                    method: "POST",
                    body: formData,
                  });
                  const payload = (await response.json()) as { error?: string };

                  if (!response.ok) {
                    throw new Error(payload.error ?? "Unable to upload photo.");
                  }

                  setMessage("Profile photo updated.");
                });
              }}
            />
          </label>
          {customer.profilePhotoUrl ? (
            <button
              type="button"
              className="button-ghost"
              onClick={() =>
                void refreshAfter(async () => {
                  const response = await fetch(`/api/waste/profile?tenantSlug=${encodeURIComponent(tenantSlug)}`, {
                    method: "DELETE",
                  });
                  const payload = (await response.json()) as { error?: string };

                  if (!response.ok) {
                    throw new Error(payload.error ?? "Unable to remove photo.");
                  }

                  setMessage("Profile photo removed.");
                })
              }
            >
              Remove photo
            </button>
          ) : null}
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="field">
            <span>Company</span>
            <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Optional contractor or business name" />
          </label>
          <label className="field">
            <span>Email</span>
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} />
          </label>
        </div>
      </div>

      <div className="chip-group">
        <button type="button" className={`chip-button ${bookingEmails ? "active" : ""}`} onClick={() => setBookingEmails((value) => !value)}>
          Booking emails
        </button>
        <button type="button" className={`chip-button ${smsUpdates ? "active" : ""}`} onClick={() => setSmsUpdates((value) => !value)}>
          SMS updates
        </button>
        <button type="button" className={`chip-button ${invoiceReminders ? "active" : ""}`} onClick={() => setInvoiceReminders((value) => !value)}>
          Invoice reminders
        </button>
      </div>

      <div className="hero-actions">
        <button
          type="button"
          className="button-primary"
          disabled={isPending}
          onClick={() =>
            void refreshAfter(async () => {
              const response = await fetch("/api/waste/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  tenantSlug,
                  name,
                  company,
                  email,
                  phone,
                  notificationPreferences: {
                    bookingEmails,
                    smsUpdates,
                    invoiceReminders,
                  },
                }),
              });
              const payload = (await response.json()) as { error?: string };

              if (!response.ok) {
                throw new Error(payload.error ?? "Unable to update account settings.");
              }

              setMessage("Account settings saved.");
            })
          }
        >
          {isPending ? "Saving..." : "Save account settings"}
        </button>
      </div>

      {message ? <div className="inline-success">{message}</div> : null}
      {error ? <div className="inline-error">{error}</div> : null}
    </div>
  );
}
