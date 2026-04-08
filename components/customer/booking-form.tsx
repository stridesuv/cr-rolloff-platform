"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { AddressAutocompleteField, AddressPrediction } from "@/components/customer/address-autocomplete-field";
import { GoogleMapPanel } from "@/components/customer/google-map-panel";
import { vehicles } from "@/lib/data/demo";
import { calculateEstimate } from "@/lib/services/pricing";
import {
  BillingMode,
  Booking,
  BookingType,
  CustomerProfile,
  DriverProfile,
  MapEstimate,
  MembershipPlan,
  MembershipSubscription,
  PaymentMethodType,
  ScheduleMode,
  VehicleClass,
} from "@/types/domain";
import { addMinutesToDateAndTime, buildIsoFromDateAndTime, buildTimeSlots, formatDateTimeLabel } from "@/lib/time";

const bookingTypes: { value: BookingType; label: string }[] = [
  { value: "ONE_WAY", label: "One way" },
  { value: "ROUND_TRIP", label: "Round trip" },
  { value: "HOURLY", label: "Hourly chauffeur" },
  { value: "AIRPORT", label: "Airport transfer" },
  { value: "CUSTOM_ITINERARY", label: "Custom itinerary" },
];

const billingModes: Array<{ value: BillingMode; label: string; description: string }> = [
  {
    value: "MEMBERSHIP",
    label: "Use membership card",
    description: "Apply Black Card miles and member pricing before charging any overage.",
  },
  {
    value: "ONE_OFF_RIDE",
    label: "Book one-off ride",
    description: "Single reservation billed through the open Stripe integration flow.",
  },
  {
    value: "ONE_OFF_EVENT",
    label: "Book one-off event",
    description: "Event or concierge itinerary with dispatcher review and Stripe-ready authorization.",
  },
];

const paymentOptions: Array<{ value: PaymentMethodType; label: string; description: string }> = [
  {
    value: "MEMBERSHIP_CARD",
    label: "Membership balance",
    description: "Consume included miles or ride credits first.",
  },
  {
    value: "CARD_ON_FILE",
    label: "Card on file",
    description: "Reserve the ride against the saved premium card.",
  },
  {
    value: "STRIPE_PAYMENT_LINK",
    label: "Stripe payment",
    description: "Secure card payment captured through the StRide checkout flow.",
  },
];

const frequentDestinations = [
  "JFK Terminal 4",
  "425 Park Avenue, New York, NY",
  "The Mark Hotel, 25 E 77th St, New York, NY",
  "Teterboro Airport, Teterboro, NJ",
] as const;

function buildDateOptions() {
  return Array.from({ length: 10 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return {
      value: date.toISOString().slice(0, 10),
      dayLabel: date.toLocaleDateString("en-US", { weekday: "short" }),
      dateLabel: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    };
  });
}

function getInitialPaymentMethod(billingMode: BillingMode): PaymentMethodType {
  if (billingMode === "MEMBERSHIP") {
    return "MEMBERSHIP_CARD";
  }

  return "STRIPE_PAYMENT_LINK";
}

interface BookingFormProps {
  preferredDriver?: DriverProfile | null;
  initialVehicleId?: string | null;
  publicMode?: boolean;
  initialPickup?: string | null;
  initialDropoff?: string | null;
  customerProfile?: CustomerProfile | null;
  membershipSubscription?: MembershipSubscription | null;
  membershipPlans?: MembershipPlan[];
}

export function BookingForm({
  preferredDriver,
  initialVehicleId,
  publicMode = false,
  initialPickup,
  initialDropoff,
  customerProfile,
  membershipSubscription,
  membershipPlans = [],
}: BookingFormProps) {
  const initialDate = buildDateOptions()[0]?.value ?? new Date().toISOString().slice(0, 10);
  const initialPickupTime = "14:30";
  const initialDropoffTime = addMinutesToDateAndTime(initialDate, initialPickupTime, 60);
  const initialVehicle = vehicles.find((vehicle) => vehicle.id === initialVehicleId) ?? vehicles[0];
  const initialBillingMode =
    publicMode || !membershipSubscription || membershipSubscription.planName === "No active plan"
      ? "ONE_OFF_RIDE"
      : "MEMBERSHIP";
  const [pickup, setPickup] = useState(initialPickup?.trim() || "70 Vestry Street, New York, NY");
  const [dropoff, setDropoff] = useState(initialDropoff?.trim() || "JFK Terminal 4");
  const [bookingType, setBookingType] = useState<BookingType>("AIRPORT");
  const [vehicleClass, setVehicleClass] = useState<VehicleClass>(initialVehicle.class);
  const [selectedVehicleId, setSelectedVehicleId] = useState(initialVehicle.id);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("SCHEDULED");
  const [pickupDate, setPickupDate] = useState(initialDate);
  const [pickupTime, setPickupTime] = useState(initialPickupTime);
  const [dropoffDate, setDropoffDate] = useState(initialDropoffTime.date);
  const [dropoffTime, setDropoffTime] = useState(initialDropoffTime.time24);
  const [dropoffEdited, setDropoffEdited] = useState(false);
  const [billingMode, setBillingMode] = useState<BillingMode>(initialBillingMode);
  const [paymentMethodType, setPaymentMethodType] = useState<PaymentMethodType>(
    initialBillingMode === "MEMBERSHIP" ? "MEMBERSHIP_CARD" : "STRIPE_PAYMENT_LINK",
  );
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [distanceMiles, setDistanceMiles] = useState(18.4);
  const [durationMinutes, setDurationMinutes] = useState(58);
  const [passengers, setPassengers] = useState(2);
  const [luggage, setLuggage] = useState(4);
  const [occasionLabel, setOccasionLabel] = useState("Airport departure");
  const [airportServiceDirection, setAirportServiceDirection] = useState<"ARRIVAL" | "DEPARTURE">("DEPARTURE");
  const [airline, setAirline] = useState("Delta");
  const [flightNumber, setFlightNumber] = useState("DL218");
  const [notes, setNotes] = useState("Flight DL218. Quiet cabin and rear passenger preference.");
  const [specialRequests, setSpecialRequests] = useState(
    "Meet-and-greet at terminal, concierge coordination with executive assistant.",
  );
  const [dispatcherNotes, setDispatcherNotes] = useState(
    "Prefer Marcus if available. VIP handling with curbside flexibility if flight timing changes.",
  );
  const [addOns, setAddOns] = useState({
    concierge: true,
    security: false,
    childSeat: false,
    meetAndGreet: true,
    waitAndReturn: false,
  });
  const [mapEstimate, setMapEstimate] = useState<MapEstimate | null>({
    provider: "demo",
    distanceMiles: 18.4,
    durationMinutes: 58,
    routeLabel: "Tribeca to JFK Terminal 4",
  });
  const [stripeQuote, setStripeQuote] = useState<Booking["stripeQuote"] | null>(null);
  const [bookingResult, setBookingResult] = useState<Booking | null>(null);
  const [submissionMessage, setSubmissionMessage] = useState<string | null>(null);
  const [isSubmitting, startTransition] = useTransition();

  const savedSuggestions: AddressPrediction[] = (customerProfile?.savedAddresses ?? []).map((address) => ({
    id: address.id,
    primaryText: address.label,
    secondaryText: `${address.line1}, ${address.city}, ${address.region} ${address.postalCode}`,
    fullText: `${address.line1}, ${address.city}, ${address.region}`,
    source: "saved",
  }));
  const activeMembershipPlan =
    membershipSubscription && membershipSubscription.planName !== "No active plan"
      ? membershipPlans.find((plan) => plan.name === membershipSubscription.planName) ?? null
      : null;
  const defaultPaymentMethodLabel =
    customerProfile?.paymentMethodSummaries?.find((method) => method.isDefault)?.label ??
    customerProfile?.paymentMethodSummaries?.[0]?.label ??
    null;

  const dateOptions = useMemo(() => buildDateOptions(), []);
  const timeSlots = useMemo(() => buildTimeSlots(6, 22, 30), []);
  const pickupAt = useMemo(() => buildIsoFromDateAndTime(pickupDate, pickupTime), [pickupDate, pickupTime]);
  const requestedDropoffAt = useMemo(
    () => buildIsoFromDateAndTime(dropoffDate, dropoffTime),
    [dropoffDate, dropoffTime],
  );
  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? vehicles.find((vehicle) => vehicle.class === vehicleClass) ?? vehicles[0],
    [selectedVehicleId, vehicleClass],
  );
  const availableBillingModes = useMemo(
    () => (publicMode ? billingModes.filter((mode) => mode.value !== "MEMBERSHIP") : billingModes),
    [publicMode],
  );
  const availablePaymentOptions = useMemo(
    () => (publicMode ? paymentOptions.filter((option) => option.value === "STRIPE_PAYMENT_LINK") : paymentOptions),
    [publicMode],
  );
  const scheduledRideMinutes = useMemo(() => {
    const diff = Math.round((new Date(requestedDropoffAt).getTime() - new Date(pickupAt).getTime()) / 60000);
    return diff > 0 ? diff : durationMinutes;
  }, [requestedDropoffAt, pickupAt, durationMinutes]);
  const bookingProgress = useMemo(() => {
    const routeDone = pickup.trim().length > 4 && dropoff.trim().length > 4;
    const scheduleDone = scheduleMode === "ASAP" || Boolean(pickupDate && pickupTime && dropoffDate && dropoffTime);
    const billingDone = Boolean(billingMode && paymentMethodType);
    const preferencesDone = passengers > 0 && luggage >= 0;

    return [
      { label: "Route", complete: routeDone },
      { label: "Schedule", complete: scheduleDone },
      { label: "Billing", complete: billingDone },
      { label: "Preferences", complete: preferencesDone },
    ];
  }, [billingMode, dropoff, dropoffDate, dropoffTime, luggage, passengers, paymentMethodType, pickup, pickupDate, pickupTime, scheduleMode]);

  function applySavedPickup(value: string) {
    setPickup(value);
  }

  function applySavedDropoff(value: string) {
    setDropoff(value);
  }

  function handleEstimateChange(nextEstimate: MapEstimate) {
    setMapEstimate(nextEstimate);
    setDistanceMiles(nextEstimate.distanceMiles);
    setDurationMinutes(nextEstimate.durationMinutes);
  }

  function handleNormalizedRoute(route: {
    pickupLat?: number;
    pickupLng?: number;
    dropoffLat?: number;
    dropoffLng?: number;
  }) {
    void route;
  }

  const estimate = useMemo(
    () =>
      calculateEstimate({
        bookingType,
        vehicleClass,
        distanceMiles,
        durationMinutes: scheduleMode === "SCHEDULED" ? scheduledRideMinutes : durationMinutes,
        addOns,
        membershipPlan: billingMode === "MEMBERSHIP" ? activeMembershipPlan ?? undefined : undefined,
      }),
    [activeMembershipPlan, addOns, billingMode, bookingType, distanceMiles, durationMinutes, scheduleMode, scheduledRideMinutes, vehicleClass],
  );

  useEffect(() => {
    if (!initialVehicleId) {
      return;
    }

    const vehicleFromQuery = vehicles.find((vehicle) => vehicle.id === initialVehicleId);
    if (!vehicleFromQuery) {
      return;
    }

    setSelectedVehicleId(vehicleFromQuery.id);
    setVehicleClass(vehicleFromQuery.class);
  }, [initialVehicleId]);

  useEffect(() => {
    if (publicMode) {
      setBillingMode("ONE_OFF_RIDE");
      setPaymentMethodType("STRIPE_PAYMENT_LINK");
      return;
    }

    if (billingMode === "MEMBERSHIP") {
      setPaymentMethodType("MEMBERSHIP_CARD");
    } else if (paymentMethodType === "MEMBERSHIP_CARD") {
      setPaymentMethodType(getInitialPaymentMethod(billingMode));
    }
  }, [billingMode, paymentMethodType, publicMode]);

  useEffect(() => {
    let active = true;

    async function loadStripeQuote() {
      try {
        const response = await fetch("/api/payments/intent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amountDue: billingMode === "MEMBERSHIP" ? Math.max(0, estimate.total - 120) : estimate.total,
            paymentMethodType,
          }),
        });
        const data = (await response.json()) as { stripeQuote?: Booking["stripeQuote"] };
        if (active) {
          setStripeQuote(data.stripeQuote ?? null);
        }
      } catch {
        if (active) {
          setStripeQuote(null);
        }
      }
    }

    void loadStripeQuote();

    return () => {
      active = false;
    };
  }, [billingMode, estimate.total, paymentMethodType]);

  useEffect(() => {
    if (dropoffEdited) {
      return;
    }

    const nextDropoff = addMinutesToDateAndTime(pickupDate, pickupTime, durationMinutes);
    setDropoffDate(nextDropoff.date);
    setDropoffTime(nextDropoff.time24);
  }, [dropoffEdited, durationMinutes, pickupDate, pickupTime]);

  const scheduledAt = useMemo(() => {
    if (scheduleMode === "ASAP") {
      const asap = new Date();
      asap.setMinutes(asap.getMinutes() + 20);
      return asap.toISOString();
    }

    return pickupAt;
  }, [pickupAt, scheduleMode]);

  function handleSubmit(saveAsSchedule: boolean) {
    setSubmissionMessage(null);

    if (publicMode && (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim())) {
      setSubmissionMessage("Add your full name, email, and phone so we can confirm the one-off reservation.");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/bookings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pickup,
            dropoff,
            scheduledAt,
            type: bookingType,
            vehicleClass,
            passengers,
            luggage,
            durationMinutes: scheduleMode === "SCHEDULED" ? scheduledRideMinutes : durationMinutes,
            distanceMiles,
            notes:
              scheduleMode === "SCHEDULED"
                ? `${notes} Requested pickup ${formatDateTimeLabel(pickupDate, pickupTime)}. Requested dropoff ${formatDateTimeLabel(dropoffDate, dropoffTime)}.`
                : notes,
            specialRequests:
              scheduleMode === "SCHEDULED"
                ? `${specialRequests} Requested dropoff target: ${formatDateTimeLabel(dropoffDate, dropoffTime)}.`
                : specialRequests,
            airline: bookingType === "AIRPORT" ? airline : undefined,
            flightNumber: bookingType === "AIRPORT" ? flightNumber : undefined,
            airportServiceDirection: bookingType === "AIRPORT" ? airportServiceDirection : undefined,
            addOns,
            scheduleMode: saveAsSchedule ? "SCHEDULED" : scheduleMode,
            billingMode,
            paymentMethodType,
            membershipPlanName: billingMode === "MEMBERSHIP" ? activeMembershipPlan?.name : undefined,
            occasionLabel,
            dispatcherNotes:
              scheduleMode === "SCHEDULED"
                ? `${dispatcherNotes} Pickup ${formatDateTimeLabel(pickupDate, pickupTime)}. Requested dropoff ${formatDateTimeLabel(dropoffDate, dropoffTime)}.`
                : dispatcherNotes,
            preferredDriverId: preferredDriver?.id,
            preferredDriverName: preferredDriver?.user.name,
            vehicleLabel: selectedVehicle.label,
            membershipApplied: billingMode === "MEMBERSHIP",
            paymentStatus: paymentMethodType === "MEMBERSHIP_CARD" ? "NOT_REQUIRED" : "PENDING",
            guestName: publicMode ? guestName : undefined,
            guestEmail: publicMode ? guestEmail : undefined,
            guestPhone: publicMode ? guestPhone : undefined,
          }),
        });

        const data = (await response.json()) as { booking?: Booking };
        if (!response.ok || !data.booking) {
          throw new Error("Unable to create booking");
        }

        setBookingResult(data.booking);
        setSubmissionMessage(
          saveAsSchedule
            ? "Scheduled ride saved to dispatch. The team now has your route, timing, and service notes for chauffeur assignment."
            : "Booking submitted to dispatch. Your route and rider details are now ready for chauffeur delegation.",
        );
      } catch {
        setSubmissionMessage("Something went wrong while creating the booking. Please try again.");
      }
    });
  }

  return (
    <div className="stack">
      <div className="panel">
        <div className="section-heading">
            <div>
              <div className="eyebrow">Booking Flow</div>
              <h2>Reserve or schedule a StRide</h2>
            </div>
            <span className="status-pill" data-tone="accent">
              {publicMode
                ? "Guest one-off booking"
                : billingMode === "MEMBERSHIP"
                  ? `${activeMembershipPlan?.name ?? "Member pricing"} applied`
                  : "Secure card checkout"}
            </span>
          </div>

        <div className="booking-flow-shell">
          <div className="progress-strip">
            {bookingProgress.map((step) => (
              <div key={step.label} className={`progress-pill ${step.complete ? "complete" : ""}`}>
                <span>{step.label}</span>
              </div>
            ))}
          </div>

          {preferredDriver ? (
            <div className="inline-note success">
              <strong>Preferred chauffeur selected</strong>
              <span>
                {preferredDriver.user.name} will be attached as the preferred chauffeur for this reservation when available.
              </span>
            </div>
          ) : null}

          {publicMode ? (
            <section className="section-stack">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">Guest reservation</div>
                  <h3>Book one-off service before creating a full account</h3>
                </div>
              </div>
              <div className="grid-two">
                <div className="field">
                  <label htmlFor="guestName">Full name</label>
                  <input id="guestName" value={guestName} onChange={(event) => setGuestName(event.target.value)} placeholder="Your name" />
                </div>
                <div className="field">
                  <label htmlFor="guestPhone">Phone</label>
                  <input id="guestPhone" value={guestPhone} onChange={(event) => setGuestPhone(event.target.value)} placeholder="+1 (212) 555-0100" />
                </div>
              </div>
              <div className="field">
                <label htmlFor="guestEmail">Email</label>
                <input id="guestEmail" type="email" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} placeholder="you@company.com" />
              </div>
              <div className="inline-note">
                <strong>Guest access only</strong>
                <span>Create a full StRide account later to manage trips, memberships, wallet settings, and saved places.</span>
              </div>
            </section>
          ) : null}

          <section className="section-stack">
            <div className="section-heading">
              <div>
                <div className="eyebrow">Trip section</div>
                <h3>Route and booking type</h3>
              </div>
            </div>

            <div className="grid-two">
              <AddressAutocompleteField
                id="pickup"
                label="Pickup"
                value={pickup}
                onChange={setPickup}
                placeholder="Start typing a pickup address"
                emptyLabel="No pickup matches yet. Try an address, hotel, office, or airport."
                savedSuggestions={savedSuggestions}
              />
              <AddressAutocompleteField
                id="dropoff"
                label="Dropoff"
                value={dropoff}
                onChange={setDropoff}
                placeholder="Enter destination"
                emptyLabel="No destination matches yet. Try an airport, venue, office, or residence."
                savedSuggestions={savedSuggestions}
              />
            </div>

            <div className="route-chip-row">
              {(customerProfile?.savedAddresses ?? []).map((address) => (
                <button
                  key={`pickup-${address.id}`}
                  type="button"
                  className="route-chip"
                  onClick={() => applySavedPickup(`${address.line1}, ${address.city}, ${address.region}`)}
                >
                  Pickup: {address.label}
                </button>
              ))}
            </div>

            <div className="route-chip-row">
              {frequentDestinations.map((destination) => (
                <button
                  key={destination}
                  type="button"
                  className="route-chip"
                  onClick={() => applySavedDropoff(destination)}
                >
                  {destination}
                </button>
              ))}
            </div>

            <div className="grid-two">
              <div className="field">
                <label htmlFor="rideType">Ride type</label>
                <select
                  id="rideType"
                  value={bookingType}
                  onChange={(event) => setBookingType(event.target.value as BookingType)}
                >
                  {bookingTypes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="occasionLabel">Occasion</label>
                <input
                  id="occasionLabel"
                  value={occasionLabel}
                  onChange={(event) => setOccasionLabel(event.target.value)}
                  placeholder="Airport departure, evening event, roadshow"
                />
              </div>
            </div>

            {bookingType === "AIRPORT" ? (
              <div className="grid-three">
                <div className="field">
                  <label htmlFor="airportServiceDirection">Airport mode</label>
                  <select
                    id="airportServiceDirection"
                    value={airportServiceDirection}
                    onChange={(event) => setAirportServiceDirection(event.target.value as "ARRIVAL" | "DEPARTURE")}
                  >
                    <option value="DEPARTURE">Departure</option>
                    <option value="ARRIVAL">Arrival</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="airline">Airline</label>
                  <input
                    id="airline"
                    value={airline}
                    onChange={(event) => setAirline(event.target.value)}
                    placeholder="Delta, United, American"
                  />
                </div>
                <div className="field">
                  <label htmlFor="flightNumber">Flight number</label>
                  <input
                    id="flightNumber"
                    value={flightNumber}
                    onChange={(event) => setFlightNumber(event.target.value.toUpperCase())}
                    placeholder="DL218"
                  />
                </div>
              </div>
            ) : null}
          </section>

          <section className="section-stack">
            <div className="section-heading">
              <div>
                <div className="eyebrow">Schedule</div>
                <h3>Ride now or schedule later</h3>
              </div>
            </div>

            <div className="segmented-grid">
              {[
                { value: "ASAP" as const, label: "Ride now", detail: "Dispatch ASAP and stage the nearest chauffeur." },
                {
                  value: "SCHEDULED" as const,
                  label: "Schedule later",
                  detail: "Reserve the time slot for dispatch review and assignment.",
                },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`selection-card ${scheduleMode === option.value ? "selected" : ""}`}
                  onClick={() => setScheduleMode(option.value)}
                >
                  <strong>{option.label}</strong>
                  <span className="meta">{option.detail}</span>
                </button>
              ))}
            </div>

            {scheduleMode === "SCHEDULED" ? (
              <>
                <div className="grid-two">
                  <div className="field">
                    <label htmlFor="pickupDate">Pickup date</label>
                    <select id="pickupDate" value={pickupDate} onChange={(event) => setPickupDate(event.target.value)}>
                      {dateOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.dayLabel} {option.dateLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="pickupTime">Pickup time</label>
                    <select id="pickupTime" value={pickupTime} onChange={(event) => setPickupTime(event.target.value)}>
                      {timeSlots.map((slot) => (
                        <option key={slot.value24} value={slot.value24}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid-two">
                  <div className="field">
                    <label htmlFor="dropoffDate">Requested dropoff date</label>
                    <select
                      id="dropoffDate"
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
                    <label htmlFor="dropoffTime">Requested dropoff time</label>
                    <select
                      id="dropoffTime"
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
                <div className="inline-note">
                  <strong>Requested reservation window</strong>
                  <span>{`${formatDateTimeLabel(pickupDate, pickupTime)} pickup · ${formatDateTimeLabel(dropoffDate, dropoffTime)} requested dropoff`}</span>
                </div>
              </>
            ) : (
              <div className="inline-note">
                <strong>Dispatch priority</strong>
                <span>We will target pickup in about 20 minutes and surface the closest qualified chauffeur.</span>
              </div>
            )}
          </section>

          <section className="section-stack">
            <div className="section-heading">
              <div>
                <div className="eyebrow">Billing</div>
                <h3>Membership or one-off booking</h3>
              </div>
            </div>

            <div className="segmented-grid">
              {availableBillingModes.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`selection-card ${billingMode === option.value ? "selected" : ""}`}
                  onClick={() => setBillingMode(option.value)}
                >
                  <strong>{option.label}</strong>
                  <span className="meta">{option.description}</span>
                </button>
              ))}
            </div>

            {publicMode ? (
              <div className="inline-note">
                <strong>Standard guest pricing</strong>
                <span>One-off reservations use standard rates. Sign in or create an account to access membership discounts, saved payment methods, and traveler preferences.</span>
              </div>
            ) : (
              <div className="membership-highlight">
                <div>
                  <div className="eyebrow">Available balance</div>
                  <h3>{membershipSubscription?.remainingMiles ?? 0} miles remaining</h3>
                  <p className="meta">
                    {membershipSubscription?.remainingRideCredits ?? 0} ride credits left on{" "}
                    {membershipSubscription?.planName ?? "your account"}.
                  </p>
                </div>
                <span className="pill">{defaultPaymentMethodLabel ?? "Add a card in profile before checkout"}</span>
              </div>
            )}

            <div className="segmented-grid">
              {availablePaymentOptions.map((option) => {
                const disabled = billingMode === "MEMBERSHIP" && option.value !== "MEMBERSHIP_CARD";

                return (
                  <button
                    key={option.value}
                    type="button"
                    className={`selection-card ${paymentMethodType === option.value ? "selected" : ""}`}
                    onClick={() => !disabled && setPaymentMethodType(option.value)}
                    disabled={disabled}
                  >
                    <strong>{option.label}</strong>
                    <span className="meta">{option.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="section-stack">
            <div className="grid-two">
              <div className="field">
                <label htmlFor="passengers">Passengers</label>
                <input
                  id="passengers"
                  type="number"
                  min={1}
                  value={passengers}
                  onChange={(event) => setPassengers(Number(event.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="luggage">Luggage</label>
                <input
                  id="luggage"
                  type="number"
                  min={0}
                  value={luggage}
                  onChange={(event) => setLuggage(Number(event.target.value))}
                />
              </div>
            </div>

              <div className="field">
                <label>Vehicle class</label>
                <div className="luxury-grid">
                  {vehicles.map((vehicle) => (
                    <button
                      key={vehicle.id}
                      type="button"
                      className={`vehicle-tile ${vehicle.id === selectedVehicleId ? "selected" : ""}`}
                      onClick={() => {
                        setSelectedVehicleId(vehicle.id);
                        setVehicleClass(vehicle.class);
                      }}
                    >
                      <div className="split-line">
                        <strong>{vehicle.label}</strong>
                      <span>{vehicle.seats} seats</span>
                    </div>
                    <div className="meta">
                      {vehicle.luggage} bags • {vehicle.class.replaceAll("_", " ")}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Add-ons</label>
              <div className="checkbox-grid">
                {Object.entries(addOns).map(([key, enabled]) => (
                  <label key={key} className="check-card">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() =>
                        setAddOns((current) => ({
                          ...current,
                          [key]: !current[key as keyof typeof current],
                        }))
                      }
                    />
                    <span>{key.replace(/([A-Z])/g, " $1").replace(/^./, (value) => value.toUpperCase())}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="notes">Ride notes</label>
              <textarea id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="requests">Special requests</label>
              <textarea
                id="requests"
                value={specialRequests}
                onChange={(event) => setSpecialRequests(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="dispatcherNotes">Dispatcher notes</label>
              <textarea
                id="dispatcherNotes"
                value={dispatcherNotes}
                onChange={(event) => setDispatcherNotes(event.target.value)}
              />
            </div>
          </section>
        </div>
      </div>

      <GoogleMapPanel
        pickup={pickup}
        dropoff={dropoff}
        onEstimateChange={handleEstimateChange}
        onNormalizedRoute={handleNormalizedRoute}
      />

      <div className="panel">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Estimate and checkout</div>
            <h3>Fare preview, schedule summary, and Stripe handoff</h3>
          </div>
        </div>
        <div className="detail-list">
          <div className="detail-row">
            <span>Route</span>
            <strong>{mapEstimate?.routeLabel ?? `${pickup} to ${dropoff}`}</strong>
          </div>
          {bookingType === "AIRPORT" ? (
            <div className="detail-row">
              <span>Flight-aware service</span>
              <strong>
                {[airportServiceDirection, airline, flightNumber].filter(Boolean).join(" • ")}
              </strong>
            </div>
          ) : null}
          <div className="detail-row">
            <span>Trip timing</span>
            <strong>
              {scheduleMode === "ASAP"
                ? "Ride now"
                : `${formatDateTimeLabel(pickupDate, pickupTime)} pickup · ${formatDateTimeLabel(dropoffDate, dropoffTime)} requested dropoff`}
            </strong>
          </div>
          <div className="detail-row">
            <span>Distance and drive time</span>
            <strong>
              {mapEstimate ? `${mapEstimate.distanceMiles.toFixed(1)} miles • ${mapEstimate.durationMinutes} min` : "—"}
            </strong>
          </div>
          <div className="detail-row">
            <span>Selected vehicle</span>
            <strong>{selectedVehicle.label}</strong>
          </div>
          <div className="detail-row">
            <span>Booking mode</span>
            <strong>{availableBillingModes.find((item) => item.value === billingMode)?.label}</strong>
          </div>
          <div className="detail-row">
            <span>Preferred chauffeur</span>
            <strong>{preferredDriver?.user.name ?? "Best available StRide chauffeur"}</strong>
          </div>
          <div className="detail-row">
            <span>Base + distance + time</span>
            <strong>${estimate.subtotal}</strong>
          </div>
          <div className="detail-row">
            <span>Membership savings</span>
            <strong>-${estimate.membershipSavings}</strong>
          </div>
          <div className="detail-row">
            <span>Estimated total</span>
            <strong>${estimate.total}</strong>
          </div>
          <div className="detail-row">
            <span>Stripe status</span>
            <strong>{stripeQuote?.status === "ready" ? "Ready for payment handoff" : "Payment setup required"}</strong>
          </div>
          <div className="detail-row">
            <span>Stripe note</span>
            <strong>{stripeQuote?.note ?? "Preparing payment details..."}</strong>
          </div>
        </div>
        <div className="actions">
          <button className="button" type="button" disabled={isSubmitting} onClick={() => handleSubmit(false)}>
            {isSubmitting
              ? "Submitting..."
              : publicMode
                ? "Confirm guest booking"
                : billingMode === "MEMBERSHIP"
                  ? "Book with membership"
                  : "Confirm one-off booking"}
          </button>
          <button className="button-secondary" type="button" disabled={isSubmitting} onClick={() => handleSubmit(true)}>
            {isSubmitting ? "Saving..." : "Schedule later"}
          </button>
        </div>
        {submissionMessage ? (
          <div className="inline-note success">
            <strong>{bookingResult ? "Reservation created" : "Booking status"}</strong>
            <span>{submissionMessage}</span>
            {bookingResult ? (
              <div className="inline-actions">
                {publicMode ? (
                  <>
                    <Link href="/auth/sign-up" className="button-ghost">
                      Create account to manage this ride
                    </Link>
                    <Link href="/book" className="button-ghost">
                      Book another guest ride
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href={`/customer/trips/${bookingResult.id}`} className="button-ghost">
                      Open trip
                    </Link>
                    <Link href="/customer/profile" className="button-ghost">
                      Review profile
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
              Saved for {new Date(bookingResult.scheduledAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              })}
            </p>
            <p className="meta">
              {bookingResult.billingMode?.replaceAll("_", " ")} • {bookingResult.paymentMethodType?.replaceAll("_", " ")}
            </p>
            {bookingResult.flightNumber || bookingResult.airline ? (
              <p className="meta">{[bookingResult.airportServiceDirection, bookingResult.airline, bookingResult.flightNumber].filter(Boolean).join(" • ")}</p>
            ) : null}
            <p className="meta">{bookingResult.stripeQuote?.note}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
