import assert from "node:assert/strict";
import test from "node:test";

import {
  createStripeQuote,
  getBillingModeDefaultPaymentMethod,
  getDispatchQueue,
  getDriverRecommendations,
  getLiveBookingTracking,
} from "../lib/services/bookings";
import type { Booking } from "../types/domain";

test("createStripeQuote returns setup mode for membership card bookings", async () => {
  const originalPublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const originalSecretKey = process.env.STRIPE_SECRET_KEY;

  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = "pk_test_123";
  delete process.env.STRIPE_SECRET_KEY;

  try {
    const quote = await createStripeQuote(275, "MEMBERSHIP_CARD", {
      bookingId: "booking_1",
    });

    assert.deepEqual(quote, {
      amountDue: 0,
      currency: "usd",
      mode: "setup",
      status: "not_configured",
      publishableKey: "pk_test_123",
      note: "Membership balance will be applied first. Card capture is only required if overages or add-ons remain.",
    });
  } finally {
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = originalPublishableKey;
    process.env.STRIPE_SECRET_KEY = originalSecretKey;
  }
});

test("createStripeQuote returns a not-configured payment quote when Stripe is unavailable", async () => {
  const originalPublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const originalSecretKey = process.env.STRIPE_SECRET_KEY;

  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = "pk_test_456";
  delete process.env.STRIPE_SECRET_KEY;

  try {
    const quote = await createStripeQuote(412, "STRIPE_PAYMENT_LINK", {
      bookingId: "booking_2",
    });

    assert.deepEqual(quote, {
      amountDue: 412,
      currency: "usd",
      mode: "payment",
      status: "not_configured",
      publishableKey: "pk_test_456",
      note: "Secure card checkout will activate once Stripe is configured for this environment.",
    });
  } finally {
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = originalPublishableKey;
    process.env.STRIPE_SECRET_KEY = originalSecretKey;
  }
});

test("getDriverRecommendations prioritizes the airport specialist with matching vehicle and note affinity", () => {
  const booking: Booking = {
    id: "booking_airport_priority",
    customerId: "cust_1",
    type: "AIRPORT",
    status: "REQUESTED",
    pickup: "Tribeca",
    dropoff: "JFK Terminal 4",
    scheduledAt: "2026-04-10T15:00:00.000Z",
    passengers: 2,
    luggage: 4,
    vehicleClass: "LUXURY_SUV",
    estimatedFare: 250,
    addOns: {
      concierge: false,
      security: false,
      childSeat: false,
      meetAndGreet: true,
      waitAndReturn: false,
    },
    notes: "Marcus is preferred for this airport handoff.",
    stops: [],
    durationMinutes: 55,
    distanceMiles: 18,
  };

  const recommendations = getDriverRecommendations(booking);

  assert.equal(recommendations.length, 2);
  assert.equal(recommendations[0]?.driverId, "drv-marcus");
  assert.match(recommendations[0]?.reason ?? "", /Vehicle class match/);
  assert.match(recommendations[0]?.reason ?? "", /currently online/);
  assert.match(recommendations[0]?.reason ?? "", /airport specialist/);
  assert.equal((recommendations[0]?.score ?? 0) > (recommendations[1]?.score ?? 0), true);
});

test("getDispatchQueue uses demo bookings and sorts them by scheduled time", async () => {
  delete process.env.DATABASE_URL;

  const queue = await getDispatchQueue();

  assert.equal(queue.length > 1, true);

  for (let index = 1; index < queue.length; index += 1) {
    const previous = new Date(queue[index - 1]!.booking.scheduledAt).getTime();
    const current = new Date(queue[index]!.booking.scheduledAt).getTime();
    assert.equal(previous <= current, true);
  }

  assert.equal(Array.isArray(queue[0]?.recommendations), true);
});

test("getLiveBookingTracking returns demo bookings and nulls when tracking is unavailable", async () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  delete process.env.DATABASE_URL;
  process.env.NEXT_PUBLIC_APP_URL = "https://rides.example.com";

  try {
    const tracked = await getLiveBookingTracking("booking-hourly-002");
    assert.equal(tracked.booking?.id, "booking-hourly-002");
    assert.equal(tracked.driverLocation, null);
    assert.equal(tracked.shareUrl, null);

    const missing = await getLiveBookingTracking("missing");
    assert.deepEqual(missing, {
      booking: null,
      driverLocation: null,
      shareUrl: null,
    });
  } finally {
    process.env.DATABASE_URL = originalDatabaseUrl;
    process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
  }
});

test("getBillingModeDefaultPaymentMethod maps membership and one-off billing modes", () => {
  assert.equal(getBillingModeDefaultPaymentMethod("MEMBERSHIP"), "MEMBERSHIP_CARD");
  assert.equal(getBillingModeDefaultPaymentMethod("ONE_OFF_RIDE"), "STRIPE_PAYMENT_LINK");
  assert.equal(getBillingModeDefaultPaymentMethod("ONE_OFF_EVENT"), "STRIPE_PAYMENT_LINK");
});
