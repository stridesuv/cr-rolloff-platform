"use client";

import Image from "next/image";
import { ChangeEvent, useEffect, useMemo, useState, useTransition } from "react";
import { Camera, CreditCard, Route, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { Booking, CustomerProfile, MembershipSubscription } from "@/types/domain";
import { BrandLogo } from "@/components/shared/brand-logo";
import { TrackingCards } from "@/components/customer/tracking-cards";

interface ProfileExperienceProps {
  initialProfile: CustomerProfile;
  bookings: Booking[];
  membership: MembershipSubscription;
}

type EditableAddress = CustomerProfile["savedAddresses"][number];
type EditableRoute = CustomerProfile["savedRoutes"][number];

const emptyAddress: EditableAddress = {
  id: "",
  label: "",
  kind: "OTHER",
  line1: "",
  city: "",
  region: "",
  postalCode: "",
};

const emptyRoute: EditableRoute = {
  id: "",
  label: "",
  pickupAddress: "",
  dropoffAddress: "",
  kind: "CUSTOM",
};

function getMembershipTone(status: CustomerProfile["membershipStatus"]) {
  if (status === "BLACK") return "Black Card";
  if (status === "SIGNATURE") return "Signature";
  return "Standard";
}

function getDefaultPaymentMethod(profile: CustomerProfile) {
  return profile.paymentMethodSummaries?.find((method) => method.isDefault) ?? profile.paymentMethodSummaries?.[0] ?? null;
}

export function ProfileExperience({ initialProfile, bookings, membership }: ProfileExperienceProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [newAddress, setNewAddress] = useState<EditableAddress>(emptyAddress);
  const [newRoute, setNewRoute] = useState<EditableRoute>(emptyRoute);
  const [saved, setSaved] = useState(false);
  const [saving, startSaving] = useTransition();
  const [uploadingPhoto, startPhotoUpload] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    if (!saved) return;
    const timeout = window.setTimeout(() => setSaved(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [saved]);

  const hasMembership = membership.planName !== "No active plan";
  const defaultPaymentMethod = getDefaultPaymentMethod(profile);
  const totalSpend = useMemo(
    () => bookings.reduce((sum, booking) => sum + (booking.finalFare ?? booking.estimatedFare ?? 0), 0),
    [bookings],
  );
  const upcomingTrips = bookings.filter((booking) =>
    ["REQUESTED", "CONFIRMED", "ASSIGNED", "CHAUFFEUR_EN_ROUTE", "ARRIVED", "IN_PROGRESS", "TRIP_IN_PROGRESS"].includes(
      booking.status,
    ),
  ).length;
  const recentBookings = bookings.slice(0, 3);
  const walletEntries = membership.ledger ?? [];

  function persistProfile(nextProfile: CustomerProfile) {
    setProfile(nextProfile);
  }

  function updateUserField(field: "name" | "phone", value: string) {
    persistProfile({
      ...profile,
      user: {
        ...profile.user,
        [field]: value,
      },
    });
  }

  function updateProfileField(field: "firstName" | "lastName" | "notes", value: string) {
    persistProfile({
      ...profile,
      [field]: value,
    });
  }

  function updatePreference(field: keyof CustomerProfile["preferences"], value: string) {
    persistProfile({
      ...profile,
      preferences: {
        ...profile.preferences,
        [field]: value,
      },
    });
  }

  function updateAddress(id: string, field: keyof EditableAddress, value: string) {
    persistProfile({
      ...profile,
      savedAddresses: profile.savedAddresses.map((address) => (address.id === id ? { ...address, [field]: value } : address)),
    });
  }

  function addAddress() {
    if (!newAddress.label.trim() || !newAddress.line1.trim()) return;
    persistProfile({
      ...profile,
      savedAddresses: [
        ...profile.savedAddresses,
        {
          ...newAddress,
          id: `addr-${Date.now()}`,
        },
      ],
    });
    setNewAddress(emptyAddress);
  }

  function removeAddress(id: string) {
    persistProfile({
      ...profile,
      savedAddresses: profile.savedAddresses.filter((address) => address.id !== id),
    });
  }

  function updateRoute(id: string, field: keyof EditableRoute, value: string) {
    persistProfile({
      ...profile,
      savedRoutes: profile.savedRoutes.map((route) => (route.id === id ? { ...route, [field]: value } : route)),
    });
  }

  function addRoute() {
    if (!newRoute.label.trim() || !newRoute.pickupAddress.trim() || !newRoute.dropoffAddress.trim()) return;
    persistProfile({
      ...profile,
      savedRoutes: [
        ...profile.savedRoutes,
        {
          ...newRoute,
          id: `route-${Date.now()}`,
        },
      ],
    });
    setNewRoute(emptyRoute);
  }

  function removeRoute(id: string) {
    persistProfile({
      ...profile,
      savedRoutes: profile.savedRoutes.filter((route) => route.id !== id),
    });
  }

  function saveProfile() {
    startSaving(async () => {
      setSaveError(null);

      try {
        const response = await fetch("/api/customer/profile", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: profile.user.name,
            firstName: profile.firstName ?? "",
            lastName: profile.lastName ?? "",
            phone: profile.user.phone,
            profileImageUrl: profile.profileImageUrl ?? null,
            preferences: profile.preferences,
            savedAddresses: profile.savedAddresses,
            savedRoutes: profile.savedRoutes,
            notes: profile.notes ?? "",
          }),
        });

        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          throw new Error(data.error ?? "Unable to save profile");
        }

        const data = (await response.json()) as { customerProfile?: CustomerProfile };
        if (data.customerProfile) {
          setProfile(data.customerProfile);
        }
        setSaved(true);
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Unable to save profile");
      }
    });
  }

  function handlePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setPhotoError(null);

    if (!file.type.startsWith("image/")) {
      setPhotoError("Please upload a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setPhotoError("Please keep the image under 4MB.");
      return;
    }

    startPhotoUpload(async () => {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/customer/profile-photo", {
          method: "POST",
          body: formData,
        });
        const data = (await response.json()) as { error?: string; url?: string };

        if (!response.ok || !data.url) {
          throw new Error(data.error ?? "Unable to upload profile photo.");
        }

        persistProfile({
          ...profile,
          profileImageUrl: data.url,
        });
      } catch (error) {
        setPhotoError(error instanceof Error ? error.message : "Unable to upload profile photo.");
      }
    });
  }

  function removePhoto() {
    startPhotoUpload(async () => {
      setPhotoError(null);
      try {
        const response = await fetch("/api/customer/profile-photo", {
          method: "DELETE",
        });

        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          throw new Error(data.error ?? "Unable to remove profile photo.");
        }

        persistProfile({
          ...profile,
          profileImageUrl: undefined,
        });
      } catch (error) {
        setPhotoError(error instanceof Error ? error.message : "Unable to remove profile photo.");
      }
    });
  }

  return (
    <section className="dashboard-grid">
      <div className="stack">
        <div className="panel profile-hero-panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Account profile</div>
              <h2>{profile.user.name || "Your StRide account"}</h2>
            </div>
            <span className="status-pill" data-tone={saved ? "success" : "accent"}>
              {saved ? "Profile saved" : getMembershipTone(profile.membershipStatus)}
            </span>
          </div>

          <div className="profile-hero-grid">
            <div className="profile-avatar-shell">
              <div className="profile-avatar-frame">
                {profile.profileImageUrl ? (
                  <Image src={profile.profileImageUrl} alt={profile.user.name || "Profile photo"} fill className="profile-avatar-image" />
                ) : (
                  <div className="profile-avatar-fallback">
                    <BrandLogo href="/" size="sm" />
                  </div>
                )}
              </div>
              <label className="profile-photo-button">
                <Camera size={16} />
                <span>{uploadingPhoto ? "Uploading..." : "Update photo"}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} />
              </label>
              {profile.profileImageUrl ? (
                <button type="button" className="button-ghost" onClick={removePhoto} disabled={uploadingPhoto}>
                  Remove photo
                </button>
              ) : null}
              {photoError ? <span className="meta error-copy">{photoError}</span> : null}
            </div>

            <div className="profile-hero-copy">
              <div className="membership-brand-row">
                <BrandLogo href="/" showWordmark size="md" />
              </div>
              <div className="tracking-summary-stats">
                <div className="tracking-stat">
                  <span className="meta">Membership</span>
                  <strong>{hasMembership ? membership.planName : "No active plan"}</strong>
                </div>
                <div className="tracking-stat">
                  <span className="meta">Upcoming rides</span>
                  <strong>{upcomingTrips}</strong>
                </div>
                <div className="tracking-stat">
                  <span className="meta">Wallet balance</span>
                  <strong>${(profile.walletBalance ?? 0).toFixed(2)}</strong>
                </div>
              </div>
              <div className="profile-grid">
                <label className="profile-field">
                  <span className="meta">First name</span>
                  <input value={profile.firstName ?? ""} onChange={(event) => updateProfileField("firstName", event.target.value)} />
                </label>
                <label className="profile-field">
                  <span className="meta">Last name</span>
                  <input value={profile.lastName ?? ""} onChange={(event) => updateProfileField("lastName", event.target.value)} />
                </label>
                <label className="profile-field">
                  <span className="meta">Full name</span>
                  <input value={profile.user.name} onChange={(event) => updateUserField("name", event.target.value)} />
                </label>
                <label className="profile-field">
                  <span className="meta">Email</span>
                  <input value={profile.user.email} readOnly />
                </label>
                <label className="profile-field">
                  <span className="meta">Phone</span>
                  <input value={profile.user.phone} onChange={(event) => updateUserField("phone", event.target.value)} />
                </label>
                <label className="profile-field">
                  <span className="meta">Corporate account</span>
                  <input value={profile.corporateAccountName ?? "Not linked"} readOnly />
                </label>
              </div>
              <div className="actions">
                <button type="button" className="button" disabled={saving} onClick={saveProfile}>
                  {saving ? "Saving..." : "Save profile changes"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Ride preferences</div>
              <h3>Cabin setup and service notes</h3>
            </div>
          </div>
          <div className="profile-grid">
            <label className="profile-field">
              <span className="meta">Temperature</span>
              <input value={profile.preferences.temperature} onChange={(event) => updatePreference("temperature", event.target.value)} />
            </label>
            <label className="profile-field">
              <span className="meta">Music</span>
              <input value={profile.preferences.music} onChange={(event) => updatePreference("music", event.target.value)} />
            </label>
            <label className="profile-field">
              <span className="meta">Beverage</span>
              <input value={profile.preferences.beverage} onChange={(event) => updatePreference("beverage", event.target.value)} />
            </label>
            <label className="profile-field profile-field-wide">
              <span className="meta">Concierge notes</span>
              <textarea rows={4} value={profile.notes ?? ""} onChange={(event) => updateProfileField("notes", event.target.value)} />
            </label>
            <label className="profile-field profile-field-wide">
              <span className="meta">Ride notes</span>
              <textarea
                rows={4}
                value={profile.preferences.notes ?? ""}
                onChange={(event) => updatePreference("notes", event.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Ride history</div>
              <h3>Trips and tracking cards</h3>
            </div>
          </div>
          <TrackingCards bookings={bookings} />
        </div>
      </div>

      <div className="stack">
        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Wallet</div>
              <h3>Payment methods and stored balance</h3>
            </div>
            <span className="pill">{defaultPaymentMethod ? "Stripe wallet ready" : "Add a payment method at checkout"}</span>
          </div>

          <div className="wallet-summary-grid">
            <div className="wallet-summary-card">
              <Wallet size={18} />
              <span className="meta">Wallet balance</span>
              <strong>${(profile.walletBalance ?? 0).toFixed(2)}</strong>
            </div>
            <div className="wallet-summary-card">
              <CreditCard size={18} />
              <span className="meta">Saved methods</span>
              <strong>{profile.paymentMethodSummaries?.length ?? 0}</strong>
            </div>
            <div className="wallet-summary-card">
              <ShieldCheck size={18} />
              <span className="meta">Lifetime booked value</span>
              <strong>${totalSpend.toFixed(0)}</strong>
            </div>
          </div>

          <div className="stack">
            {profile.paymentMethodSummaries?.length ? (
              profile.paymentMethodSummaries.map((method) => (
                <div className="wallet-method-card" key={method.id}>
                  <div>
                    <strong>{method.label}</strong>
                    <div className="meta">
                      {method.isDefault ? "Default payment method" : "Saved payment method"}
                      {method.expMonth && method.expYear ? ` • Expires ${method.expMonth}/${method.expYear}` : ""}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="inline-note">
                <strong>No saved payment methods yet</strong>
                <span>Your Stripe wallet will appear here after you complete your first secure checkout.</span>
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Membership</div>
              <h3>Plan status and ledger</h3>
            </div>
            <span className="status-pill" data-tone="accent">
              {hasMembership ? membership.status : "Not active"}
            </span>
          </div>

          <div className="tracking-summary-stats">
            <div className="tracking-stat">
              <span className="meta">Plan</span>
              <strong>{membership.planName}</strong>
            </div>
            <div className="tracking-stat">
              <span className="meta">Miles left</span>
              <strong>{profile.milesRemaining ?? membership.remainingMiles}</strong>
            </div>
            <div className="tracking-stat">
              <span className="meta">Ride credits</span>
              <strong>{profile.rideCreditsRemaining ?? membership.remainingRideCredits}</strong>
            </div>
            <div className="tracking-stat">
              <span className="meta">Monthly rate</span>
              <strong>{membership.monthlyPrice ? `$${membership.monthlyPrice}/mo` : "—"}</strong>
            </div>
          </div>

          <div className="detail-list">
            <div className="detail-row">
              <span>Rollover miles</span>
              <strong>{membership.rolloverMiles}</strong>
            </div>
            <div className="detail-row">
              <span>Renews</span>
              <strong>
                {membership.nextBillingDate
                  ? new Date(membership.nextBillingDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "—"}
              </strong>
            </div>
            <div className="detail-row">
              <span>Auto renew</span>
              <strong>{membership.autoRenew ? "Enabled" : "Off"}</strong>
            </div>
          </div>

          {walletEntries.length ? (
            <div className="stack">
              {walletEntries.slice(0, 4).map((entry) => (
                <div key={entry.id} className="wallet-method-card">
                  <div>
                    <strong>{entry.description}</strong>
                    <div className="meta">
                      {new Date(entry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} •{" "}
                      {entry.entryType.replaceAll("_", " ")}
                    </div>
                  </div>
                  <div className="meta">
                    {entry.amountDelta ? `${entry.amountDelta > 0 ? "+" : ""}$${entry.amountDelta.toFixed(2)}` : ""}
                    {entry.milesDelta ? ` ${entry.milesDelta > 0 ? "+" : ""}${entry.milesDelta} mi` : ""}
                    {entry.rideCreditsDelta ? ` ${entry.rideCreditsDelta > 0 ? "+" : ""}${entry.rideCreditsDelta} rides` : ""}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="inline-note">
              <strong>No membership ledger entries yet</strong>
              <span>Wallet top-ups, ride deductions, refunds, and admin adjustments will appear here once the account is active.</span>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Saved places</div>
              <h3>Executive shortcuts</h3>
            </div>
          </div>
          <div className="stack">
            {profile.savedAddresses.map((address) => (
              <div className="profile-address-card" key={address.id}>
                <div className="profile-grid">
                  <label className="profile-field">
                    <span className="meta">Label</span>
                    <input value={address.label} onChange={(event) => updateAddress(address.id, "label", event.target.value)} />
                  </label>
                  <label className="profile-field">
                    <span className="meta">Kind</span>
                    <select value={address.kind ?? "OTHER"} onChange={(event) => updateAddress(address.id, "kind", event.target.value)}>
                      <option value="HOME">Home</option>
                      <option value="WORK">Work</option>
                      <option value="AIRPORT">Airport</option>
                      <option value="FAVORITE">Favorite</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </label>
                  <label className="profile-field profile-field-wide">
                    <span className="meta">Street</span>
                    <input value={address.line1} onChange={(event) => updateAddress(address.id, "line1", event.target.value)} />
                  </label>
                  <label className="profile-field">
                    <span className="meta">City</span>
                    <input value={address.city} onChange={(event) => updateAddress(address.id, "city", event.target.value)} />
                  </label>
                  <label className="profile-field">
                    <span className="meta">State</span>
                    <input value={address.region} onChange={(event) => updateAddress(address.id, "region", event.target.value)} />
                  </label>
                  <label className="profile-field">
                    <span className="meta">ZIP</span>
                    <input value={address.postalCode} onChange={(event) => updateAddress(address.id, "postalCode", event.target.value)} />
                  </label>
                </div>
                <button type="button" className="button-ghost" onClick={() => removeAddress(address.id)}>
                  Remove place
                </button>
              </div>
            ))}
          </div>

          <div className="profile-address-card">
            <div className="eyebrow">Add a new location</div>
            <div className="profile-grid">
              <label className="profile-field">
                <span className="meta">Label</span>
                <input value={newAddress.label} onChange={(event) => setNewAddress((current) => ({ ...current, label: event.target.value }))} />
              </label>
              <label className="profile-field">
                <span className="meta">Kind</span>
                <select value={newAddress.kind ?? "OTHER"} onChange={(event) => setNewAddress((current) => ({ ...current, kind: event.target.value as EditableAddress["kind"] }))}>
                  <option value="HOME">Home</option>
                  <option value="WORK">Work</option>
                  <option value="AIRPORT">Airport</option>
                  <option value="FAVORITE">Favorite</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label className="profile-field profile-field-wide">
                <span className="meta">Street</span>
                <input value={newAddress.line1} onChange={(event) => setNewAddress((current) => ({ ...current, line1: event.target.value }))} />
              </label>
              <label className="profile-field">
                <span className="meta">City</span>
                <input value={newAddress.city} onChange={(event) => setNewAddress((current) => ({ ...current, city: event.target.value }))} />
              </label>
              <label className="profile-field">
                <span className="meta">State</span>
                <input value={newAddress.region} onChange={(event) => setNewAddress((current) => ({ ...current, region: event.target.value }))} />
              </label>
              <label className="profile-field">
                <span className="meta">ZIP</span>
                <input value={newAddress.postalCode} onChange={(event) => setNewAddress((current) => ({ ...current, postalCode: event.target.value }))} />
              </label>
            </div>
            <button type="button" className="button" onClick={addAddress}>
              Save new place
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Saved routes</div>
              <h3>Frequent airport and executive routes</h3>
            </div>
          </div>
          <div className="stack">
            {profile.savedRoutes.map((route) => (
              <div className="wallet-method-card" key={route.id}>
                <div className="profile-grid">
                  <label className="profile-field">
                    <span className="meta">Label</span>
                    <input value={route.label} onChange={(event) => updateRoute(route.id, "label", event.target.value)} />
                  </label>
                  <label className="profile-field">
                    <span className="meta">Kind</span>
                    <input value={route.kind ?? "CUSTOM"} onChange={(event) => updateRoute(route.id, "kind", event.target.value)} />
                  </label>
                  <label className="profile-field profile-field-wide">
                    <span className="meta">Pickup</span>
                    <input value={route.pickupAddress} onChange={(event) => updateRoute(route.id, "pickupAddress", event.target.value)} />
                  </label>
                  <label className="profile-field profile-field-wide">
                    <span className="meta">Dropoff</span>
                    <input value={route.dropoffAddress} onChange={(event) => updateRoute(route.id, "dropoffAddress", event.target.value)} />
                  </label>
                </div>
                <button type="button" className="button-ghost" onClick={() => removeRoute(route.id)}>
                  <Trash2 size={14} />
                  <span>Remove route</span>
                </button>
              </div>
            ))}
            {!profile.savedRoutes.length ? (
              <div className="inline-note">
                <strong>No saved routes yet</strong>
                <span>Save your most common airport and executive runs here for faster repeat booking.</span>
              </div>
            ) : null}
          </div>
          <div className="profile-address-card">
            <div className="eyebrow">Add a route</div>
            <div className="profile-grid">
              <label className="profile-field">
                <span className="meta">Label</span>
                <input value={newRoute.label} onChange={(event) => setNewRoute((current) => ({ ...current, label: event.target.value }))} />
              </label>
              <label className="profile-field">
                <span className="meta">Kind</span>
                <input value={newRoute.kind ?? "CUSTOM"} onChange={(event) => setNewRoute((current) => ({ ...current, kind: event.target.value }))} />
              </label>
              <label className="profile-field profile-field-wide">
                <span className="meta">Pickup</span>
                <input value={newRoute.pickupAddress} onChange={(event) => setNewRoute((current) => ({ ...current, pickupAddress: event.target.value }))} />
              </label>
              <label className="profile-field profile-field-wide">
                <span className="meta">Dropoff</span>
                <input value={newRoute.dropoffAddress} onChange={(event) => setNewRoute((current) => ({ ...current, dropoffAddress: event.target.value }))} />
              </label>
            </div>
            <button type="button" className="button" onClick={addRoute}>
              <Route size={14} />
              <span>Save frequent route</span>
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Recent reservations</div>
              <h3>Upcoming and past service</h3>
            </div>
          </div>
          <div className="stack">
            {recentBookings.map((booking) => (
              <div className="ride-tile" key={booking.id}>
                <strong>{booking.vehicleLabel ?? booking.type.replaceAll("_", " ")}</strong>
                <span className="meta">
                  {booking.pickup} to {booking.dropoff}
                </span>
                <div className="detail-row">
                  <span>Status</span>
                  <strong>{booking.status.replaceAll("_", " ")}</strong>
                </div>
              </div>
            ))}
            {!recentBookings.length ? (
              <div className="inline-note">
                <strong>No reservations yet</strong>
                <span>Your confirmed and completed StRide reservations will appear here once you begin booking.</span>
              </div>
            ) : null}
          </div>
        </div>

        {saveError ? (
          <div className="inline-note">
            <strong>Profile update</strong>
            <span>{saveError}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
