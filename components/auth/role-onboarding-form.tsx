"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { AccountApplication } from "@/types/domain";
import { writeOnboardingComplete, writeStoredRole } from "@/lib/client-session";

type OnboardingRole = "CUSTOMER" | "DRIVER" | "SECURITY";

const roleCopy: Record<
  OnboardingRole,
  {
    title: string;
    subtitle: string;
    approvalNote: string;
  }
> = {
  CUSTOMER: {
    title: "Customer onboarding",
    subtitle: "Set up a premium rider profile with saved preferences, payment setup, and favorite destinations.",
    approvalNote: "Customer accounts go live immediately after signup.",
  },
  DRIVER: {
    title: "Driver onboarding",
    subtitle: "Submit your chauffeur profile, licensing, and operating preferences for dispatch review.",
    approvalNote: "Driver accounts stay pending until an admin approves the application.",
  },
  SECURITY: {
    title: "Security onboarding",
    subtitle: "Apply as a vetted protection specialist for high-profile and secured StRide bookings.",
    approvalNote: "Security accounts require manual admin approval before activation.",
  },
};

interface RoleOnboardingFormProps {
  role: OnboardingRole;
}

export function RoleOnboardingForm({ role }: RoleOnboardingFormProps) {
  const router = useRouter();
  const copy = roleCopy[role];
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [notes, setNotes] = useState("");
  const [experienceSummary, setExperienceSummary] = useState("");
  const [vehiclePreference, setVehiclePreference] = useState("");
  const [licenseClass, setLicenseClass] = useState("");
  const [securityLicense, setSecurityLicense] = useState("");
  const [backgroundCheckConsent, setBackgroundCheckConsent] = useState(role !== "CUSTOMER");
  const [result, setResult] = useState<AccountApplication | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const destinationHref = useMemo(() => {
    if (role === "CUSTOMER") {
      return "/customer/book";
    }
    return "/auth/sign-in";
  }, [role]);

  function handleSubmit() {
    setMessage(null);

    startTransition(async () => {
      try {
        const endpoint = role === "CUSTOMER" ? "/api/auth/register" : "/api/account-applications";
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...(role === "CUSTOMER"
              ? {
                  fullName,
                  email,
                  phone,
                  password,
                  city,
                  notes,
                }
              : {
                  role,
                  fullName,
                  email,
                  phone,
                  city,
                  notes,
                  experienceSummary,
                  vehiclePreference: role === "DRIVER" ? vehiclePreference : undefined,
                  licenseClass: role === "DRIVER" ? licenseClass : undefined,
                  securityLicense: role === "SECURITY" ? securityLicense : undefined,
                  backgroundCheckConsent,
                }),
          }),
        });
        const data = (await response.json()) as {
          application?: AccountApplication;
          account?: { email: string; name: string };
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error ?? "Unable to submit application");
        }

        if (role === "CUSTOMER") {
          setMessage("Account created. You can continue straight into booking.");
          writeOnboardingComplete(true);
          writeStoredRole("CUSTOMER");
          router.push("/customer/book");
          return;
        }

        if (!data.application) {
          throw new Error("Unable to submit application");
        }

        setResult(data.application);
        setMessage("Application submitted. An admin must approve this account before it can go live.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Unable to submit the onboarding form right now.");
      }
    });
  }

  return (
    <div className="dashboard-grid">
      <div className="panel">
        <div className="eyebrow">{role.toLowerCase()} onboarding</div>
        <h1 className="headline" style={{ fontSize: "3.2rem" }}>
          {copy.title}
        </h1>
        <p className="subheadline">{copy.subtitle}</p>
        <div className="inline-note">
          <strong>Approval flow</strong>
          <span>{copy.approvalNote}</span>
        </div>
      </div>

      <div className="panel">
        <div className="form-grid">
          <div className="grid-two">
            <div className="field">
              <label htmlFor="fullName">Full name</label>
              <input id="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" />
            </div>
          </div>

          <div className="grid-two">
            <div className="field">
              <label htmlFor="phone">Phone</label>
              <input id="phone" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+1 (212) 555-0100" />
            </div>
            <div className="field">
              <label htmlFor="city">City</label>
              <input id="city" value={city} onChange={(event) => setCity(event.target.value)} placeholder="New York, NY" />
            </div>
          </div>

          {role === "CUSTOMER" ? (
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
              />
            </div>
          ) : null}

          {role === "DRIVER" ? (
            <div className="grid-two">
              <div className="field">
                <label htmlFor="vehiclePreference">Vehicle preference</label>
                <input
                  id="vehiclePreference"
                  value={vehiclePreference}
                  onChange={(event) => setVehiclePreference(event.target.value)}
                  placeholder="Luxury SUV, executive sedan, sprinter"
                />
              </div>
              <div className="field">
                <label htmlFor="licenseClass">License / certifications</label>
                <input
                  id="licenseClass"
                  value={licenseClass}
                  onChange={(event) => setLicenseClass(event.target.value)}
                  placeholder="TLC, Class E, airport certifications"
                />
              </div>
            </div>
          ) : null}

          {role === "SECURITY" ? (
            <div className="field">
              <label htmlFor="securityLicense">Security license</label>
              <input
                id="securityLicense"
                value={securityLicense}
                onChange={(event) => setSecurityLicense(event.target.value)}
                placeholder="License number and jurisdiction"
              />
            </div>
          ) : null}

          {role !== "CUSTOMER" ? (
            <>
              <div className="field">
                <label htmlFor="experienceSummary">Experience summary</label>
                <textarea
                  id="experienceSummary"
                  value={experienceSummary}
                  onChange={(event) => setExperienceSummary(event.target.value)}
                />
              </div>
              <label className="check-card">
                <input
                  type="checkbox"
                  checked={backgroundCheckConsent}
                  onChange={() => setBackgroundCheckConsent((current) => !current)}
                />
                <span>I consent to admin review and background verification.</span>
              </label>
            </>
          ) : null}

          <div className="field">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={role === "CUSTOMER" ? "Tell us any pickup or service preferences." : "Add anything operations should know."}
            />
          </div>
        </div>

        <div className="actions">
          <button className="button" type="button" disabled={isPending} onClick={handleSubmit}>
            {isPending ? "Submitting..." : role === "CUSTOMER" ? "Create customer account" : `Submit ${role.toLowerCase()} application`}
          </button>
          <Link href="/auth/sign-up" className="button-secondary">
            Back to role selection
          </Link>
        </div>

        {message ? <div className={`inline-note ${result || role === "CUSTOMER" ? "success" : ""}`}>{message}</div> : null}
        {result ? (
          <div className="booking-confirmation-card">
            <div className="split-line">
              <strong>{result.fullName}</strong>
              <span className="pill">{result.status.replaceAll("_", " ")}</span>
            </div>
            <p className="meta">
              Submitted {new Date(result.submittedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </p>
            <p className="meta">{result.email}</p>
            <div className="actions">
              <Link href={destinationHref} className="button-secondary">
                {role === "CUSTOMER" ? "Continue to booking" : "Return to access portal"}
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
