import assert from "node:assert/strict";
import test from "node:test";

import {
  estimateQuote,
  getAvailabilitySnapshot,
  getDefaultTenant,
  getPortalSnapshot,
  getSeedTenants,
} from "../lib/waste-platform";

function buildTenantFixture() {
  const tenant = getSeedTenants()[0];

  assert.ok(tenant, "expected a seeded tenant fixture");
  assert.ok(tenant.dumpsterSizes.length >= 1, "expected dumpster sizes");
  assert.ok(tenant.serviceAreas.length >= 1, "expected service areas");
  assert.ok(tenant.customers.length >= 2, "expected customers");

  const sizeId = tenant.dumpsterSizes[0]!.id;
  const serviceAreaId = tenant.serviceAreas[0]!.id;
  const customerId = tenant.customers[0]!.id;

  tenant.containers = [
    {
      ...tenant.containers[0]!,
      id: "container_available_a",
      sizeId,
      status: "AVAILABLE",
    },
    {
      ...tenant.containers[0]!,
      id: "container_available_b",
      sizeId,
      status: "DELIVERED",
    },
    {
      ...tenant.containers[0]!,
      id: "container_maintenance",
      sizeId,
      status: "MAINTENANCE",
    },
  ];

  tenant.bookings = [
    {
      ...tenant.bookings[0]!,
      id: "booking_overlap_a",
      customerId,
      sizeId,
      serviceAreaId,
      dropoffDate: "2026-04-10",
      pickupDate: "2026-04-12",
      status: "SCHEDULED",
    },
    {
      ...tenant.bookings[0]!,
      id: "booking_overlap_b",
      customerId,
      sizeId,
      serviceAreaId,
      dropoffDate: "2026-04-11",
      pickupDate: "2026-04-13",
      status: "COMPLETED",
    },
  ];

  tenant.invoices = [
    {
      ...tenant.invoices[0]!,
      id: "invoice_open",
      bookingId: "booking_overlap_a",
      amount: 640,
      status: "SENT",
    },
  ];

  return tenant;
}

test("estimateQuote adds service premiums, extra days, and area surcharges", () => {
  const tenant = buildTenantFixture();
  const size = tenant.dumpsterSizes[0]!;
  const area = tenant.serviceAreas[0]!;

  const sameDay = estimateQuote(tenant, size.id, area.id, "2026-04-10", "2026-04-15", "Same day");
  assert.equal(sameDay.baseRate, size.basePrice);
  assert.equal(sameDay.areaSurcharge, area.tripSurcharge);
  assert.equal(sameDay.servicePremium, 95);
  assert.equal(sameDay.extraDays, 0);
  assert.equal(sameDay.environmentalFee, 25);
  assert.equal(sameDay.total, size.basePrice + area.tripSurcharge + 95 + 25);

  const priorityWithFallbackIds = estimateQuote(
    tenant,
    "missing-size",
    "missing-area",
    "2026-04-10",
    "2026-04-20",
    "Priority",
  );
  assert.equal(priorityWithFallbackIds.servicePremium, 45);
  const expectedExtraDays = Math.max(0, 10 - size.includedDays);
  assert.equal(priorityWithFallbackIds.extraDays, expectedExtraDays);
  assert.equal(priorityWithFallbackIds.extraDayFee, size.extraDayFee * expectedExtraDays);
});

test("getAvailabilitySnapshot ignores maintenance inventory and completed bookings", () => {
  const tenant = buildTenantFixture();
  const sizeId = tenant.dumpsterSizes[0]!.id;

  const snapshot = getAvailabilitySnapshot(tenant, sizeId, "2026-04-11", "2026-04-12");
  assert.deepEqual(snapshot, {
    totalContainers: 2,
    overlappingBookings: 1,
    remainingContainers: 1,
    isAvailable: true,
  });

  const ignoredCurrentBooking = getAvailabilitySnapshot(tenant, sizeId, "2026-04-11", "2026-04-12", "booking_overlap_a");
  assert.deepEqual(ignoredCurrentBooking, {
    totalContainers: 2,
    overlappingBookings: 0,
    remainingContainers: 2,
    isAvailable: true,
  });

  tenant.containers = tenant.containers.slice(0, 1);
  const exhausted = getAvailabilitySnapshot(tenant, sizeId, "2026-04-11", "2026-04-12");
  assert.equal(exhausted.isAvailable, false);
  assert.equal(exhausted.remainingContainers, 0);
});

test("getPortalSnapshot returns linked records and null for unknown customers", () => {
  const tenant = buildTenantFixture();
  const customerId = tenant.customers[0]!.id;

  const snapshot = getPortalSnapshot(tenant, customerId);
  assert.ok(snapshot);
  assert.equal(snapshot.bookings.length, 2);
  assert.equal(snapshot.invoices.length, 1);
  assert.equal(snapshot.invoices[0]?.bookingId, "booking_overlap_a");

  assert.equal(getPortalSnapshot(tenant, "missing"), null);
});

test("getDefaultTenant prefers a public tenant when one exists", () => {
  const tenant = getDefaultTenant();

  assert.ok(tenant);
  assert.equal(tenant.publiclyListed, true);
});
