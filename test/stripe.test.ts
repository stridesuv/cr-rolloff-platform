import assert from "node:assert/strict";
import test from "node:test";

import { getStripeClient, getStripeWebhookSecret } from "../lib/stripe";

test("getStripeClient returns null for missing or demo credentials and memoizes a real client", () => {
  const originalSecretKey = process.env.STRIPE_SECRET_KEY;

  try {
    delete process.env.STRIPE_SECRET_KEY;
    assert.equal(getStripeClient(), null);

    process.env.STRIPE_SECRET_KEY = "sk_test_demo_123";
    assert.equal(getStripeClient(), null);

    process.env.STRIPE_SECRET_KEY = "sk_test_123";

    const firstClient = getStripeClient();
    const secondClient = getStripeClient();

    assert.notEqual(firstClient, null);
    assert.equal(firstClient, secondClient);
    assert.equal(typeof firstClient?.checkout.sessions.create, "function");
  } finally {
    process.env.STRIPE_SECRET_KEY = originalSecretKey;
  }
});

test("getStripeWebhookSecret ignores missing and demo secrets", () => {
  const originalWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  try {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    assert.equal(getStripeWebhookSecret(), null);

    process.env.STRIPE_WEBHOOK_SECRET = "whsec_demo_123";
    assert.equal(getStripeWebhookSecret(), null);

    process.env.STRIPE_WEBHOOK_SECRET = "whsec_live_123";
    assert.equal(getStripeWebhookSecret(), "whsec_live_123");
  } finally {
    process.env.STRIPE_WEBHOOK_SECRET = originalWebhookSecret;
  }
});
