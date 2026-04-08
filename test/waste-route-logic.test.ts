import test from "node:test";
import assert from "node:assert/strict";
import {
  driverRouteErrorStatus,
  executeDriverBookingUpdate,
  executeOrderAction,
  resolveAdminSessionNext,
  startAdminSession,
} from "../lib/waste-route-logic";

function buildOrderActionDeps(overrides: Record<string, unknown> = {}) {
  return {
    createMessage: async () => undefined,
    createOffer: async () => undefined,
    sendInvoice: async () => undefined,
    assignWorkspace: async () => undefined,
    createException: async () => undefined,
    resolveException: async () => undefined,
    sendChecklist: async () => undefined,
    ...overrides,
  };
}

test("resolveAdminSessionNext sends drivers to the mobile workspace", () => {
  assert.equal(resolveAdminSessionNext("DRIVER", "/ops/orders"), "/ops/driver-mobile");
});

test("resolveAdminSessionNext preserves explicit next path for office roles", () => {
  assert.equal(resolveAdminSessionNext("DISPATCHER", "/ops/orders"), "/ops/orders");
  assert.equal(resolveAdminSessionNext("BILLING"), "/ops/dashboard");
});

test("startAdminSession rejects rate-limited requests before authenticating", async () => {
  let authenticateCalls = 0;

  await assert.rejects(
    () =>
      startAdminSession(
        {
          tenantSlug: "acme",
          email: "OPS@EXAMPLE.COM",
          password: "Password123",
        },
        {
          enforceRateLimit: (key, limit, windowMs) => {
            assert.equal(key, "waste-admin:acme:ops@example.com");
            assert.equal(limit, 5);
            assert.equal(windowMs, 1000 * 60 * 10);
            return { success: false };
          },
          authenticateTenantAdmin: async () => {
            authenticateCalls += 1;
            return null;
          },
        },
      ),
    {
      message: "Too many admin sign-in attempts. Please wait and try again.",
    },
  );

  assert.equal(authenticateCalls, 0);
});

test("startAdminSession rejects invalid office credentials", async () => {
  await assert.rejects(
    () =>
      startAdminSession(
        {
          tenantSlug: "acme",
          email: "dispatcher@example.com",
          password: "Password123",
        },
        {
          enforceRateLimit: () => ({ success: true }),
          authenticateTenantAdmin: async () => null,
        },
      ),
    {
      message: "Invalid office credentials.",
    },
  );
});

test("startAdminSession returns the authenticated session and resolved next path", async () => {
  const result = await startAdminSession(
    {
      tenantSlug: "acme",
      email: "driver@example.com",
      password: "Password123",
      nextPath: "/ops/orders",
    },
    {
      enforceRateLimit: () => ({ success: true }),
      authenticateTenantAdmin: async () => ({
        userId: "usr_driver",
        email: "driver@example.com",
        role: "DRIVER",
      }),
    },
  );

  assert.deepEqual(result, {
    next: "/ops/driver-mobile",
    session: {
      userId: "usr_driver",
      email: "driver@example.com",
      role: "DRIVER",
    },
  });
});

test("executeOrderAction defaults assignment fields before delegating", async () => {
  let received: unknown;

  const result = await executeOrderAction(
    {
      action: "ASSIGN",
      tenantSlug: "acme",
      orderId: "ord_123",
    },
    {
      userId: "usr_1",
      email: "dispatcher@example.com",
      role: "DISPATCHER",
    },
    {
      createMessage: async () => undefined,
      createOffer: async () => undefined,
      sendInvoice: async () => undefined,
      assignWorkspace: async (input) => {
        received = input;
        return { ok: true };
      },
      createException: async () => undefined,
      resolveException: async () => undefined,
      sendChecklist: async () => undefined,
    },
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    orderId: "ord_123",
    assignedDriverId: null,
    assignedTruckId: null,
    dispatchNow: false,
    note: undefined,
    actor: {
      userId: "usr_1",
      email: "dispatcher@example.com",
      role: "DISPATCHER",
    },
  });
  assert.deepEqual(result, { ok: true });
});

test("executeOrderAction includes staffRole for exceptions", async () => {
  let received: unknown;

  await executeOrderAction(
    {
      action: "EXCEPTION",
      tenantSlug: "acme",
      orderId: "ord_456",
      code: "BLOCKED_ACCESS",
      message: "Gate locked",
    },
    {
      userId: "usr_2",
      email: "driver@example.com",
      role: "DRIVER",
    },
    {
      createMessage: async () => undefined,
      createOffer: async () => undefined,
      sendInvoice: async () => undefined,
      assignWorkspace: async () => undefined,
      createException: async (input) => {
        received = input;
        return undefined;
      },
      resolveException: async () => undefined,
      sendChecklist: async () => undefined,
    },
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    orderId: "ord_456",
    code: "BLOCKED_ACCESS",
    message: "Gate locked",
    actor: {
      userId: "usr_2",
      email: "driver@example.com",
      role: "DRIVER",
      staffRole: "DRIVER",
    },
  });
});

test("executeOrderAction forwards message payloads to createMessage", async () => {
  let received: unknown;

  const result = await executeOrderAction(
    {
      action: "MESSAGE",
      tenantSlug: "acme",
      orderId: "ord_msg",
      audience: "CUSTOMER",
      body: "Your driver is en route.",
      channel: "SMS",
    },
    {
      userId: "usr_msg",
      email: "ops@example.com",
      role: "OFFICE_STAFF",
    },
    buildOrderActionDeps({
      createMessage: async (input: unknown) => {
        received = input;
        return { messageId: "msg_1" };
      },
    }),
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    orderId: "ord_msg",
    audience: "CUSTOMER",
    body: "Your driver is en route.",
    channel: "SMS",
    actor: {
      userId: "usr_msg",
      email: "ops@example.com",
      role: "OFFICE_STAFF",
    },
  });
  assert.deepEqual(result, { messageId: "msg_1" });
});

test("executeOrderAction forwards offer payloads to createOffer", async () => {
  let received: unknown;

  const result = await executeOrderAction(
    {
      action: "OFFER",
      tenantSlug: "acme",
      orderId: "ord_offer",
      amount: 450,
      expiresAt: "2026-04-08T15:00:00.000Z",
      message: "Same-day swap available.",
      channel: "EMAIL",
    },
    {
      userId: "usr_offer",
      email: "billing@example.com",
      role: "BILLING",
    },
    buildOrderActionDeps({
      createOffer: async (input: unknown) => {
        received = input;
        return { offerId: "offer_1" };
      },
    }),
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    orderId: "ord_offer",
    amount: 450,
    expiresAt: "2026-04-08T15:00:00.000Z",
    message: "Same-day swap available.",
    channel: "EMAIL",
    actor: {
      userId: "usr_offer",
      email: "billing@example.com",
      role: "BILLING",
    },
  });
  assert.deepEqual(result, { offerId: "offer_1" });
});

test("executeOrderAction forwards invoice and exception resolution payloads", async () => {
  const received = {
    invoice: undefined as unknown,
    resolution: undefined as unknown,
  };

  const session = {
    userId: "usr_flow",
    email: "dispatch@example.com",
    role: "DISPATCHER" as const,
  };

  const deps = buildOrderActionDeps({
    sendInvoice: async (input: unknown) => {
      received.invoice = input;
      return { invoiceId: "inv_1" };
    },
    resolveException: async (input: unknown) => {
      received.resolution = input;
      return { resolved: true };
    },
  });

  const invoiceResult = await executeOrderAction(
    {
      action: "SEND_INVOICE",
      tenantSlug: "acme",
      orderId: "ord_invoice",
      channel: "EMAIL",
    },
    session,
    deps,
  );

  const resolutionResult = await executeOrderAction(
    {
      action: "RESOLVE_EXCEPTION",
      tenantSlug: "acme",
      orderId: "ord_exception",
      nextStatus: "ACTIVE_RENTAL",
      message: "Swap completed on site.",
    },
    session,
    deps,
  );

  assert.deepEqual(received.invoice, {
    tenantSlug: "acme",
    orderId: "ord_invoice",
    channel: "EMAIL",
    actor: {
      userId: "usr_flow",
      email: "dispatch@example.com",
      role: "DISPATCHER",
    },
  });
  assert.deepEqual(received.resolution, {
    tenantSlug: "acme",
    orderId: "ord_exception",
    nextStatus: "ACTIVE_RENTAL",
    message: "Swap completed on site.",
    actor: {
      userId: "usr_flow",
      email: "dispatch@example.com",
      role: "DISPATCHER",
    },
  });
  assert.deepEqual(invoiceResult, { invoiceId: "inv_1" });
  assert.deepEqual(resolutionResult, { resolved: true });
});

test("executeOrderAction falls back to sendChecklist for checklist requests", async () => {
  let received: unknown;

  const result = await executeOrderAction(
    {
      action: "SEND_CHECKLIST",
      tenantSlug: "acme",
      orderId: "ord_checklist",
      channel: "SMS",
    },
    {
      userId: "usr_check",
      email: "ops@example.com",
      role: "COMPANY_ADMIN",
    },
    buildOrderActionDeps({
      sendChecklist: async (input: unknown) => {
        received = input;
        return { checklist: "sent" };
      },
    }),
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    orderId: "ord_checklist",
    channel: "SMS",
    actor: {
      userId: "usr_check",
      email: "ops@example.com",
      role: "COMPANY_ADMIN",
    },
  });
  assert.deepEqual(result, { checklist: "sent" });
});

test("executeDriverBookingUpdate forwards status updates with driver actor context", async () => {
  let received: unknown;

  const result = await executeDriverBookingUpdate(
    {
      action: "STATUS",
      tenantSlug: "acme",
      bookingId: "book_1",
      status: "DELIVERED",
      note: "Dropped curbside.",
    },
    {
      userId: "usr_driver",
      email: "driver@example.com",
      role: "DRIVER",
    },
    {
      updateDriverBooking: async (input) => {
        received = input;
        return { bookingId: "book_1", status: "DELIVERED" };
      },
      createException: async () => undefined,
    },
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    bookingId: "book_1",
    status: "DELIVERED",
    note: "Dropped curbside.",
    actorUserId: "usr_driver",
    actorRole: "DRIVER",
  });
  assert.deepEqual(result, { bookingId: "book_1", status: "DELIVERED" });
});

test("executeDriverBookingUpdate creates exceptions with mirrored staff role metadata", async () => {
  let received: unknown;

  const result = await executeDriverBookingUpdate(
    {
      action: "EXCEPTION",
      tenantSlug: "acme",
      bookingId: "book_2",
      code: "BLOCKED_ACCESS",
      note: "Locked gate",
    },
    {
      userId: "usr_dispatch",
      email: "dispatch@example.com",
      role: "DISPATCHER",
    },
    {
      updateDriverBooking: async () => undefined,
      createException: async (input) => {
        received = input;
        return { exceptionId: "exc_1" };
      },
    },
  );

  assert.deepEqual(received, {
    tenantSlug: "acme",
    orderId: "book_2",
    code: "BLOCKED_ACCESS",
    message: "Locked gate",
    actor: {
      userId: "usr_dispatch",
      email: "dispatch@example.com",
      role: "DISPATCHER",
      staffRole: "DISPATCHER",
    },
  });
  assert.deepEqual(result, { exceptionId: "exc_1" });
});

test("driverRouteErrorStatus returns access error status and defaults everything else to 400", () => {
  const accessError = Object.assign(new Error("denied"), {
    name: "WasteAccessError",
    status: 403,
  });

  assert.equal(driverRouteErrorStatus(accessError), 403);
  assert.equal(driverRouteErrorStatus(new Error("other")), 400);
  assert.equal(driverRouteErrorStatus("nope"), 400);
});
