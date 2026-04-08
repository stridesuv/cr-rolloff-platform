import assert from "node:assert/strict";
import test from "node:test";

import {
  getAssetWorkspaceData,
  getBillingWorkspaceData,
  getDispatchWorkspaceData,
  getReportingWorkspaceData,
} from "../lib/waste-operations";
import { getSeedTenants } from "../lib/waste-platform";

function buildTenantFixture() {
  const tenant = getSeedTenants()[0];

  assert.ok(tenant, "expected a seeded tenant fixture");

  const [firstCustomer, secondCustomer] = tenant.customers;
  const [firstBooking] = tenant.bookings;
  const [firstInvoice] = tenant.invoices;
  const [firstContainer] = tenant.containers;
  const [firstSize] = tenant.dumpsterSizes;
  const [firstArea] = tenant.serviceAreas;

  assert.ok(firstCustomer && secondCustomer && firstBooking && firstInvoice && firstContainer && firstSize && firstArea);

  tenant.customers = [
    {
      ...firstCustomer,
      id: "customer_company",
      company: "Atlas Demo Co",
      name: "Alex Atlas",
    },
    {
      ...secondCustomer,
      id: "customer_name_only",
      company: undefined,
      name: "Jamie Solo",
    },
  ];

  tenant.bookings = [
    {
      ...firstBooking,
      id: "booking_new",
      orderNumber: "ORD-NEW",
      customerId: "customer_company",
      sizeId: firstSize.id,
      serviceAreaId: firstArea.id,
      status: "NEW_REQUEST",
      serviceAddress: "101 New Request Ave",
      dropoffDate: "2026-04-10",
      pickupDate: "2026-04-12",
      materialType: "Mixed debris",
      notes: undefined,
    },
    {
      ...firstBooking,
      id: "booking_scheduled",
      orderNumber: "ORD-SCHEDULED",
      customerId: "customer_name_only",
      sizeId: firstSize.id,
      serviceAreaId: firstArea.id,
      status: "SCHEDULED",
      serviceAddress: "202 Scheduled St",
      dropoffDate: "2026-04-11",
      pickupDate: "2026-04-13",
      driverName: "Driver Diaz",
    },
    {
      ...firstBooking,
      id: "booking_on_site",
      orderNumber: "ORD-ON-SITE",
      customerId: "customer_name_only",
      sizeId: firstSize.id,
      serviceAreaId: firstArea.id,
      status: "PICKUP_REQUESTED",
      serviceAddress: "303 On Site Blvd",
      dropoffDate: "2026-04-08",
      pickupDate: "2026-04-14",
    },
    {
      ...firstBooking,
      id: "booking_attention",
      orderNumber: "ORD-OVERDUE",
      customerId: "customer_company",
      sizeId: "missing-size",
      serviceAreaId: firstArea.id,
      status: "OVERDUE",
      serviceAddress: "404 Attention Rd",
      dropoffDate: "invalid-date",
      pickupDate: "invalid-date",
      notes: undefined,
    },
  ];

  tenant.containers = [
    {
      ...firstContainer,
      id: "container_available",
      code: "CAN-100",
      sizeId: firstSize.id,
      status: "AVAILABLE",
      yard: "North Yard",
      nextAvailable: "Available today",
    },
    {
      ...firstContainer,
      id: "container_delivered",
      code: "CAN-200",
      sizeId: firstSize.id,
      status: "DELIVERED",
      yard: "Customer site",
      nextAvailable: "Pickup Apr 14",
    },
    {
      ...firstContainer,
      id: "container_maintenance",
      code: "CAN-300",
      sizeId: firstSize.id,
      status: "MAINTENANCE",
      yard: "Service bay",
      nextAvailable: "Awaiting repair",
    },
  ];

  tenant.invoices = [
    {
      ...firstInvoice,
      id: "invoice_paid",
      bookingId: "booking_scheduled",
      invoiceNumber: "INV-PAID",
      amount: 500,
      status: "PAID",
      dueDate: "2026-04-20",
    },
    {
      ...firstInvoice,
      id: "invoice_past_due",
      bookingId: "booking_attention",
      invoiceNumber: "INV-PAST-DUE",
      amount: 275,
      status: "PAST_DUE",
      dueDate: "2026-04-18",
    },
    {
      ...firstInvoice,
      id: "invoice_orphan",
      bookingId: "missing-booking",
      invoiceNumber: "INV-ORPHAN",
      amount: 125,
      status: "SENT",
      dueDate: "2026-04-19",
    },
  ];

  return tenant;
}

test("getDispatchWorkspaceData groups bookings by status with fallbacks for missing labels", () => {
  const tenant = buildTenantFixture();

  const workspace = getDispatchWorkspaceData(tenant);

  assert.deepEqual(workspace.metrics, [
    { label: "New requests", value: "1" },
    { label: "Scheduled", value: "1", tone: "success" },
    { label: "On site", value: "1" },
    { label: "Attention", value: "1", tone: "danger" },
  ]);

  assert.equal(workspace.columns[0]?.jobs[0]?.customer, "Atlas Demo Co");
  assert.equal(workspace.columns[0]?.jobs[0]?.notes, tenant.serviceAreas[0]?.name);
  assert.equal(workspace.columns[1]?.jobs[0]?.notes, "Assigned to Driver Diaz");
  assert.equal(workspace.columns[2]?.jobs[0]?.notes, "Customer ready for pickup.");
  assert.equal(workspace.columns[3]?.jobs[0]?.label, "missing-size • Construction");
  assert.equal(workspace.columns[3]?.jobs[0]?.eta, "Past due since Date pending");
  assert.equal(workspace.columns[3]?.jobs[0]?.notes, "Needs office follow-up.");
});

test("getAssetWorkspaceData summarizes inventory counts and per-container utilization", () => {
  const tenant = buildTenantFixture();

  const workspace = getAssetWorkspaceData(tenant);

  assert.deepEqual(workspace.metrics, [
    { label: "Total assets", value: "3" },
    { label: "Available now", value: "1", tone: "success" },
    { label: "On site", value: "1" },
    { label: "Maintenance", value: "1", tone: "danger" },
  ]);

  assert.deepEqual(
    workspace.rows.map((row) => ({ assetId: row.assetId, utilization: row.utilization })),
    [
      { assetId: "CAN-100", utilization: "Ready" },
      { assetId: "CAN-200", utilization: "Active job" },
      { assetId: "CAN-300", utilization: "Tracked" },
    ],
  );
});

test("getBillingWorkspaceData and getReportingWorkspaceData cover invoice fallbacks and empty utilization", () => {
  const tenant = buildTenantFixture();

  const billing = getBillingWorkspaceData(tenant);
  assert.deepEqual(billing.metrics, [
    { label: "Open balance", value: "$400" },
    { label: "Collected", value: "$500", tone: "success" },
    { label: "Past due invoices", value: "1", tone: "danger" },
    { label: "Invoices", value: "3" },
  ]);
  assert.equal(billing.rows[0]?.method, "Card / ACH captured");
  assert.equal(billing.rows[1]?.action, "Follow up now");
  assert.equal(billing.rows[2]?.customer, "Customer");
  assert.equal(billing.rows[2]?.method, "Due 2026-04-19");

  tenant.containers = [];
  tenant.bookings = [];
  tenant.invoices = [];

  const reporting = getReportingWorkspaceData(tenant);
  assert.deepEqual(reporting.metrics, [
    { label: "Booked revenue", value: "$0" },
    { label: "Collected revenue", value: "$0", tone: "success" },
    { label: "Asset utilization", value: "0%" },
    { label: "Overdue rentals", value: "0", tone: "default" },
  ]);
  assert.deepEqual(reporting.highlights, [
    "0 active rentals currently need dispatch visibility.",
    "0 overdue rentals need customer follow-up today.",
    "Average rental length is 0.0 days.",
    "0 invoices are currently past due.",
  ]);
});
