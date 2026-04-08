import assert from "node:assert/strict";
import test from "node:test";

import { enforceRateLimit } from "../lib/rate-limit";
import { createLeadRequest, deliverLeadRequest, listLeadRequests } from "../lib/services/leads";
import { calculateEstimate } from "../lib/services/pricing";
import {
  addMinutesToDateAndTime,
  buildIsoFromDateAndTime,
  buildTimeSlots,
  formatDateTimeLabel,
  formatTime24To12,
  getMinutesBetween,
} from "../lib/time";

test("calculateEstimate applies hourly minimums, add-ons, and membership discounts", () => {
  const estimate = calculateEstimate({
    bookingType: "HOURLY",
    vehicleClass: "LUXURY_SUV",
    distanceMiles: 10,
    durationMinutes: 90,
    addOns: {
      concierge: true,
      security: false,
      childSeat: true,
      meetAndGreet: false,
      waitAndReturn: true,
    },
    membershipPlan: {
      id: "plan_1",
      name: "Signature",
      monthlyPrice: 1000,
      includedMiles: 100,
      includedRideCredits: 2,
      perks: [],
      preferredRateMultiplier: 0.85,
      rolloverEnabled: true,
      badge: "Signature",
    },
  });

  assert.deepEqual(estimate, {
    subtotal: 736,
    total: 626,
    membershipSavings: 110,
  });
});

test("calculateEstimate handles one-way bookings without discounts", () => {
  const estimate = calculateEstimate({
    bookingType: "ONE_WAY",
    vehicleClass: "EXECUTIVE_SEDAN",
    distanceMiles: 12.5,
    durationMinutes: 47,
    addOns: {
      concierge: false,
      security: false,
      childSeat: false,
      meetAndGreet: true,
      waitAndReturn: false,
    },
  });

  assert.deepEqual(estimate, {
    subtotal: 256.3,
    total: 256,
    membershipSavings: 0.3,
  });
});

test("buildTimeSlots includes the ending hour once and formats meridiem labels", () => {
  assert.deepEqual(buildTimeSlots(11, 12, 30), [
    { label: "11:00 AM", value24: "11:00", meridiem: "AM" },
    { label: "11:30 AM", value24: "11:30", meridiem: "AM" },
    { label: "12:00 PM", value24: "12:00", meridiem: "PM" },
  ]);
});

test("time helpers build ISO strings, format clock values, and clamp invalid durations", () => {
  assert.equal(buildIsoFromDateAndTime("2026-04-07", "09:15"), "2026-04-07T09:15:00");
  assert.equal(formatTime24To12("00:05"), "12:05 AM");
  assert.equal(formatTime24To12("12:30"), "12:30 PM");

  const advanced = addMinutesToDateAndTime("2026-04-07", "23:50", 20);
  assert.deepEqual(advanced, {
    iso: "2026-04-08T04:10:00.000Z",
    date: "2026-04-08",
    time24: "00:10",
  });

  assert.equal(getMinutesBetween("2026-04-07T10:00:00.000Z", "2026-04-07T11:45:00.000Z"), 105);
  assert.equal(getMinutesBetween("2026-04-07T11:45:00.000Z", "2026-04-07T10:00:00.000Z"), 0);
  assert.equal(getMinutesBetween("invalid", "2026-04-07T10:00:00.000Z"), 0);
  assert.equal(formatDateTimeLabel("2026-04-07", "09:15"), "Apr 7, 9:15 AM");
});

test("enforceRateLimit tracks remaining slots, blocks overages, and resets after the window", () => {
  const originalNow = Date.now;
  let now = 1_000;

  Date.now = () => now;

  try {
    assert.deepEqual(enforceRateLimit("booking:1", 2, 500), {
      success: true,
      remaining: 1,
    });
    assert.deepEqual(enforceRateLimit("booking:1", 2, 500), {
      success: true,
      remaining: 0,
    });
    assert.deepEqual(enforceRateLimit("booking:1", 2, 500), {
      success: false,
      remaining: 0,
      retryAfterMs: 500,
    });

    now = 1_501;

    assert.deepEqual(enforceRateLimit("booking:1", 2, 500), {
      success: true,
      remaining: 1,
    });
  } finally {
    Date.now = originalNow;
  }
});

test("lead requests are listed and delivery skips when webhook config is missing outside production", async () => {
  const leadA = createLeadRequest({
    fullName: "Alex One",
    email: "alex@example.com",
    phone: "555-0001",
    requestType: "GENERAL",
    travelNeed: "Airport ride",
  });
  const leadB = createLeadRequest({
    fullName: "Bailey Two",
    email: "bailey@example.com",
    phone: "555-0002",
    requestType: "EVENT",
    travelNeed: "Event shuttle",
  });

  const listed = listLeadRequests();
  assert.equal(listed.length >= 2, true);
  assert.equal(new Set([listed[0]?.id, listed[1]?.id]).size, 2);
  assert.equal(listed.some((lead) => lead.id === leadA.id), true);
  assert.equal(listed.some((lead) => lead.id === leadB.id), true);

  const originalWebhook = process.env.LEADS_WEBHOOK_URL;
  const originalNodeEnv = process.env.NODE_ENV;

  delete process.env.LEADS_WEBHOOK_URL;
  process.env.NODE_ENV = "test";

  try {
    await assert.doesNotReject(() => deliverLeadRequest(leadA));
    await assert.doesNotReject(async () => {
      assert.deepEqual(await deliverLeadRequest(leadA), { delivered: false });
    });
  } finally {
    process.env.LEADS_WEBHOOK_URL = originalWebhook;
    process.env.NODE_ENV = originalNodeEnv;
  }
});

test("deliverLeadRequest posts to the configured webhook and surfaces delivery failures", async () => {
  const lead = createLeadRequest({
    fullName: "Casey Three",
    email: "casey@example.com",
    phone: "555-0003",
    requestType: "CORPORATE",
    travelNeed: "Corporate account",
  });

  const originalWebhook = process.env.LEADS_WEBHOOK_URL;
  const originalFetch = globalThis.fetch;

  process.env.LEADS_WEBHOOK_URL = "https://example.com/webhook";

  try {
    let requestBody = "";
    globalThis.fetch = (async (_input, init) => {
      requestBody = String(init?.body ?? "");
      return {
        ok: true,
      } as Response;
    }) as typeof fetch;

    assert.deepEqual(await deliverLeadRequest(lead), { delivered: true });
    assert.match(requestBody, /"source":"stridesuv\.com"/);
    assert.match(requestBody, /"id":"lead-/);

    globalThis.fetch = (async () => ({ ok: false } as Response)) as typeof fetch;

    await assert.rejects(() => deliverLeadRequest(lead), {
      message: "Lead routing failed.",
    });
  } finally {
    process.env.LEADS_WEBHOOK_URL = originalWebhook;
    globalThis.fetch = originalFetch;
  }
});
