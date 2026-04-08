import "server-only";

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  BookingRecord,
  BookingStatus,
  ContainerRecord,
  ContainerStatus,
  CustomerRecord,
  estimateQuote,
  getAvailabilitySnapshot,
  getSeedTenants,
  InvoiceRecord,
  InvoiceStatus,
  StaffRole,
  sizeLabelFor,
  TenantRecord,
  WasteMaterial,
} from "@/lib/waste-platform";
import {
  applyPrismaPortalAction,
  applyPrismaDriverBookingUpdate,
  authenticatePrismaPortalCustomer,
  authenticatePrismaTenantAdmin,
  clearPrismaPortalCustomerPhoto,
  confirmPrismaWasteInvoiceCheckoutSession,
  createPrismaBookingRequest,
  createPrismaWasteInvoiceCheckoutSession,
  deletePrismaBookingAdmin,
  getPrismaTenant,
  hasPrismaTenantAdmin,
  listPrismaPublicTenants,
  payPrismaInvoice,
  updatePrismaBookingAdmin,
  updatePrismaContainerAdmin,
  updatePrismaPortalCustomerPhoto,
  updatePrismaPortalCustomerProfile,
  updatePrismaPricingAdmin,
  updatePrismaTenantAdminPassword,
} from "@/lib/waste-db";
import { getStripeClient } from "@/lib/stripe";
import { allowJsonFallback } from "@/lib/supabase/env";

type WasteStore = {
  tenants: TenantRecord[];
  adminUsers: WasteAdminUser[];
  passwordResetRequests: PasswordResetRecord[];
};

type WasteAdminUser = {
  id: string;
  tenantSlug: string;
  staffId?: string;
  name: string;
  email: string;
  role: Extract<StaffRole, "COMPANY_ADMIN" | "DISPATCHER" | "OFFICE_STAFF" | "BILLING" | "DRIVER">;
  passwordHash: string;
  lastLoginAt?: string;
};

type PasswordResetRecord = {
  id: string;
  tenantSlug: string;
  email: string;
  token: string;
  expiresAt: string;
  usedAt?: string;
};

type BookingRequestInput = {
  tenantSlug: string;
  requestMode: "BOOKING" | "QUOTE";
  fullName: string;
  phone: string;
  email: string;
  serviceAreaId: string;
  sizeId: string;
  dropoffDate: string;
  pickupDate: string;
  serviceAddress: string;
  materialType: WasteMaterial;
  propertyType: string;
  serviceSpeed: string;
  placement: string;
  accessSelections: string[];
  permitNote?: string;
  notes?: string;
  sitePhoto?: File | null;
};

type PortalActionInput =
  | { tenantSlug: string; bookingId: string; action: "REQUEST_PICKUP" }
  | { tenantSlug: string; bookingId: string; action: "REQUEST_SWAP"; note?: string }
  | { tenantSlug: string; bookingId: string; action: "REQUEST_EXTENSION"; extraDays: number };

type AdminBookingUpdateInput = {
  tenantSlug: string;
  bookingId: string;
  status: BookingStatus;
  invoiceStatus?: InvoiceStatus;
  driverName?: string;
  assignedDriverId?: string;
  assignedTruckId?: string;
  actor?: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

type DriverBookingUpdateInput = {
  tenantSlug: string;
  bookingId: string;
  status: "SCHEDULED" | "DELIVERED" | "PICKUP_REQUESTED" | "COMPLETED";
  actorUserId: string;
  actorRole: StaffRole;
  note?: string;
};

type PricingUpdateInput =
  | {
      tenantSlug: string;
      type: "SIZE";
      sizeId: string;
      basePrice: number;
      extraDayFee: number;
      includedDays: number;
    }
  | {
      tenantSlug: string;
      type: "AREA";
      serviceAreaId: string;
      tripSurcharge: number;
      leadTime: string;
    };

type AdminContainerUpdateInput = {
  tenantSlug: string;
  containerId: string;
  status: ContainerStatus;
};

type CreateTenantInput = {
  companyName: string;
  shortName: string;
  logoText: string;
  contactEmail: string;
  phone: string;
  headquarters: string;
  primaryColor: string;
  accentColor: string;
};

const STORE_PATH = path.join(process.cwd(), "data", "waste-platform-store.json");
const PHOTO_ROOT = path.join(process.cwd(), "public", "uploads", "waste");
const PROFILE_PHOTO_ROOT = path.join(PHOTO_ROOT, "profiles");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DEMO_ADMIN_PASSWORD = process.env.CR_WASTE_ADMIN_PASSWORD ?? "ContainerOps2026!";

function ensureJsonFallbackAllowed() {
  if (!allowJsonFallback()) {
    throw new Error("JSON fallback is disabled. Configure Supabase Postgres and run the Prisma migrations before starting the app.");
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function appendNote(existing: string | undefined, next: string) {
  return existing ? `${existing}\n${next}` : next;
}

function tenantCode(tenant: TenantRecord) {
  const fallback = tenant.slug.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
  return tenant.logoText.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase() || fallback || "TEN";
}

function sequenceNumber(length: number, nextValue: number) {
  return String(nextValue).padStart(length, "0");
}

function orderNumberFor(tenant: TenantRecord) {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const month = sequenceNumber(2, now.getMonth() + 1);
  return `${tenantCode(tenant)}-${year}${month}${sequenceNumber(3, tenant.bookings.length + 1)}`;
}

function invoiceNumberFor(tenant: TenantRecord) {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  return `INV-${tenantCode(tenant)}-${year}${sequenceNumber(4, tenant.invoices.length + 1)}`;
}

function dueDateFrom(value: string, days = 3) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function ensureCustomerName(fullName: string) {
  const clean = fullName.trim();
  return clean.length > 0 ? clean : "New customer";
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function hashSecret(value: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(value, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifySecret(value: string, storedHash: string) {
  const [salt, key] = storedHash.split(":");

  if (!salt || !key) {
    return false;
  }

  const derived = scryptSync(value, salt, 64);
  const stored = Buffer.from(key, "hex");

  return stored.length === derived.length && timingSafeEqual(stored, derived);
}

function normalizeDate(value: string, label: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label} is required.`);
  }

  return date.toISOString().slice(0, 10);
}

function requireServiceArea(tenant: TenantRecord, serviceAreaId: string) {
  const serviceArea = tenant.serviceAreas.find((item) => item.id === serviceAreaId);

  if (!serviceArea) {
    throw new Error("Select a valid service area.");
  }

  return serviceArea;
}

function requireDumpsterSize(tenant: TenantRecord, sizeId: string) {
  const size = tenant.dumpsterSizes.find((item) => item.id === sizeId);

  if (!size) {
    throw new Error("Select a valid container size.");
  }

  return size;
}

function syncActiveRentalCounts(tenant: TenantRecord) {
  const activeStatuses = new Set<BookingStatus>(["SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"]);

  tenant.customers = tenant.customers.map((customer) => ({
    ...customer,
    activeRentals: tenant.bookings.filter(
      (booking) => booking.customerId === customer.id && activeStatuses.has(booking.status),
    ).length,
  }));
}

function syncMonthlyBookings(tenant: TenantRecord) {
  const now = new Date();
  const labels = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return MONTHS[date.getMonth()];
  });

  tenant.monthlyBookings = labels.map((label) => ({
    month: label,
    total: tenant.bookings.filter((booking) => MONTHS[new Date(booking.requestedAt).getMonth()] === label).length,
  }));
}

function requireTenant(store: WasteStore, slug: string) {
  const tenant = store.tenants.find((item) => item.slug === slug);

  if (!tenant) {
    throw new Error(`Tenant ${slug} not found`);
  }

  return tenant;
}

function defaultNotificationPreferences() {
  return {
    bookingEmails: true,
    smsUpdates: true,
    invoiceReminders: true,
  };
}

function fallbackAdminUsers(tenant: TenantRecord) {
  const existingEmails = new Set<string>();
  const staffCandidates = tenant.staff;

  return staffCandidates.map((member, index) => {
    const baseEmail =
      member.role === "DISPATCHER"
        ? normalizeEmail(tenant.contactEmail)
        : member.role === "OFFICE_STAFF"
          ? `office+${tenant.slug}@crcontainer.local`
        : member.role === "BILLING"
          ? `billing+${tenant.slug}@crcontainer.local`
          : member.role === "DRIVER"
            ? `driver+${tenant.slug}@crcontainer.local`
          : `admin+${tenant.slug}@crcontainer.local`;
    const email = existingEmails.has(baseEmail) ? `${member.id}@${tenant.slug}.local` : baseEmail;
    existingEmails.add(email);

    return {
      id: `${tenant.slug}-admin-${index + 1}`,
      tenantSlug: tenant.slug,
      staffId: member.id,
      name: member.name,
      email,
      role: member.role as Extract<StaffRole, "COMPANY_ADMIN" | "DISPATCHER" | "OFFICE_STAFF" | "BILLING" | "DRIVER">,
      passwordHash: hashSecret(DEMO_ADMIN_PASSWORD),
    } satisfies WasteAdminUser;
  });
}

function normalizeStore(store: WasteStore) {
  const normalizedTenants = store.tenants.map((tenant) => ({
    ...tenant,
    customers: tenant.customers.map((customer) => ({
      ...customer,
      notificationPreferences: customer.notificationPreferences ?? defaultNotificationPreferences(),
      jobsites: customer.jobsites ?? [],
    })),
  }));

  const existingAdminUsers = (store.adminUsers ?? []).filter((user) => normalizedTenants.some((tenant) => tenant.slug === user.tenantSlug));
  const seededAdminUsers = normalizedTenants.flatMap((tenant) => {
    const current = existingAdminUsers.filter((user) => user.tenantSlug === tenant.slug);
    return current.length ? current : fallbackAdminUsers(tenant);
  });

  return {
    tenants: normalizedTenants,
    adminUsers: seededAdminUsers,
    passwordResetRequests: store.passwordResetRequests ?? [],
  } satisfies WasteStore;
}

async function ensureStore(): Promise<WasteStore> {
  try {
    const payload = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(payload) as Partial<WasteStore>;

    if (!Array.isArray(parsed.tenants)) {
      throw new Error("Invalid waste store");
    }

    return normalizeStore({
      tenants: parsed.tenants,
      adminUsers: parsed.adminUsers ?? [],
      passwordResetRequests: parsed.passwordResetRequests ?? [],
    });
  } catch {
    const seed = normalizeStore({ tenants: getSeedTenants(), adminUsers: [], passwordResetRequests: [] });
    await mkdir(path.dirname(STORE_PATH), { recursive: true });
    await writeFile(STORE_PATH, JSON.stringify(seed, null, 2));
    return seed;
  }
}

async function writeStore(store: WasteStore) {
  await mkdir(path.dirname(STORE_PATH), { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

async function persistPhoto(tenantSlug: string, bookingId: string, file?: File | null) {
  if (!file || file.size === 0) {
    return null;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Site photo must be a JPG, PNG, or WebP image.");
  }

  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Site photo must be under 4MB.");
  }

  const extension = path.extname(file.name) || ".jpg";
  const safeBase = slugify(path.basename(file.name, extension)) || "site-photo";
  const fileName = `${bookingId}-${safeBase}${extension.toLowerCase()}`;
  const directory = path.join(PHOTO_ROOT, tenantSlug);
  const destination = path.join(directory, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await mkdir(directory, { recursive: true });
  await writeFile(destination, buffer);

  return {
    label: file.name,
    url: `/uploads/waste/${tenantSlug}/${fileName}`,
  };
}

async function persistProfilePhoto(tenantSlug: string, customerId: string, file: File) {
  const extension = path.extname(file.name) || ".jpg";
  const safeBase = slugify(path.basename(file.name, extension)) || "profile";
  const fileName = `${customerId}-${safeBase}${extension.toLowerCase()}`;
  const directory = path.join(PROFILE_PHOTO_ROOT, tenantSlug);
  const destination = path.join(directory, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await mkdir(directory, { recursive: true });
  await writeFile(destination, buffer);

  return `/uploads/waste/profiles/${tenantSlug}/${fileName}`;
}

export async function listTenantsStore() {
  const prismaTenants = await listPrismaPublicTenants();

  if (prismaTenants.length) {
    return prismaTenants;
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  return store.tenants;
}

export async function listPublicTenantsStore() {
  const prismaTenants = await listPrismaPublicTenants();

  if (prismaTenants.length) {
    return prismaTenants.filter((tenant) => tenant.publiclyListed);
  }

  const tenants = await listTenantsStore();
  return tenants.filter((tenant) => tenant.publiclyListed);
}

export async function listInternalTemplatesStore() {
  const tenants = await listTenantsStore();
  return tenants.filter((tenant) => tenant.workspaceState === "INTERNAL_TEMPLATE");
}

export async function getTenantStore(slug: string) {
  const prismaTenant = await getPrismaTenant(slug);

  if (prismaTenant) {
    return prismaTenant;
  }

  ensureJsonFallbackAllowed();
  const tenants = await listTenantsStore();
  return tenants.find((tenant) => tenant.slug === slug);
}

export async function createBookingRequest(input: BookingRequestInput) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return createPrismaBookingRequest(input);
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  const tenant = requireTenant(store, input.tenantSlug);
  const email = normalizeEmail(input.email);
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const serviceAddress = input.serviceAddress.trim();
  const size = requireDumpsterSize(tenant, input.sizeId);
  requireServiceArea(tenant, input.serviceAreaId);
  const dropoffDate = normalizeDate(input.dropoffDate, "Drop-off date");
  const pickupDate = normalizeDate(input.pickupDate, "Pickup date");

  if (fullName.length < 2) {
    throw new Error("Enter the customer name.");
  }

  if (!email.includes("@")) {
    throw new Error("Enter a valid email address.");
  }

  if (phone.length < 7) {
    throw new Error("Enter a valid phone number.");
  }

  if (serviceAddress.length < 6) {
    throw new Error("Enter the service address.");
  }

  if (!size.acceptedMaterials.includes(input.materialType)) {
    throw new Error("Select a valid material type for this container.");
  }

  if (new Date(pickupDate).getTime() < new Date(dropoffDate).getTime()) {
    throw new Error("Pickup date must be on or after the drop-off date.");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (new Date(dropoffDate).getTime() < today.getTime()) {
    throw new Error("Drop-off date must be today or later.");
  }

  const availability = getAvailabilitySnapshot(tenant, input.sizeId, dropoffDate, pickupDate);

  if (input.requestMode === "BOOKING" && !availability.isAvailable) {
    throw new Error("That container size is fully committed for those dates. Please choose another size or date.");
  }

  const quote = estimateQuote(tenant, input.sizeId, input.serviceAreaId, dropoffDate, pickupDate, input.serviceSpeed);
  const requestedAt = new Date().toISOString();

  let customer =
    tenant.customers.find((item) => item.email.toLowerCase() === email) ??
    ({
      id: randomUUID(),
      name: ensureCustomerName(fullName),
      email,
      phone,
      lifetimeValue: 0,
      activeRentals: 0,
      notificationPreferences: defaultNotificationPreferences(),
      jobsites: [],
    } satisfies CustomerRecord);

  if (!tenant.customers.some((item) => item.id === customer.id)) {
    tenant.customers.unshift(customer);
  } else {
    tenant.customers = tenant.customers.map((item) =>
      item.id === customer.id
        ? {
            ...item,
            name: ensureCustomerName(fullName),
            email,
            phone,
          }
        : item,
    );
    customer = tenant.customers.find((item) => item.id === customer.id)!;
  }

  const duplicate = tenant.bookings.find(
    (item) =>
      item.customerId === customer.id &&
      item.serviceAddress.trim().toLowerCase() === serviceAddress.toLowerCase() &&
      item.dropoffDate === dropoffDate &&
      item.pickupDate === pickupDate &&
      item.status !== "COMPLETED",
  );

  if (duplicate) {
    throw new Error("A booking for this address and date range already exists.");
  }

  const bookingId = randomUUID();
  const photo = await persistPhoto(tenant.slug, bookingId, input.sitePhoto);

  const booking: BookingRecord = {
    id: bookingId,
    orderNumber: orderNumberFor(tenant),
    customerId: customer.id,
    sizeId: input.sizeId,
    serviceAreaId: input.serviceAreaId,
    status: input.requestMode === "QUOTE" ? "QUOTED" : "NEW_REQUEST",
    serviceAddress,
    dropoffDate,
    pickupDate,
    requestedAt,
    materialType: input.materialType,
    quoteTotal: quote.total,
    invoiceStatus: "DRAFT",
    notes: input.notes?.trim() || undefined,
    propertyType: input.propertyType,
    serviceSpeed: input.serviceSpeed,
    placement: input.placement,
    accessRequirements: input.accessSelections,
    permitNote: input.permitNote?.trim() || undefined,
    sitePhotoLabel: photo?.label,
    sitePhotoUrl: photo?.url,
    requestMode: input.requestMode,
  };

  const invoice: InvoiceRecord = {
    id: randomUUID(),
    bookingId: booking.id,
    invoiceNumber: invoiceNumberFor(tenant),
    amount: quote.total,
    status: "DRAFT",
    dueDate: dueDateFrom(pickupDate),
  };

  tenant.bookings.unshift(booking);
  tenant.invoices.unshift(invoice);
  syncActiveRentalCounts(tenant);
  syncMonthlyBookings(tenant);
  await writeStore(store);

  return {
    booking,
    invoice,
    customer,
  };
}

export async function applyPortalAction(input: PortalActionInput, customerId?: string) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return applyPrismaPortalAction(input, customerId);
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, input.tenantSlug);
  const booking = tenant.bookings.find((item) => item.id === input.bookingId);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (customerId && booking.customerId !== customerId) {
    throw new Error("This booking is not available in your portal.");
  }

  if (input.action === "REQUEST_PICKUP") {
    booking.status = "PICKUP_REQUESTED";
    booking.notes = appendNote(booking.notes, "Customer requested pickup.");
  }

  if (input.action === "REQUEST_SWAP") {
    booking.status = "PICKUP_REQUESTED";
    booking.notes = appendNote(booking.notes, `Swap-out requested${input.note ? `: ${input.note.trim()}` : "."}`);
  }

  if (input.action === "REQUEST_EXTENSION") {
    const size = tenant.dumpsterSizes.find((item) => item.id === booking.sizeId);
    const extraDays = Math.max(1, input.extraDays);
    const nextPickup = new Date(booking.pickupDate);
    nextPickup.setDate(nextPickup.getDate() + extraDays);
    booking.pickupDate = nextPickup.toISOString().slice(0, 10);
    booking.notes = appendNote(booking.notes, `Customer requested ${extraDays} extra rental day(s).`);

    if (size) {
      const surcharge = size.extraDayFee * extraDays;
      const invoice = tenant.invoices.find((item) => item.bookingId === booking.id && item.status !== "PAID");

      if (invoice) {
        invoice.amount += surcharge;
        invoice.dueDate = dueDateFrom(booking.pickupDate);
      } else {
        tenant.invoices.unshift({
          id: randomUUID(),
          bookingId: booking.id,
          invoiceNumber: invoiceNumberFor(tenant),
          amount: surcharge,
          status: "DRAFT",
          dueDate: dueDateFrom(booking.pickupDate),
        });
      }
    }
  }

  syncActiveRentalCounts(tenant);
  syncMonthlyBookings(tenant);
  await writeStore(store);

  return booking;
}

export async function payInvoice(tenantSlug: string, invoiceId: string, customerId?: string) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return payPrismaInvoice(tenantSlug, invoiceId, customerId);
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, tenantSlug);
  const invoice = tenant.invoices.find((item) => item.id === invoiceId);

  if (!invoice) {
    throw new Error("Invoice not found");
  }

  const booking = tenant.bookings.find((item) => item.id === invoice.bookingId);

  if (customerId && booking?.customerId !== customerId) {
    throw new Error("This invoice is not available in your portal.");
  }

  if (invoice.status !== "PAID") {
    invoice.status = "PAID";
    if (booking) {
      booking.invoiceStatus = "PAID";
    }
    const customer = booking ? tenant.customers.find((item) => item.id === booking.customerId) : null;

    if (customer) {
      customer.lifetimeValue += invoice.amount;
    }
  }

  await writeStore(store);
  return invoice;
}

export async function createWasteInvoiceCheckoutSession(input: {
  tenantSlug: string;
  invoiceId: string;
  origin: string;
  customerId?: string;
}) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return createPrismaWasteInvoiceCheckoutSession(input);
  }

  const stripe = getStripeClient();

  if (!stripe) {
    throw new Error("Stripe is not configured for this environment.");
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, input.tenantSlug);
  const invoice = tenant.invoices.find((item) => item.id === input.invoiceId);

  if (!invoice) {
    throw new Error("Invoice not found.");
  }

  const booking = tenant.bookings.find((item) => item.id === invoice.bookingId);

  if (!booking) {
    throw new Error("Booking not found for this invoice.");
  }

  if (input.customerId && booking.customerId !== input.customerId) {
    throw new Error("This invoice is not available for your account.");
  }

  if (invoice.status === "PAID") {
    throw new Error("This invoice has already been paid.");
  }

  const customer = tenant.customers.find((item) => item.id === booking.customerId);

  if (!customer) {
    throw new Error("Customer account not found for this invoice.");
  }

  let stripeCustomerId = customer.stripeCustomerId;

  if (!stripeCustomerId) {
    const stripeCustomer = await stripe.customers.create({
      email: customer.email,
      name: customer.company ?? customer.name,
      phone: customer.phone,
      metadata: {
        tenantSlug: tenant.slug,
        customerId: customer.id,
      },
    });

    stripeCustomerId = stripeCustomer.id;
    customer.stripeCustomerId = stripeCustomerId;
    await writeStore(store);
  }

  const sizeLabel = sizeLabelFor(tenant, booking.sizeId);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer: stripeCustomerId,
    billing_address_collection: "auto",
    allow_promotion_codes: true,
    success_url: `${input.origin}/t/${tenant.slug}/portal?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/t/${tenant.slug}/portal?payment=cancelled&invoice=${invoice.id}`,
    metadata: {
      tenantSlug: tenant.slug,
      invoiceId: invoice.id,
      bookingId: booking.id,
      customerId: customer.id,
    },
    payment_intent_data: {
      metadata: {
        tenantSlug: tenant.slug,
        invoiceId: invoice.id,
        bookingId: booking.id,
        customerId: customer.id,
      },
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(invoice.amount * 100),
          product_data: {
            name: `${tenant.shortName} invoice ${invoice.invoiceNumber}`,
            description: `${sizeLabel} service for ${booking.serviceAddress}`,
          },
        },
      },
    ],
  });

  if (!session.url) {
    throw new Error("Stripe checkout did not return a redirect URL.");
  }

  return {
    url: session.url,
    sessionId: session.id,
  };
}

export async function confirmWasteInvoiceCheckoutSession(input: {
  tenantSlug: string;
  sessionId: string;
  customerId?: string;
}) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return confirmPrismaWasteInvoiceCheckoutSession(input);
  }

  const stripe = getStripeClient();

  if (!stripe) {
    throw new Error("Stripe is not configured for this environment.");
  }

  const session = await stripe.checkout.sessions.retrieve(input.sessionId);

  if (!session.metadata?.invoiceId || !session.metadata?.tenantSlug) {
    throw new Error("Stripe checkout session is missing invoice metadata.");
  }

  if (session.metadata.tenantSlug !== input.tenantSlug) {
    throw new Error("This payment does not belong to the current company workspace.");
  }

  if (session.payment_status !== "paid") {
    return {
      ok: false,
      invoice: null,
      message: "Stripe checkout is still processing. Refresh the portal in a moment to verify payment.",
    };
  }

  const invoice = await payInvoice(input.tenantSlug, session.metadata.invoiceId, input.customerId);

  return {
    ok: true,
    invoice,
    message: `${invoice.invoiceNumber} has been paid successfully.`,
  };
}

export async function updateBookingAdmin(input: AdminBookingUpdateInput) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return updatePrismaBookingAdmin(input);
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, input.tenantSlug);
  const booking = tenant.bookings.find((item) => item.id === input.bookingId);

  if (!booking) {
    throw new Error("Booking not found");
  }

  booking.status = input.status;
  booking.driverName = input.driverName?.trim() || undefined;

  if (input.invoiceStatus) {
    booking.invoiceStatus = input.invoiceStatus;
    const invoice = tenant.invoices.find((item) => item.bookingId === booking.id);
    if (invoice) {
      invoice.status = input.invoiceStatus;
    }
  }

  syncActiveRentalCounts(tenant);
  await writeStore(store);

  return booking;
}

export async function updateDriverBooking(input: DriverBookingUpdateInput) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return applyPrismaDriverBookingUpdate(input);
  }

  throw new Error("Driver workflow requires a database-backed tenant.");
}

export async function deleteBookingAdmin(tenantSlug: string, bookingId: string) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return deletePrismaBookingAdmin(tenantSlug, bookingId);
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, tenantSlug);
  const booking = tenant.bookings.find((item) => item.id === bookingId);

  if (!booking) {
    throw new Error("Booking not found");
  }

  tenant.bookings = tenant.bookings.filter((item) => item.id !== bookingId);
  tenant.invoices = tenant.invoices.filter((item) => item.bookingId !== bookingId);
  syncActiveRentalCounts(tenant);
  syncMonthlyBookings(tenant);
  await writeStore(store);

  return booking;
}

export async function updateContainerAdmin(input: AdminContainerUpdateInput) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return updatePrismaContainerAdmin(input);
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, input.tenantSlug);
  const container = tenant.containers.find((item) => item.id === input.containerId);

  if (!container) {
    throw new Error("Container not found");
  }

  container.status = input.status;
  container.nextAvailable =
    input.status === "AVAILABLE"
      ? "Available now"
      : input.status === "MAINTENANCE"
        ? "Service inspection scheduled"
        : input.status === "IN_YARD"
          ? "Ready in yard"
          : "Updated just now";

  await writeStore(store);
  return container;
}

export async function updatePricingAdmin(input: PricingUpdateInput) {
  const prismaTenant = await getPrismaTenant(input.tenantSlug);

  if (prismaTenant) {
    return updatePrismaPricingAdmin(input);
  }

  const store = await ensureStore();
  const tenant = requireTenant(store, input.tenantSlug);

  if (input.type === "SIZE") {
    const size = tenant.dumpsterSizes.find((item) => item.id === input.sizeId);

    if (!size) {
      throw new Error("Container size not found");
    }

    size.basePrice = Math.max(0, Math.round(input.basePrice));
    size.extraDayFee = Math.max(0, Math.round(input.extraDayFee));
    size.includedDays = Math.max(1, Math.round(input.includedDays));
  } else {
    const area = tenant.serviceAreas.find((item) => item.id === input.serviceAreaId);

    if (!area) {
      throw new Error("Service area not found");
    }

    area.tripSurcharge = Math.max(0, Math.round(input.tripSurcharge));
    area.leadTime = input.leadTime.trim() || area.leadTime;
  }

  await writeStore(store);
  return tenant;
}

export async function createTenantWorkspace(input: CreateTenantInput) {
  const store = await ensureStore();
  const baseSlug = slugify(input.shortName || input.companyName) || `tenant-${sequenceNumber(2, store.tenants.length + 1)}`;
  let slug = baseSlug;
  let suffix = 2;

  while (store.tenants.some((tenant) => tenant.slug === slug)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const companyName = input.companyName.trim();
  const shortName = input.shortName.trim() || companyName;
  const tenant: TenantRecord = {
    slug,
    workspaceState: "ACTIVE",
    publiclyListed: true,
    companyName,
    shortName,
    heroTitle: `Book ${shortName} containers with contractor-ready speed.`,
    heroSubtitle: `${companyName} can launch with branded booking, customer self-service, and office operations from day one.`,
    servicePromise: "Dispatch-ready booking with white-label branding baked in.",
    website: `https://${slug}.haulflow.app`,
    contactEmail: input.contactEmail.trim().toLowerCase(),
    phone: input.phone.trim(),
    headquarters: input.headquarters.trim(),
    logoText: input.logoText.trim() || shortName.slice(0, 3).toUpperCase(),
    brand: {
      primary: input.primaryColor,
      accent: input.accentColor,
      surface: "#fff7ed",
      mutedSurface: "#edf7ef",
      highlight: "#4cb36b",
    },
    supportedDomains: [`portal.${slug}.haulflow.app`],
    featureFlags: {
      instantQuotes: true,
      onlinePayments: false,
      smsPlaceholders: true,
      swapRequests: true,
      rentalExtensions: true,
      customDomains: true,
      driverApp: false,
      quickbooksReady: false,
    },
    serviceAreas: [
      { id: `${slug}-core`, name: "Core service zone", leadTime: "Next route block", distanceBand: "local", tripSurcharge: 0 },
      { id: `${slug}-extended`, name: "Extended service zone", leadTime: "Next available route", distanceBand: "extended", tripSurcharge: 35 },
    ],
    dumpsterSizes: [
      {
        id: `${slug}-15`,
        label: "15 Yard",
        cubicYards: 15,
        tonAllowanceTons: 3,
        dimensionsFeet: "14' L x 8' W x 4.5' H",
        drivewayFit: "Comfortable fit for most residential drives",
        pickupTruckLoads: "4-5 pickup loads",
        basePrice: 455,
        includedDays: 7,
        extraDayFee: 30,
        popular: true,
        bestFor: "Garage cleanouts, roofing, and remodeling debris",
        useCases: ["Garage cleanout", "Kitchen remodel", "Shingle tear-off"],
        acceptedMaterials: ["Roofing", "Mixed debris", "Household cleanout", "Construction"],
      },
      {
        id: `${slug}-20`,
        label: "20 Yard",
        cubicYards: 20,
        tonAllowanceTons: 4,
        dimensionsFeet: "16' L x 8' W x 4.5' H",
        drivewayFit: "Needs a longer driveway or job-site pad",
        pickupTruckLoads: "6-8 pickup loads",
        basePrice: 525,
        includedDays: 7,
        extraDayFee: 35,
        bestFor: "Contractor jobs and whole-home cleanouts",
        useCases: ["Deck removal", "Basement cleanout", "General contractor cleanup"],
        acceptedMaterials: ["Construction", "Household cleanout", "Mixed debris", "Cardboard"],
      },
    ],
    staff: [],
    customers: [],
    containers: [
      { id: randomUUID(), code: `${tenantCode({ slug, logoText: input.logoText } as TenantRecord)}-101`, sizeId: `${slug}-15`, status: "AVAILABLE", yard: "Main yard", nextAvailable: "Available now" } as ContainerRecord,
      { id: randomUUID(), code: `${tenantCode({ slug, logoText: input.logoText } as TenantRecord)}-120`, sizeId: `${slug}-20`, status: "AVAILABLE", yard: "Main yard", nextAvailable: "Available now" } as ContainerRecord,
    ],
    bookings: [],
    invoices: [],
    monthlyBookings: MONTHS.slice(new Date().getMonth() - 5, new Date().getMonth() + 1).map((month) => ({ month, total: 0 })),
    onboardingChecklist: [
      "Confirm brand palette and logo lockup",
      "Add service areas and route surcharges",
      "Invite admin and dispatcher staff",
      "Publish customer-facing portal links",
    ],
    emailTemplates: [
      { id: randomUUID(), name: "Booking confirmed", channel: "email", summary: "Customer confirmation with delivery window and job notes." },
      { id: randomUUID(), name: "Pickup requested", channel: "sms", summary: "Dispatcher acknowledgment for pickup and swap requests." },
    ],
    serviceTerms: [
      "Weight overages are billed after disposal confirmation.",
      "Placement access and permit compliance are customer responsibilities.",
    ],
  };

  store.tenants.unshift(tenant);
  await writeStore(store);

  return tenant;
}

export async function authenticateTenantAdmin(tenantSlug: string, email: string, password: string) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return authenticatePrismaTenantAdmin(tenantSlug, email, password);
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  const normalizedEmail = normalizeEmail(email);
  const adminUser = store.adminUsers.find((item) => item.tenantSlug === tenantSlug && normalizeEmail(item.email) === normalizedEmail);

  if (!adminUser || !verifySecret(password, adminUser.passwordHash)) {
    return null;
  }

  adminUser.lastLoginAt = new Date().toISOString();
  await writeStore(store);

  return {
    tenantSlug,
    userId: adminUser.id,
    email: normalizedEmail,
    role: adminUser.role,
  };
}

export async function authenticatePortalCustomer(tenantSlug: string, email: string, orderNumber: string) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return authenticatePrismaPortalCustomer(tenantSlug, email, orderNumber);
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  const tenant = requireTenant(store, tenantSlug);
  const normalizedEmail = normalizeEmail(email);
  const normalizedOrderNumber = orderNumber.trim().toUpperCase();
  const booking = tenant.bookings.find((item) => item.orderNumber.toUpperCase() === normalizedOrderNumber);

  if (!booking) {
    return null;
  }

  const customer = tenant.customers.find((item) => item.id === booking.customerId);

  if (!customer || normalizeEmail(customer.email) !== normalizedEmail) {
    return null;
  }

  return {
    tenantSlug: tenant.slug,
    customerId: customer.id,
    orderNumber: booking.orderNumber,
  };
}

export async function updatePortalCustomerProfile(
  tenantSlug: string,
  customerId: string,
  input: {
    name: string;
    company?: string;
    email: string;
    phone: string;
    notificationPreferences: CustomerRecord["notificationPreferences"];
  },
) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return updatePrismaPortalCustomerProfile(tenantSlug, customerId, input);
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  const tenant = requireTenant(store, tenantSlug);
  const customer = tenant.customers.find((item) => item.id === customerId);

  if (!customer) {
    throw new Error("Customer not found");
  }

  customer.name = ensureCustomerName(input.name);
  customer.company = input.company?.trim() || undefined;
  customer.email = normalizeEmail(input.email);
  customer.phone = input.phone.trim();
  customer.notificationPreferences = {
    ...defaultNotificationPreferences(),
    ...input.notificationPreferences,
  };

  await writeStore(store);
  return customer;
}

export async function updatePortalCustomerPhoto(tenantSlug: string, customerId: string, file: File) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return updatePrismaPortalCustomerPhoto(tenantSlug, customerId, file);
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  const tenant = requireTenant(store, tenantSlug);
  const customer = tenant.customers.find((item) => item.id === customerId);

  if (!customer) {
    throw new Error("Customer not found");
  }

  customer.profilePhotoUrl = await persistProfilePhoto(tenantSlug, customerId, file);
  await writeStore(store);
  return customer.profilePhotoUrl;
}

export async function clearPortalCustomerPhoto(tenantSlug: string, customerId: string) {
  const prismaTenant = await getPrismaTenant(tenantSlug);

  if (prismaTenant) {
    return clearPrismaPortalCustomerPhoto(tenantSlug, customerId);
  }

  ensureJsonFallbackAllowed();
  const store = await ensureStore();
  const tenant = requireTenant(store, tenantSlug);
  const customer = tenant.customers.find((item) => item.id === customerId);

  if (!customer) {
    throw new Error("Customer not found");
  }

  customer.profilePhotoUrl = undefined;
  await writeStore(store);
}

export async function requestTenantAdminPasswordReset(tenantSlug: string, email: string) {
  const prismaTenant = await getPrismaTenant(tenantSlug);
  const normalizedEmail = normalizeEmail(email);

  if (prismaTenant) {
    const exists = await hasPrismaTenantAdmin(tenantSlug, normalizedEmail);

    if (!exists) {
      return null;
    }

    const store = await ensureStore();
    store.passwordResetRequests = store.passwordResetRequests.filter(
      (item) => !(item.tenantSlug === tenantSlug && normalizeEmail(item.email) === normalizedEmail && !item.usedAt),
    );

    const token = randomBytes(24).toString("hex");
    const resetRecord: PasswordResetRecord = {
      id: randomUUID(),
      tenantSlug,
      email: normalizedEmail,
      token,
      expiresAt: new Date(Date.now() + 1000 * 60 * 30).toISOString(),
    };

    store.passwordResetRequests.unshift(resetRecord);
    await writeStore(store);

    return {
      token,
      resetPath: `/admin-reset?token=${token}`,
      expiresAt: resetRecord.expiresAt,
    };
  }

  const store = await ensureStore();
  const adminUser = store.adminUsers.find((item) => item.tenantSlug === tenantSlug && normalizeEmail(item.email) === normalizedEmail);

  if (!adminUser) {
    return null;
  }

  store.passwordResetRequests = store.passwordResetRequests.filter(
    (item) => !(item.tenantSlug === tenantSlug && normalizeEmail(item.email) === normalizedEmail && !item.usedAt),
  );

  const token = randomBytes(24).toString("hex");
  const resetRecord: PasswordResetRecord = {
    id: randomUUID(),
    tenantSlug,
    email: normalizedEmail,
    token,
    expiresAt: new Date(Date.now() + 1000 * 60 * 30).toISOString(),
  };

  store.passwordResetRequests.unshift(resetRecord);
  await writeStore(store);

  return {
    token,
    resetPath: `/admin-reset?token=${token}`,
    expiresAt: resetRecord.expiresAt,
  };
}

export async function resetTenantAdminPassword(token: string, nextPassword: string) {
  const store = await ensureStore();
  const resetRecord = store.passwordResetRequests.find((item) => item.token === token && !item.usedAt);

  if (!resetRecord) {
    throw new Error("That reset link is invalid or has already been used.");
  }

  if (new Date(resetRecord.expiresAt).getTime() < Date.now()) {
    throw new Error("That reset link has expired.");
  }

  const adminUser = store.adminUsers.find(
    (item) => item.tenantSlug === resetRecord.tenantSlug && normalizeEmail(item.email) === normalizeEmail(resetRecord.email),
  );

  if (!adminUser) {
    const prismaTenant = await getPrismaTenant(resetRecord.tenantSlug);

    if (!prismaTenant) {
      throw new Error("The admin account for this reset link no longer exists.");
    }

    const updated = await updatePrismaTenantAdminPassword(resetRecord.tenantSlug, resetRecord.email, nextPassword);
    resetRecord.usedAt = new Date().toISOString();
    await writeStore(store);

    return updated;
  }

  adminUser.passwordHash = hashSecret(nextPassword);
  resetRecord.usedAt = new Date().toISOString();
  await writeStore(store);

  return {
    tenantSlug: adminUser.tenantSlug,
    email: adminUser.email,
  };
}
