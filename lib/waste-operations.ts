import "server-only";

import { TenantRecord, formatCurrency, serviceAreaLabelFor, sizeLabelFor } from "@/lib/waste-platform";

function percent(value: number) {
  return `${Math.round(value)}%`;
}

function jobLabel(tenant: TenantRecord, bookingId: string) {
  const booking = tenant.bookings.find((item) => item.id === bookingId);

  if (!booking) {
    return "Booking";
  }

  return `${sizeLabelFor(tenant, booking.sizeId)} • ${booking.materialType}`;
}

function customerNameFor(tenant: TenantRecord, customerId: string) {
  return tenant.customers.find((customer) => customer.id === customerId)?.company ??
    tenant.customers.find((customer) => customer.id === customerId)?.name ??
    "Customer";
}

function bookingEtaLabel(bookingDate: string) {
  const value = new Date(bookingDate);

  if (Number.isNaN(value.getTime())) {
    return "Date pending";
  }

  return value.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getDispatchWorkspaceData(tenant: TenantRecord) {
  const newRequests = tenant.bookings.filter((booking) => booking.status === "NEW_REQUEST" || booking.status === "QUOTED");
  const scheduled = tenant.bookings.filter((booking) => booking.status === "SCHEDULED");
  const onSite = tenant.bookings.filter((booking) => booking.status === "DELIVERED" || booking.status === "PICKUP_REQUESTED");
  const attention = tenant.bookings.filter((booking) => booking.status === "OVERDUE");

  return {
    metrics: [
      { label: "New requests", value: String(newRequests.length) },
      { label: "Scheduled", value: String(scheduled.length), tone: "success" as const },
      { label: "On site", value: String(onSite.length) },
      { label: "Attention", value: String(attention.length), tone: "danger" as const },
    ],
    columns: [
      {
        title: "New requests",
        tone: "default" as const,
        jobs: newRequests.map((booking) => ({
          orderNumber: booking.orderNumber,
          label: jobLabel(tenant, booking.id),
          customer: customerNameFor(tenant, booking.customerId),
          address: booking.serviceAddress,
          eta: bookingEtaLabel(booking.dropoffDate),
          notes: booking.notes ?? serviceAreaLabelFor(tenant, booking.serviceAreaId),
        })),
      },
      {
        title: "Scheduled",
        tone: "success" as const,
        jobs: scheduled.map((booking) => ({
          orderNumber: booking.orderNumber,
          label: jobLabel(tenant, booking.id),
          customer: customerNameFor(tenant, booking.customerId),
          address: booking.serviceAddress,
          eta: `Drop ${bookingEtaLabel(booking.dropoffDate)}`,
          notes: booking.driverName ? `Assigned to ${booking.driverName}` : "Driver pending",
        })),
      },
      {
        title: "On site",
        tone: "success" as const,
        jobs: onSite.map((booking) => ({
          orderNumber: booking.orderNumber,
          label: jobLabel(tenant, booking.id),
          customer: customerNameFor(tenant, booking.customerId),
          address: booking.serviceAddress,
          eta: `Pickup ${bookingEtaLabel(booking.pickupDate)}`,
          notes: booking.status === "PICKUP_REQUESTED" ? "Customer ready for pickup." : "Container delivered.",
        })),
      },
      {
        title: "Attention",
        tone: "danger" as const,
        jobs: attention.map((booking) => ({
          orderNumber: booking.orderNumber,
          label: jobLabel(tenant, booking.id),
          customer: customerNameFor(tenant, booking.customerId),
          address: booking.serviceAddress,
          eta: `Past due since ${bookingEtaLabel(booking.pickupDate)}`,
          notes: booking.notes ?? "Needs office follow-up.",
        })),
      },
    ],
  };
}

export function getAssetWorkspaceData(tenant: TenantRecord) {
  const available = tenant.containers.filter((container) => container.status === "AVAILABLE" || container.status === "IN_YARD").length;
  const onSite = tenant.containers.filter((container) => container.status === "DELIVERED" || container.status === "PICKUP_REQUESTED").length;
  const maintenance = tenant.containers.filter((container) => container.status === "MAINTENANCE").length;

  return {
    metrics: [
      { label: "Total assets", value: String(tenant.containers.length) },
      { label: "Available now", value: String(available), tone: "success" as const },
      { label: "On site", value: String(onSite) },
      { label: "Maintenance", value: String(maintenance), tone: "danger" as const },
    ],
    rows: tenant.containers.map((container) => ({
      assetId: container.code,
      size: sizeLabelFor(tenant, container.sizeId),
      location: container.yard,
      history: container.nextAvailable,
      status: container.status,
      utilization: onSite ? `${container.status === "DELIVERED" ? "Active job" : container.status === "AVAILABLE" ? "Ready" : "Tracked"}` : "Tracked",
    })),
  };
}

export function getBillingWorkspaceData(tenant: TenantRecord) {
  const paidAmount = tenant.invoices.filter((invoice) => invoice.status === "PAID").reduce((sum, invoice) => sum + invoice.amount, 0);
  const openAmount = tenant.invoices.filter((invoice) => invoice.status !== "PAID").reduce((sum, invoice) => sum + invoice.amount, 0);
  const pastDueCount = tenant.invoices.filter((invoice) => invoice.status === "PAST_DUE").length;

  return {
    metrics: [
      { label: "Open balance", value: formatCurrency(openAmount) },
      { label: "Collected", value: formatCurrency(paidAmount), tone: "success" as const },
      { label: "Past due invoices", value: String(pastDueCount), tone: pastDueCount ? "danger" as const : "default" as const },
      { label: "Invoices", value: String(tenant.invoices.length) },
    ],
    rows: tenant.invoices.map((invoice) => {
      const booking = tenant.bookings.find((item) => item.id === invoice.bookingId);
      return {
        invoice: invoice.invoiceNumber,
        customer: booking ? customerNameFor(tenant, booking.customerId) : "Customer",
        amount: formatCurrency(invoice.amount),
        method: invoice.status === "PAID" ? "Card / ACH captured" : `Due ${invoice.dueDate}`,
        status: invoice.status,
        action: invoice.status === "PAST_DUE" ? "Follow up now" : invoice.status === "PAID" ? "Receipt sent" : "Awaiting payment",
      };
    }),
  };
}

export function getReportingWorkspaceData(tenant: TenantRecord) {
  const paidRevenue = tenant.invoices.filter((invoice) => invoice.status === "PAID").reduce((sum, invoice) => sum + invoice.amount, 0);
  const bookedRevenue = tenant.invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const activeRentals = tenant.bookings.filter((booking) => ["SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"].includes(booking.status)).length;
  const utilizationBase = tenant.containers.length || 1;
  const utilizedAssets = tenant.containers.filter((container) => ["DELIVERED", "PICKUP_REQUESTED", "RESERVED"].includes(container.status)).length;
  const utilizationRate = (utilizedAssets / utilizationBase) * 100;
  const overdueRentals = tenant.bookings.filter((booking) => booking.status === "OVERDUE").length;
  const avgRentalLength =
    tenant.bookings.length > 0
      ? tenant.bookings.reduce((sum, booking) => {
          const start = new Date(booking.dropoffDate).getTime();
          const end = new Date(booking.pickupDate).getTime();
          return sum + Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
        }, 0) / tenant.bookings.length
      : 0;

  return {
    metrics: [
      { label: "Booked revenue", value: formatCurrency(bookedRevenue) },
      { label: "Collected revenue", value: formatCurrency(paidRevenue), tone: "success" as const },
      { label: "Asset utilization", value: percent(utilizationRate) },
      { label: "Overdue rentals", value: String(overdueRentals), tone: overdueRentals ? "danger" as const : "default" as const },
    ],
    highlights: [
      `${activeRentals} active rental${activeRentals === 1 ? "" : "s"} currently need dispatch visibility.`,
      `${overdueRentals} overdue rental${overdueRentals === 1 ? "" : "s"} need customer follow-up today.`,
      `Average rental length is ${avgRentalLength.toFixed(1)} day${avgRentalLength >= 1.5 || avgRentalLength === 0 ? "s" : ""}.`,
      `${tenant.invoices.filter((invoice) => invoice.status === "PAST_DUE").length} invoice${tenant.invoices.filter((invoice) => invoice.status === "PAST_DUE").length === 1 ? "" : "s"} are currently past due.`,
    ],
  };
}
