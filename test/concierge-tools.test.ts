import assert from "node:assert/strict";
import test from "node:test";

import { buildConciergeToolContext } from "../lib/concierge-tools";

test("buildConciergeToolContext recommends the sprinter for large airport groups", () => {
  const result = buildConciergeToolContext("Need an airport pickup at JFK for a party of 8 with 10 bags.");

  assert.match(result.context, /Mercedes-Benz Sprinter/);
  assert.match(result.context, /10 seats and 12 bags/);
  assert.match(result.context, /Airport guidance for JFK/);
  assert.match(result.context, /\$530/);
  assert.ok(result.suggestions.includes("Do I need meet-and-greet?"));
});

test("buildConciergeToolContext favors the executive SUV for hourly itineraries", () => {
  const result = buildConciergeToolContext("Looking for an hourly roadshow for 4 passengers with 3 bags.");

  assert.match(result.context, /GMC Yukon Denali XL/);
  assert.match(result.context, /Business itineraries and family airport runs/);
  assert.match(result.context, /typical hourly before route-specific changes/);
  assert.match(result.context, /\$580/);
});

test("buildConciergeToolContext uses prior messages to surface membership and booking guidance", () => {
  const result = buildConciergeToolContext("How do I schedule this ride?", [
    { role: "user", content: "Which membership is best for frequent airport trips?" },
  ]);

  assert.match(result.context, /Membership plans:/);
  assert.match(result.context, /Booking guidance:/);
  assert.equal(result.suggestions.length <= 4, true);
  assert.ok(result.suggestions.includes("Can I book as a guest first?"));
});

test("buildConciergeToolContext returns no context when no supported keywords are present", () => {
  assert.deepEqual(buildConciergeToolContext("Hello there"), {
    context: "",
    suggestions: [],
  });
});
