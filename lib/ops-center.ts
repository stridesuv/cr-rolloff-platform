import "server-only";

import {
  BookingRecord,
  BookingStatus,
  formatCurrency,
  InvoiceStatus,
  serviceAreaLabelFor,
  sizeLabelFor,
  TenantRecord,
} from "@/lib/waste-platform";

const DEFAULT_PAGE_SIZE = 8;

function clampPage(value?: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
}

function contains(haystack: string | undefined, needle: string) {
  return (haystack ?? "").toLowerCase().includes(needle.toLowerCase());
}

function formatDate(value?: string) {
  if (!value) {
    return "Pending";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(value?: string) {
  if (!value) {
    return "Pending";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function statusLabel(status: BookingStatus | InvoiceStatus) {
  return status.replaceAll("_", " ");
}

function bookingCustomerName(tenant: TenantRecord, customerId: string) {
  const customer = tenant.customers.find((item) => item.id === customerId);
  return customer?.company ?? customer?.name ?? "Customer";
}

function bookingInvoice(tenant: TenantRecord, bookingId: string) {
  return tenant.invoices.find((invoice) => invoice.bookingId === bookingId);
}

function bookingServiceType(booking: BookingRecord) {
  if (booking.status === "PICKUP_REQUESTED") {
    return "Pickup";
  }

  if ((booking.notes ?? "").toLowerCase().includes("swap")) {
    return "Swap";
  }

  return booking.requestMode === "QUOTE" ? "Quote" : "Delivery";
}

function paginate<T>(items: T[], page: number, pageSize = DEFAULT_PAGE_SIZE) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    page: safePage,
    pageSize,
    total,
    totalPages,
    items: items.slice(start, start + pageSize),
  };
}

function invoiceAmountForCustomer(tenant: TenantRecord, customerId: string) {
  const customerBookingIds = new Set(
    tenant.bookings.filter((booking) => booking.customerId === customerId).map((booking) => booking.id),
  );

  return tenant.invoices
    .filter((invoice) => customerBookingIds.has(invoice.bookingId) && invoice.status !== "PAID")
    .reduce((sum, invoice) => sum + invoice.amount, 0);
}

function bookingTimeline(tenant: TenantRecord, booking: BookingRecord) {
  const events = [
    {
      title: "Order requested",
      when: formatDateTime(booking.requestedAt),
      detail: `${bookingCustomerName(tenant, booking.customerId)} requested ${sizeLabelFor(tenant, booking.sizeId)} service.`,
    },
    {
      title: "Drop-off window",
      when: formatDate(booking.dropoffDate),
      detail: `${bookingServiceType(booking)} scheduled for ${serviceAreaLabelFor(tenant, booking.serviceAreaId)}.`,
    },
    {
      title: "Pickup window",
      when: formatDate(booking.pickupDate),
      detail: booking.status === "PICKUP_REQUESTED" ? "Customer requested pickup." : "Pickup target currently on file.",
    },
  ];

  const invoice = bookingInvoice(tenant, booking.id);

  if (invoice) {
    events.push({
      title: "Invoice state",
      when: formatDate(invoice.dueDate),
      detail: `Invoice ${invoice.invoiceNumber} is ${statusLabel(invoice.status).toLowerCase()}.`,
    });
  }

  return events;
}

function recentActivity(tenant: TenantRecord) {
  return [
    ...tenant.bookings.map((booking) => ({
      id: `booking-${booking.id}`,
      at: booking.requestedAt,
      title: `${booking.orderNumber} ${statusLabel(booking.status).toLowerCase()}`,
      detail: `${bookingCustomerName(tenant, booking.customerId)} • ${sizeLabelFor(tenant, booking.sizeId)} • ${booking.serviceAddress}`,
      href: `/orders/${booking.id}`,
    })),
    ...tenant.invoices.map((invoice) => ({
      id: `invoice-${invoice.id}`,
      at: new Date(`${invoice.dueDate}T12:00:00Z`).toISOString(),
      title: `${invoice.invoiceNumber} ${statusLabel(invoice.status).toLowerCase()}`,
      detail: `${formatCurrency(invoice.amount)} due ${formatDate(invoice.dueDate)}`,
      href: `/invoices?search=${encodeURIComponent(invoice.invoiceNumber)}`,
    })),
  ]
    .sort((left, right) => right.at.localeCompare(left.at))
    .slice(0, 8);
}

function driverRows(tenant: TenantRecord) {
  const bookingsByDriver = tenant.bookings.reduce<Record<string, BookingRecord[]>>((groups, booking) => {
    if (!booking.driverName) {
      return groups;
    }

    groups[booking.driverName] = groups[booking.driverName] ?? [];
    groups[booking.driverName].push(booking);
    return groups;
  }, {});

  return tenant.staff
    .filter((staffer) => staffer.role === "DRIVER")
    .map((driver) => ({
      id: driver.id,
      name: driver.name,
      status: driver.status,
      lastActive: driver.lastActive,
      assignedJobs: bookingsByDriver[driver.name] ?? [],
    }));
}

export function getDashboardCenterData(tenant: TenantRecord) {
  const today = new Date().toISOString().slice(0, 10);
  const scheduledToday = tenant.bookings.filter(
    (booking) =>
      (booking.dropoffDate === today || booking.pickupDate === today) &&
      ["NEW_REQUEST", "SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"].includes(booking.status),
  ).length;
  const unassigned = tenant.bookings.filter(
    (booking) => ["NEW_REQUEST", "SCHEDULED"].includes(booking.status) && !booking.driverName,
  ).length;
  const completed = tenant.bookings.filter((booking) => booking.status === "COMPLETED").length;
  const unpaidInvoices = tenant.invoices.filter((invoice) => invoice.status !== "PAID").length;
  const overduePickups = tenant.bookings.filter((booking) => booking.status === "OVERDUE").length;
  const activeDrivers = driverRows(tenant).filter((driver) => driver.status === "ON_ROUTE").length;
  const openRevenue = tenant.invoices
    .filter((invoice) => invoice.status !== "PAID")
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  return {
    metrics: [
      { label: "Today's scheduled jobs", value: String(scheduledToday) },
      { label: "Unassigned jobs", value: String(unassigned), tone: unassigned ? ("danger" as const) : ("default" as const) },
      { label: "Active drivers", value: String(activeDrivers), tone: activeDrivers ? ("success" as const) : ("default" as const) },
      { label: "Completed jobs", value: String(completed) },
      { label: "Unpaid invoices", value: String(unpaidInvoices), tone: unpaidInvoices ? ("danger" as const) : ("default" as const) },
      { label: "Overdue pickups", value: String(overduePickups), tone: overduePickups ? ("danger" as const) : ("default" as const) },
    ],
    revenueSummary: {
      openRevenue: formatCurrency(openRevenue),
      paidRevenue: formatCurrency(
        tenant.invoices.filter((invoice) => invoice.status === "PAID").reduce((sum, invoice) => sum + invoice.amount, 0),
      ),
    },
    activity: recentActivity(tenant),
  };
}

export function getCustomersIndexData(tenant: TenantRecord, options: { search?: string; page?: string }) {
  const query = (options.search ?? "").trim().toLowerCase();
  const rows = tenant.customers
    .filter((customer) => {
      if (!query) {
        return true;
      }

      return (
        contains(customer.name, query) ||
        contains(customer.company, query) ||
        contains(customer.email, query) ||
        contains(customer.phone, query)
      );
    })
    .map((customer) => ({
      ...customer,
      outstandingBalance: invoiceAmountForCustomer(tenant, customer.id),
      lastOrderDate:
        tenant.bookings
          .filter((booking) => booking.customerId === customer.id)
          .sort((left, right) => right.requestedAt.localeCompare(left.requestedAt))[0]?.requestedAt ?? null,
    }))
    .sort((left, right) => (right.lastOrderDate ?? "").localeCompare(left.lastOrderDate ?? ""));

  return {
    query,
    pagination: paginate(rows, clampPage(options.page)),
  };
}

export function getCustomerDetailData(tenant: TenantRecord, customerId: string) {
  const customer = tenant.customers.find((item) => item.id === customerId);

  if (!customer) {
    return null;
  }

  const bookings = tenant.bookings
    .filter((booking) => booking.customerId === customer.id)
    .sort((left, right) => right.requestedAt.localeCompare(left.requestedAt));
  const invoices = tenant.invoices.filter((invoice) => bookings.some((booking) => booking.id === invoice.bookingId));
  const jobsites = [...new Set(bookings.map((booking) => booking.serviceAddress).concat(customer.jobsites ?? []))];

  return {
    customer,
    bookings,
    invoices,
    jobsites,
    outstandingBalance: invoices.filter((invoice) => invoice.status !== "PAID").reduce((sum, invoice) => sum + invoice.amount, 0),
  };
}

export function getOrdersIndexData(
  tenant: TenantRecord,
  options: {
    search?: string;
    page?: string;
    status?: string;
    payment?: string;
    serviceType?: string;
    driver?: string;
  },
) {
  const query = (options.search ?? "").trim().toLowerCase();
  const statusFilter = (options.status ?? "ALL").toUpperCase();
  const paymentFilter = (options.payment ?? "ALL").toUpperCase();
  const serviceTypeFilter = (options.serviceType ?? "ALL").toLowerCase();
  const driverFilter = (options.driver ?? "ALL").toLowerCase();

  const rows = tenant.bookings
    .map((booking) => {
      const invoice = bookingInvoice(tenant, booking.id);
      return {
        ...booking,
        customerName: bookingCustomerName(tenant, booking.customerId),
        sizeLabel: sizeLabelFor(tenant, booking.sizeId),
        areaLabel: serviceAreaLabelFor(tenant, booking.serviceAreaId),
        serviceTypeLabel: bookingServiceType(booking),
        paymentState: invoice?.status ?? booking.invoiceStatus,
        invoiceNumber: invoice?.invoiceNumber,
      };
    })
    .filter((booking) => {
      if (query) {
        const matches =
          contains(booking.orderNumber, query) ||
          contains(booking.customerName, query) ||
          contains(booking.serviceAddress, query) ||
          contains(booking.driverName, query);

        if (!matches) {
          return false;
        }
      }

      if (statusFilter !== "ALL" && booking.status !== statusFilter) {
        return false;
      }

      if (paymentFilter !== "ALL" && booking.paymentState !== paymentFilter) {
        return false;
      }

      if (serviceTypeFilter !== "all" && booking.serviceTypeLabel.toLowerCase() !== serviceTypeFilter) {
        return false;
      }

      if (driverFilter !== "all" && (booking.driverName ?? "unassigned").toLowerCase() !== driverFilter) {
        return false;
      }

      return true;
    })
    .sort((left, right) => right.requestedAt.localeCompare(left.requestedAt));

  return {
    query,
    statusFilter,
    paymentFilter,
    serviceTypeFilter,
    driverFilter,
    pagination: paginate(rows, clampPage(options.page)),
    statuses: ["ALL", ...Array.from(new Set(tenant.bookings.map((booking) => booking.status)))],
    paymentStates: ["ALL", ...Array.from(new Set(tenant.invoices.map((invoice) => invoice.status)))],
    serviceTypes: ["ALL", ...Array.from(new Set(tenant.bookings.map((booking) => bookingServiceType(booking))))],
    drivers: ["ALL", ...Array.from(new Set(tenant.bookings.map((booking) => booking.driverName ?? "Unassigned")))],
  };
}

export function getOrderDetailData(tenant: TenantRecord, bookingId: string) {
  const booking = tenant.bookings.find((item) => item.id === bookingId);

  if (!booking) {
    return null;
  }

  return {
    booking,
    customerName: bookingCustomerName(tenant, booking.customerId),
    sizeLabel: sizeLabelFor(tenant, booking.sizeId),
    areaLabel: serviceAreaLabelFor(tenant, booking.serviceAreaId),
    serviceTypeLabel: bookingServiceType(booking),
    invoice: bookingInvoice(tenant, booking.id),
    timeline: bookingTimeline(tenant, booking),
  };
}

export function getDriversIndexData(tenant: TenantRecord, options: { search?: string; page?: string }) {
  const query = (options.search ?? "").trim().toLowerCase();
  const rows = driverRows(tenant)
    .filter((driver) => !query || contains(driver.name, query) || contains(driver.status, query))
    .sort((left, right) => right.assignedJobs.length - left.assignedJobs.length);

  return {
    query,
    pagination: paginate(rows, clampPage(options.page)),
  };
}

export function getInvoicesIndexData(
  tenant: TenantRecord,
  options: {
    search?: string;
    page?: string;
    status?: string;
  },
) {
  const query = (options.search ?? "").trim().toLowerCase();
  const statusFilter = (options.status ?? "ALL").toUpperCase();
  const rows = tenant.invoices
    .map((invoice) => {
      const booking = tenant.bookings.find((item) => item.id === invoice.bookingId);
      return {
        ...invoice,
        customerName: booking ? bookingCustomerName(tenant, booking.customerId) : "Customer",
        orderNumber: booking?.orderNumber ?? "Order",
      };
    })
    .filter((invoice) => {
      if (query) {
        const matches =
          contains(invoice.invoiceNumber, query) ||
          contains(invoice.customerName, query) ||
          contains(invoice.orderNumber, query);

        if (!matches) {
          return false;
        }
      }

      if (statusFilter !== "ALL" && invoice.status !== statusFilter) {
        return false;
      }

      return true;
    })
    .sort((left, right) => right.dueDate.localeCompare(left.dueDate));

  return {
    query,
    statusFilter,
    statuses: ["ALL", ...Array.from(new Set(tenant.invoices.map((invoice) => invoice.status)))],
    pagination: paginate(rows, clampPage(options.page)),
  };
}

export function getFleetOverviewData(tenant: TenantRecord) {
  const containersByStatus = tenant.containers.reduce<Record<string, number>>((totals, container) => {
    totals[container.status] = (totals[container.status] ?? 0) + 1;
    return totals;
  }, {});

  return {
    metrics: [
      { label: "Tracked containers", value: String(tenant.containers.length) },
      { label: "In yard", value: String((containersByStatus.AVAILABLE ?? 0) + (containersByStatus.IN_YARD ?? 0)), tone: "success" as const },
      { label: "On site", value: String((containersByStatus.DELIVERED ?? 0) + (containersByStatus.PICKUP_REQUESTED ?? 0)) },
      { label: "Maintenance", value: String(containersByStatus.MAINTENANCE ?? 0), tone: "danger" as const },
    ],
  };
}

export function pageHref(basePath: string, page: number, params: URLSearchParams) {
  const next = new URLSearchParams(params.toString());
  next.set("page", String(page));
  const query = next.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export { formatCurrency, formatDate, statusLabel };
