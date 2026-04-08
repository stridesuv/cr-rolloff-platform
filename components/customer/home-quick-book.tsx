"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Clock3, Sparkles } from "lucide-react";
import { calculateEstimate } from "@/lib/services/pricing";
import { membershipPlans, vehicles } from "@/lib/data/demo";
import { AddressAutocompleteField, AddressPrediction } from "@/components/customer/address-autocomplete-field";
import { Booking } from "@/types/domain";
import { addMinutesToDateAndTime, buildIsoFromDateAndTime, buildTimeSlots, formatDateTimeLabel } from "@/lib/time";
import { readStoredRole } from "@/lib/client-session";

const savedSuggestions: AddressPrediction[] = [
  {
    id: "saved-jfk",
    primaryText: "JFK Terminal 4",
    secondaryText: "JFK International Airport, Queens, NY 11430",
    fullText: "JFK International Airport Terminal 4, Queens, NY 11430",
    source: "saved",
  },
  {
    id: "saved-midtown",
    primaryText: "Midtown office",
    secondaryText: "425 Park Avenue, New York, NY 10022",
    fullText: "425 Park Avenue, New York, NY 10022",
    source: "saved",
  },
  {
    id: "saved-mark",
    primaryText: "The Mark Hotel",
    secondaryText: "25 E 77th St, New York, NY 10075",
    fullText: "25 E 77th St, New York, NY 10075",
    source: "saved",
  },
];

const destinationPresets = [
  { label: "JFK Terminal 4", value: "JFK Terminal 4" },
  { label: "Midtown Office", value: "425 Park Avenue, New York, NY" },
  { label: "The Mark Hotel", value: "25 E 77th St, New York, NY" },
  { label: "West Side Heliport", value: "12th Ave, New York, NY 10014" },
];

function buildDateOptions() {
  return Array.from({ length: 5 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return {
      value: date.toISOString().slice(0, 10),
      dayLabel: date.toLocaleDateString("en-US", { weekday: "short" }),
      dateLabel: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    };
  });
}

export function HomeQuickBook() {
  const router = useRouter();
  const initialDate = buildDateOptions()[0]?.value ?? new Date().toISOString().slice(0, 10);
  const initialPickupTime = "14:00";
  const initialDropoffTime = addMinutesToDateAndTime(initialDate, initialPickupTime, 60);
  const [pickup, setPickup] = useState("70 Vestry Street, New York, NY");
  const [dropoff, setDropoff] = useState("JFK Terminal 4");
  const [routeGeometry, setRouteGeometry] = useState<{
    pickupLat?: number;
    pickupLng?: number;
    dropoffLat?: number;
    dropoffLng?: number;
  }>({});
  const [distanceMiles, setDistanceMiles] = useState(18.4);
  const [durationMinutes, setDurationMinutes] = useState(58);
  const [pickupDate, setPickupDate] = useState(initialDate);
  const [pickupTime, setPickupTime] = useState(initialPickupTime);
  const [dropoffDate, setDropoffDate] = useState(initialDropoffTime.date);
  const [dropoffTime, setDropoffTime] = useState(initialDropoffTime.time24);
  const [dropoffEdited, setDropoffEdited] = useState(false);
  const [bookingResult, setBookingResult] = useState<Booking | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, startTransition] = useTransition();
  const [storedRole, setStoredRole] = useState<string | null>(null);

  useEffect(() => {
    setStoredRole(readStoredRole());
  }, []);

  const estimate = useMemo(
    () =>
      calculateEstimate({
        bookingType: "AIRPORT",
        vehicleClass: "LUXURY_SUV",
        distanceMiles,
        durationMinutes,
        addOns: {
          concierge: false,
          security: false,
          childSeat: false,
          meetAndGreet: false,
          waitAndReturn: false,
        },
        membershipPlan: membershipPlans[1],
      }),
    [distanceMiles, durationMinutes],
  );

  const dateOptions = useMemo(() => buildDateOptions(), []);
  const timeSlots = useMemo(() => buildTimeSlots(6, 22, 30), []);
  const routeReady = pickup.trim().length > 4 && dropoff.trim().length > 4;
  const pickupAt = useMemo(() => buildIsoFromDateAndTime(pickupDate, pickupTime), [pickupDate, pickupTime]);
  const requestedDropoffAt = useMemo(
    () => buildIsoFromDateAndTime(dropoffDate, dropoffTime),
    [dropoffDate, dropoffTime],
  );
  const requestedRideMinutes = useMemo(() => {
    const diff = Math.round((new Date(requestedDropoffAt).getTime() - new Date(pickupAt).getTime()) / 60000);
    return diff > 0 ? diff : durationMinutes;
  }, [requestedDropoffAt, pickupAt, durationMinutes]);

  function swapRoute() {
    setPickup(dropoff);
    setDropoff(pickup);
  }

  useEffect(() => {
    let active = true;

    async function refreshRoute() {
      try {
        const response = await fetch("/api/maps/estimate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ pickup, dropoff }),
        });
        const data = (await response.json()) as {
          estimate?: { distanceMiles: number; durationMinutes: number };
          normalized?: {
            pickup?: string;
            dropoff?: string;
            pickupLat?: number;
            pickupLng?: number;
            dropoffLat?: number;
            dropoffLng?: number;
          };
        };

        if (active && data.estimate) {
          setDistanceMiles(data.estimate.distanceMiles);
          setDurationMinutes(data.estimate.durationMinutes);
          setRouteGeometry({
            pickupLat: data.normalized?.pickupLat,
            pickupLng: data.normalized?.pickupLng,
            dropoffLat: data.normalized?.dropoffLat,
            dropoffLng: data.normalized?.dropoffLng,
          });
        }
      } catch {
        // Keep last valid estimate.
      }
    }

    void refreshRoute();

    return () => {
      active = false;
    };
  }, [dropoff, pickup]);

  useEffect(() => {
    if (dropoffEdited) {
      return;
    }

    const nextDropoff = addMinutesToDateAndTime(pickupDate, pickupTime, durationMinutes);
    setDropoffDate(nextDropoff.date);
    setDropoffTime(nextDropoff.time24);
  }, [dropoffEdited, durationMinutes, pickupDate, pickupTime]);

  const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY;
  const origin =
    routeGeometry.pickupLat !== undefined && routeGeometry.pickupLng !== undefined
      ? `${routeGeometry.pickupLat},${routeGeometry.pickupLng}`
      : pickup;
  const destination =
    routeGeometry.dropoffLat !== undefined && routeGeometry.dropoffLng !== undefined
      ? `${routeGeometry.dropoffLat},${routeGeometry.dropoffLng}`
      : dropoff;
  const iframeSource = embedKey
    ? `https://www.google.com/maps/embed/v1/directions?key=${embedKey}&origin=${encodeURIComponent(
        origin,
      )}&destination=${encodeURIComponent(destination)}&mode=driving`
    : `https://www.google.com/maps?output=embed&f=d&saddr=${encodeURIComponent(pickup)}&daddr=${encodeURIComponent(dropoff)}`;

  function submitBooking(scheduleMode: "ASAP" | "SCHEDULED") {
    setMessage(null);

    if (!storedRole) {
      const params = new URLSearchParams({
        pickup,
        dropoff,
      });
      router.push(`/book?${params.toString()}`);
      return;
    }

    startTransition(async () => {
      try {
        const scheduledAt =
          scheduleMode === "ASAP" ? new Date(Date.now() + 20 * 60 * 1000).toISOString() : pickupAt;

        const response = await fetch("/api/bookings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pickup,
            dropoff,
            scheduledAt,
            type: "AIRPORT",
            vehicleClass: "LUXURY_SUV",
            passengers: 2,
            luggage: 3,
            durationMinutes: scheduleMode === "SCHEDULED" ? requestedRideMinutes : durationMinutes,
            distanceMiles,
            notes:
              scheduleMode === "SCHEDULED"
                ? `Booked from home quick-book flow. Requested pickup ${formatDateTimeLabel(pickupDate, pickupTime)}. Requested dropoff ${formatDateTimeLabel(dropoffDate, dropoffTime)}.`
                : "Booked from home quick-book flow.",
            specialRequests:
              scheduleMode === "SCHEDULED"
                ? `Reserved from home schedule panel. Requested dropoff target: ${formatDateTimeLabel(dropoffDate, dropoffTime)}.`
                : "Dispatch ASAP from home panel.",
            addOns: {
              concierge: false,
              security: false,
              childSeat: false,
              meetAndGreet: false,
              waitAndReturn: false,
            },
            scheduleMode,
            billingMode: "MEMBERSHIP",
            paymentMethodType: "MEMBERSHIP_CARD",
            membershipPlanName: membershipPlans[1].name,
            membershipApplied: true,
            paymentStatus: "NOT_REQUIRED",
            occasionLabel: scheduleMode === "SCHEDULED" ? "Scheduled transfer" : "Immediate transfer",
            dispatcherNotes:
              scheduleMode === "SCHEDULED"
                ? `Customer selected pickup ${formatDateTimeLabel(pickupDate, pickupTime)} and requested dropoff ${formatDateTimeLabel(dropoffDate, dropoffTime)} from the home page.`
                : "ASAP request created from the home page quick-book panel.",
          }),
        });
        const data = (await response.json()) as { booking?: Booking };

        if (!response.ok || !data.booking) {
          throw new Error("Unable to create booking");
        }

        setBookingResult(data.booking);
        setMessage(
          scheduleMode === "SCHEDULED"
            ? "Scheduled ride created. Dispatch can now review and assign a chauffeur."
            : "Ride requested. Dispatch can now assign the nearest chauffeur.",
        );
      } catch {
        setMessage("Unable to submit the booking right now. Please try again.");
      }
    });
  }

  return (
    <section className="home-booking-shell">
      <div className="home-map-card">
        <iframe
          title="Home booking map"
          src={iframeSource}
          className="home-map-frame"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="home-map-overlay pickup">
          <span className="meta">Pickup</span>
          <strong>{pickup}</strong>
        </div>
        <div className="home-map-overlay dropoff">
          <span className="meta">Dropoff</span>
          <strong>{dropoff}</strong>
        </div>
      </div>

      <div className="home-booking-panel">
        <div className="home-booking-header">
          <div>
            <div className="eyebrow">Map booking</div>
            <h2>Where to?</h2>
          </div>
          <span className="pill">{vehicles[0].label}</span>
        </div>

        <div className="form-grid">
          <AddressAutocompleteField
            id="home-pickup"
            label="Pickup address"
            value={pickup}
            onChange={setPickup}
            placeholder="Enter pickup location"
            emptyLabel="No pickup matches yet. Try a building, hotel, or airport."
            savedSuggestions={savedSuggestions}
          />
          <AddressAutocompleteField
            id="home-dropoff"
            label="Dropoff address"
            value={dropoff}
            onChange={setDropoff}
            placeholder="Where are you going?"
            emptyLabel="No destination matches yet. Try an airport, office, or hotel."
            savedSuggestions={savedSuggestions}
          />
        </div>

        <div className="route-chip-row">
          {savedSuggestions.map((address) => (
            <button
              key={address.id}
              type="button"
              className="route-chip"
              onClick={() => setPickup(address.fullText)}
            >
              {address.primaryText}
            </button>
          ))}
          <button type="button" className="route-chip route-chip-action" onClick={swapRoute}>
            <ArrowRightLeft size={14} />
            <span>Swap route</span>
          </button>
        </div>

        <div className="route-presets">
          {destinationPresets.map((preset) => (
            <button key={preset.label} type="button" className="selection-card compact" onClick={() => setDropoff(preset.value)}>
              <strong>{preset.label}</strong>
              <span className="meta">Quick destination</span>
            </button>
          ))}
        </div>

        <div className="home-booking-stats">
          <div className="tracking-stat">
            <span className="meta">Distance</span>
            <strong>{distanceMiles.toFixed(1)} mi</strong>
          </div>
          <div className="tracking-stat">
            <span className="meta">ETA</span>
            <strong>{requestedRideMinutes} min</strong>
          </div>
          <div className="tracking-stat">
            <span className="meta">Estimate</span>
            <strong>${estimate.total}</strong>
          </div>
        </div>

        <div className="section-stack">
          <div>
            <div className="eyebrow">Schedule later</div>
            <div className="grid-two">
              <div className="field">
                <label htmlFor="home-pickup-date">Pickup date</label>
                <select id="home-pickup-date" value={pickupDate} onChange={(event) => setPickupDate(event.target.value)}>
                  {dateOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.dayLabel} {option.dateLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="home-pickup-time">Pickup time</label>
                <select id="home-pickup-time" value={pickupTime} onChange={(event) => setPickupTime(event.target.value)}>
                  {timeSlots.map((slot) => (
                    <option key={slot.value24} value={slot.value24}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="grid-two">
            <div className="field">
              <label htmlFor="home-dropoff-date">Requested dropoff date</label>
              <select
                id="home-dropoff-date"
                value={dropoffDate}
                onChange={(event) => {
                  setDropoffEdited(true);
                  setDropoffDate(event.target.value);
                }}
              >
                {dateOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.dayLabel} {option.dateLabel}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="home-dropoff-time">Requested dropoff time</label>
              <select
                id="home-dropoff-time"
                value={dropoffTime}
                onChange={(event) => {
                  setDropoffEdited(true);
                  setDropoffTime(event.target.value);
                }}
              >
                {timeSlots.map((slot) => (
                  <option key={slot.value24} value={slot.value24}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="actions">
          <button className="button" type="button" disabled={isSubmitting || !routeReady} onClick={() => submitBooking("ASAP")}>
            {isSubmitting ? "Submitting..." : storedRole ? "Book Executive STRIDE" : "Continue to guest booking"}
          </button>
          <button
            className="button-secondary"
            type="button"
            disabled={isSubmitting || !routeReady}
            onClick={() => submitBooking("SCHEDULED")}
          >
            {isSubmitting ? "Saving..." : storedRole ? "Schedule later" : "Schedule as guest"}
          </button>
          <Link href={storedRole ? "/customer/book" : "/book"} className="button-ghost">
            Open full booking flow
          </Link>
        </div>
        <div className="inline-note">
          <strong>Selected reservation window</strong>
          <span>{`${formatDateTimeLabel(pickupDate, pickupTime)} pickup · ${formatDateTimeLabel(dropoffDate, dropoffTime)} requested dropoff`}</span>
        </div>

        {message ? (
          <div className={`inline-note ${bookingResult ? "success" : ""}`}>
            <strong>{bookingResult ? "Booking created" : "Booking update"}</strong>
            <span>{message}</span>
            {bookingResult ? (
              <div className="inline-actions">
                {storedRole ? (
                  <>
                    <Link href={`/customer/trips/${bookingResult.id}`} className="button-ghost">
                      Track this ride
                    </Link>
                    <Link href="/customer/book" className="button-ghost">
                      Customize booking
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/auth/sign-up" className="button-ghost">
                      Create account to manage this ride
                    </Link>
                    <Link href="/book" className="button-ghost">
                      Book another guest ride
                    </Link>
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
        {bookingResult ? (
          <div className="booking-confirmation-card">
            <div className="split-line">
              <strong>{bookingResult.id}</strong>
              <span className="pill">{bookingResult.status.replaceAll("_", " ")}</span>
            </div>
            <p className="meta">
              {new Date(bookingResult.scheduledAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              })}
            </p>
            <p className="meta">
              {bookingResult.pickup} to {bookingResult.dropoff}
            </p>
            <div className="seamless-reassurance">
              <div className="reassurance-item">
                <Clock3 size={16} />
                <span>Dispatch sees this immediately.</span>
              </div>
              <div className="reassurance-item">
                <Sparkles size={16} />
                <span>{storedRole ? "Member pricing and preferences were applied." : "Create an account later for membership pricing and saved preferences."}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
