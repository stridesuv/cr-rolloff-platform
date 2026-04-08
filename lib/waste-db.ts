import "server-only";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  AssetStatus as DbAssetStatus,
  CustomerType as DbCustomerType,
  InvoiceStatus as DbInvoiceStatus,
  NoteVisibility as DbNoteVisibility,
  NotificationChannel as DbNotificationChannel,
  NotificationStatus as DbNotificationStatus,
  OrderStatus as DbOrderStatus,
  PaymentStatus,
  PhotoKind,
  Prisma,
  ServiceType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { uploadProfilePhotoToStorage, uploadWasteAssetToStorage } from "@/lib/supabase/storage";
import {
  BookingRecord,
  BookingStatus,
  ContainerRecord,
  ContainerStatus,
  CustomerRecord,
  estimateQuote,
  formatCurrency,
  InvoiceRecord,
  getSeedTenants,
  InvoiceStatus,
  StaffRole,
  TenantRecord,
  WasteMaterial,
} from "@/lib/waste-platform";

const PHOTO_ROOT = path.join(process.cwd(), "public", "uploads", "waste");
const PROFILE_PHOTO_ROOT = path.join(PHOTO_ROOT, "profiles");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DEFAULT_ADMIN_PASSWORD = process.env.CR_WASTE_ADMIN_PASSWORD ?? "ContainerOps2026!";
const STAFF_ROLE_KEYS = ["admin_owner", "dispatcher", "office_staff", "billing", "driver"] as const;

function mapRoleKeyToStaffRole(roleKey?: string | null): Extract<
  StaffRole,
  "COMPANY_ADMIN" | "DISPATCHER" | "OFFICE_STAFF" | "BILLING" | "DRIVER"
> {
  if (roleKey === "dispatcher") {
    return "DISPATCHER";
  }

  if (roleKey === "driver") {
    return "DRIVER";
  }

  if (roleKey === "office_staff") {
    return "OFFICE_STAFF";
  }

  if (roleKey === "billing") {
    return "BILLING";
  }

  return "COMPANY_ADMIN";
}

const companyArgs = Prisma.validator<Prisma.CompanyFindFirstArgs>()({
  include: {
    serviceZones: {
      orderBy: { name: "asc" },
    },
    dumpsterSizes: {
      orderBy: { cubicYards: "asc" },
    },
    users: {
      include: { role: true },
      orderBy: { createdAt: "asc" },
    },
    customers: {
      orderBy: { createdAt: "desc" },
    },
    dumpsterAssets: {
      include: { yard: true, dumpsterSize: true },
      orderBy: { assetTag: "asc" },
    },
    orders: {
      include: {
        customer: true,
        jobsite: true,
        serviceZone: true,
        dumpsterSize: true,
        invoice: true,
        assignedDriver: true,
        photos: true,
      },
      orderBy: { requestedAt: "desc" },
    },
    invoices: {
      orderBy: { createdAt: "desc" },
    },
    payments: {
      where: { status: PaymentStatus.SUCCEEDED },
      orderBy: { createdAt: "desc" },
    },
  },
});

type CompanySnapshot = Prisma.CompanyGetPayload<typeof companyArgs>;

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

type DriverBookingUpdateInput = {
  tenantSlug: string;
  bookingId: string;
  status: "SCHEDULED" | "DELIVERED" | "PICKUP_REQUESTED" | "COMPLETED";
  actorUserId: string;
  actorRole: StaffRole;
  note?: string;
};

type OrderMessageAudience = "INTERNAL" | "DISPATCH" | "DRIVER" | "CUSTOMER";

type OrderWorkspaceMessageInput = {
  tenantSlug: string;
  orderId: string;
  audience: OrderMessageAudience;
  body: string;
  channel?: "EMAIL" | "SMS";
  actor: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

type OrderWorkspaceOfferInput = {
  tenantSlug: string;
  orderId: string;
  amount: number;
  expiresAt?: string;
  message: string;
  channel?: "EMAIL" | "SMS";
  actor: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

type OrderWorkspaceInvoiceSendInput = {
  tenantSlug: string;
  orderId: string;
  channel?: "EMAIL" | "SMS";
  actor: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

type OrderWorkspaceAssignInput = {
  tenantSlug: string;
  orderId: string;
  assignedDriverId?: string | null;
  assignedTruckId?: string | null;
  dispatchNow?: boolean;
  note?: string;
  actor: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

type OrderExceptionCode =
  | "BLOCKED_ACCESS"
  | "DRY_RUN"
  | "CONTAMINATION"
  | "NEED_SWAP"
  | "NEED_RELOCATE"
  | "CUSTOMER_DELAY"
  | "OTHER";

type OrderWorkspaceExceptionInput = {
  tenantSlug: string;
  orderId: string;
  code: OrderExceptionCode;
  message: string;
  actor: {
    userId?: string;
    email?: string;
    role?: string;
    staffRole?: StaffRole;
  };
};

type OrderWorkspaceExceptionResolutionInput = {
  tenantSlug: string;
  orderId: string;
  nextStatus?: "SCHEDULED" | "ACTIVE_RENTAL" | "PICKUP_REQUESTED" | "COMPLETED";
  message?: string;
  actor: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

type OrderWorkspaceChecklistInput = {
  tenantSlug: string;
  orderId: string;
  channel?: "EMAIL" | "SMS";
  actor: {
    userId?: string;
    email?: string;
    role?: string;
  };
};

function getTenantSlugAliases(tenantSlug: string) {
  return tenantSlug === "cr-waste" ? ["cr-waste", "cr-container-service"] : [tenantSlug];
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function asNumber(value: Prisma.Decimal | number | null | undefined) {
  return Number(value ?? 0);
}

function asRecord(value: unknown) {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function ensureCustomerName(fullName: string) {
  const clean = fullName.trim();
  return clean.length > 0 ? clean : "New customer";
}

function splitName(fullName: string) {
  const clean = ensureCustomerName(fullName);
  const parts = clean.split(/\s+/).filter(Boolean);

  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "Customer" };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function fullName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

function toIsoDate(value?: Date | null) {
  return value ? value.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
}

function toPortalPreferences(value: unknown): NonNullable<CustomerRecord["notificationPreferences"]> {
  const record = asRecord(value);

  return {
    bookingEmails: record.bookingEmails !== false,
    smsUpdates: record.smsUpdates !== false,
    invoiceReminders: record.invoiceReminders !== false,
  };
}

function fromPortalPreferences(preferences: NonNullable<CustomerRecord["notificationPreferences"]>) {
  return {
    bookingEmails: Boolean(preferences.bookingEmails),
    smsUpdates: Boolean(preferences.smsUpdates),
    invoiceReminders: Boolean(preferences.invoiceReminders),
  };
}

function appendNote(existing: string | null | undefined, next: string) {
  return existing ? `${existing}\n${next}` : next;
}

async function writeActivityLog(
  tx: Prisma.TransactionClient,
  input: {
    companyId: string;
    actorUserId?: string | null;
    actorEmail?: string | null;
    customerId?: string | null;
    orderId?: string | null;
    invoiceId?: string | null;
    action: string;
    summary?: string | null;
    metadataJson?: Prisma.InputJsonValue;
  },
) {
  await tx.activityLog.create({
    data: {
      companyId: input.companyId,
      actorUserId: input.actorUserId ?? null,
      customerId: input.customerId ?? null,
      orderId: input.orderId ?? null,
      invoiceId: input.invoiceId ?? null,
      action: input.action,
      summary: input.summary ?? null,
      metadataJson: input.metadataJson,
    },
  });

  await tx.auditLog.create({
    data: {
      companyId: input.companyId,
      actorUserId: input.actorUserId ?? null,
      actorEmail: input.actorEmail ?? null,
      entityType: input.invoiceId ? "invoice" : input.orderId ? "order" : "activity",
      entityId: input.invoiceId ?? input.orderId ?? input.customerId ?? input.companyId,
      action: input.action,
      summary: input.summary ?? null,
      afterJson: input.metadataJson,
    },
  });
}

function routeDateFromOrder(order: { scheduledStartAt?: Date | null; requestedAt: Date }) {
  const date = new Date(order.scheduledStartAt ?? order.requestedAt);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function companyCode(template: TenantRecord) {
  return template.logoText.replace(/[^A-Z0-9]/gi, "").slice(0, 4).toUpperCase() || "CR";
}

function mapCustomerTypeToProperty(type: DbCustomerType) {
  switch (type) {
    case DbCustomerType.CONTRACTOR:
      return "Job site";
    case DbCustomerType.COMMERCIAL:
      return "Commercial";
    default:
      return "Residential";
  }
}

function mapDbInvoiceStatus(status: DbInvoiceStatus, balanceDueAmount?: Prisma.Decimal | null): InvoiceStatus {
  if (status === DbInvoiceStatus.PAID || status === DbInvoiceStatus.REFUNDED) {
    return "PAID";
  }

  if (status === DbInvoiceStatus.PAST_DUE) {
    return "PAST_DUE";
  }

  if (status === DbInvoiceStatus.OPEN || status === DbInvoiceStatus.PARTIALLY_PAID) {
    return asNumber(balanceDueAmount) > 0 ? "SENT" : "PAID";
  }

  return "DRAFT";
}

function mapUiInvoiceStatus(status: InvoiceStatus): DbInvoiceStatus {
  switch (status) {
    case "PAID":
      return DbInvoiceStatus.PAID;
    case "PAST_DUE":
      return DbInvoiceStatus.PAST_DUE;
    case "SENT":
      return DbInvoiceStatus.OPEN;
    default:
      return DbInvoiceStatus.DRAFT;
  }
}

function mapDbAssetStatus(status: DbAssetStatus): ContainerStatus {
  switch (status) {
    case DbAssetStatus.RESERVED:
      return "RESERVED";
    case DbAssetStatus.DELIVERED:
      return "DELIVERED";
    case DbAssetStatus.PICKUP_SCHEDULED:
      return "PICKUP_REQUESTED";
    case DbAssetStatus.MAINTENANCE:
      return "MAINTENANCE";
    default:
      return "IN_YARD";
  }
}

function mapUiContainerStatus(status: ContainerStatus): DbAssetStatus {
  switch (status) {
    case "AVAILABLE":
    case "IN_YARD":
      return DbAssetStatus.IN_YARD;
    case "RESERVED":
      return DbAssetStatus.RESERVED;
    case "DELIVERED":
      return DbAssetStatus.DELIVERED;
    case "PICKUP_REQUESTED":
      return DbAssetStatus.PICKUP_SCHEDULED;
    case "MAINTENANCE":
      return DbAssetStatus.MAINTENANCE;
    default:
      return DbAssetStatus.IN_YARD;
  }
}

function assetStatusFromOrderStatus(status: DbOrderStatus) {
  switch (status) {
    case DbOrderStatus.SCHEDULED:
    case DbOrderStatus.DISPATCHED:
    case DbOrderStatus.EN_ROUTE:
    case DbOrderStatus.ARRIVED:
    case DbOrderStatus.CONFIRMED:
    case DbOrderStatus.PENDING_PAYMENT:
      return DbAssetStatus.RESERVED;
    case DbOrderStatus.DELIVERED:
    case DbOrderStatus.ACTIVE_RENTAL:
      return DbAssetStatus.DELIVERED;
    case DbOrderStatus.PICKUP_REQUESTED:
    case DbOrderStatus.SWAP_REQUESTED:
    case DbOrderStatus.RELOCATE_REQUESTED:
      return DbAssetStatus.PICKUP_SCHEDULED;
    case DbOrderStatus.COMPLETED:
      return DbAssetStatus.IN_YARD;
    default:
      return null;
  }
}

function mapUiBookingStatus(status: BookingStatus): DbOrderStatus {
  switch (status) {
    case "QUOTED":
      return DbOrderStatus.QUOTED;
    case "SCHEDULED":
      return DbOrderStatus.SCHEDULED;
    case "DELIVERED":
    case "OVERDUE":
      return DbOrderStatus.DELIVERED;
    case "PICKUP_REQUESTED":
      return DbOrderStatus.PICKUP_REQUESTED;
    case "COMPLETED":
      return DbOrderStatus.COMPLETED;
    default:
      return DbOrderStatus.DRAFT;
  }
}

function mapDbOrderStatus(order: {
  status: DbOrderStatus;
  scheduledEndAt?: Date | null;
}): BookingStatus {
  const now = new Date();

  switch (order.status) {
    case DbOrderStatus.QUOTED:
      return "QUOTED";
    case DbOrderStatus.SCHEDULED:
    case DbOrderStatus.DISPATCHED:
    case DbOrderStatus.EN_ROUTE:
    case DbOrderStatus.ARRIVED:
    case DbOrderStatus.CONFIRMED:
    case DbOrderStatus.PENDING_PAYMENT:
      return "SCHEDULED";
    case DbOrderStatus.PICKUP_REQUESTED:
    case DbOrderStatus.SWAP_REQUESTED:
    case DbOrderStatus.RELOCATE_REQUESTED:
      return "PICKUP_REQUESTED";
    case DbOrderStatus.DELIVERED:
    case DbOrderStatus.ACTIVE_RENTAL:
      return order.scheduledEndAt && order.scheduledEndAt.getTime() < now.getTime() ? "OVERDUE" : "DELIVERED";
    case DbOrderStatus.COMPLETED:
      return "COMPLETED";
    default:
      return "NEW_REQUEST";
  }
}

const dashboardAssignedStatuses: DbOrderStatus[] = [
  DbOrderStatus.SCHEDULED,
  DbOrderStatus.DISPATCHED,
  DbOrderStatus.EN_ROUTE,
  DbOrderStatus.ARRIVED,
  DbOrderStatus.CONFIRMED,
];

const dashboardOnsiteStatuses: DbOrderStatus[] = [
  DbOrderStatus.DELIVERED,
  DbOrderStatus.ACTIVE_RENTAL,
  DbOrderStatus.PICKUP_REQUESTED,
];

const dashboardExceptionStatuses: DbOrderStatus[] = [
  DbOrderStatus.FAILED_ATTEMPT,
  DbOrderStatus.SWAP_REQUESTED,
  DbOrderStatus.RELOCATE_REQUESTED,
];

function isOpenInvoiceStatus(status?: DbInvoiceStatus | null) {
  return status === DbInvoiceStatus.OPEN || status === DbInvoiceStatus.PARTIALLY_PAID || status === DbInvoiceStatus.PAST_DUE;
}

function orderAttentionFlags(input: {
  status: DbOrderStatus;
  assignedDriverId?: string | null;
  assignedTruckId?: string | null;
  invoiceStatus?: DbInvoiceStatus | null;
  scheduledEndAt?: Date | null;
  customerType?: DbCustomerType | null;
}) {
  const flags: string[] = [];
  const intakeStatuses = new Set<DbOrderStatus>([DbOrderStatus.DRAFT, DbOrderStatus.QUOTED, DbOrderStatus.PENDING_PAYMENT]);
  const assignmentStatuses = new Set<DbOrderStatus>([
    DbOrderStatus.CONFIRMED,
    DbOrderStatus.SCHEDULED,
    DbOrderStatus.DISPATCHED,
    DbOrderStatus.EN_ROUTE,
  ]);
  const overduePickupStatuses = new Set<DbOrderStatus>([
    DbOrderStatus.DELIVERED,
    DbOrderStatus.ACTIVE_RENTAL,
    DbOrderStatus.PICKUP_REQUESTED,
  ]);

  if (intakeStatuses.has(input.status)) {
    flags.push("Needs intake review");
  }

  if (!input.assignedDriverId && assignmentStatuses.has(input.status)) {
    flags.push("Driver missing");
  }

  if (!input.assignedTruckId && assignmentStatuses.has(input.status)) {
    flags.push("Truck missing");
  }

  if (isOpenInvoiceStatus(input.invoiceStatus)) {
    flags.push("Payment open");
  }

  if (input.scheduledEndAt && input.scheduledEndAt < new Date() && overduePickupStatuses.has(input.status)) {
    flags.push("Past pickup target");
  }

  if (dashboardExceptionStatuses.includes(input.status)) {
    flags.push("Needs attention");
  }

  if (input.customerType === DbCustomerType.CONTRACTOR) {
    flags.push("Contractor account");
  }

  return flags;
}

function exceptionStatusForCode(code: OrderExceptionCode) {
  switch (code) {
    case "NEED_SWAP":
      return DbOrderStatus.SWAP_REQUESTED;
    case "NEED_RELOCATE":
      return DbOrderStatus.RELOCATE_REQUESTED;
    default:
      return DbOrderStatus.FAILED_ATTEMPT;
  }
}

function exceptionLabel(code: OrderExceptionCode) {
  return code.toLowerCase().replaceAll("_", " ");
}

function materialFromSnapshot(value: unknown): WasteMaterial {
  const candidates: WasteMaterial[] = [
    "Mixed debris",
    "Concrete",
    "Roofing",
    "Cardboard",
    "Clean fill",
    "Construction",
    "Household cleanout",
  ];

  return candidates.includes(value as WasteMaterial) ? (value as WasteMaterial) : "Mixed debris";
}

function getTemplateForTenant(slug: string) {
  const seed = getSeedTenants();
  return seed.find((tenant) => tenant.slug === slug) ?? seed.find((tenant) => tenant.slug === "cr-waste") ?? seed[0];
}

function genericSizeMetadata(cubicYards: number) {
  if (cubicYards <= 10) {
    return {
      drivewayFit: "Fits most standard driveways",
      pickupTruckLoads: "3-4 pickup loads",
      bestFor: "Concrete, dirt, and compact renovation debris",
      useCases: ["Bathroom remodel", "Concrete cleanup", "Small roofing patch"],
      acceptedMaterials: ["Concrete", "Clean fill", "Mixed debris"] as WasteMaterial[],
    };
  }

  if (cubicYards <= 15) {
    return {
      drivewayFit: "Comfortable fit for most residential drives",
      pickupTruckLoads: "4-5 pickup loads",
      bestFor: "Roofing, garage cleanouts, and kitchen remodels",
      useCases: ["Garage cleanout", "Kitchen renovation debris", "Shingle tear-off"],
      acceptedMaterials: ["Roofing", "Mixed debris", "Household cleanout", "Construction"] as WasteMaterial[],
    };
  }

  if (cubicYards <= 20) {
    return {
      drivewayFit: "Needs a longer driveway or job-site pad",
      pickupTruckLoads: "6-8 pickup loads",
      bestFor: "Whole-home cleanouts and active job sites",
      useCases: ["Basement cleanout", "Deck removal", "Mid-size contractor jobs"],
      acceptedMaterials: ["Construction", "Household cleanout", "Mixed debris", "Cardboard"] as WasteMaterial[],
    };
  }

  return {
    drivewayFit: "Best for large jobsites, commercial pads, and high-volume cleanouts",
    pickupTruckLoads: "12-16 pickup loads",
    bestFor: "Large demolition, commercial renovation, and major property cleanouts",
    useCases: ["Commercial buildout", "Warehouse cleanup", "Major demolition"],
    acceptedMaterials: ["Construction", "Cardboard", "Mixed debris"] as WasteMaterial[],
  };
}

function nextAvailableLabel(status: ContainerStatus) {
  switch (status) {
    case "AVAILABLE":
      return "Available now";
    case "MAINTENANCE":
      return "Service inspection scheduled";
    case "IN_YARD":
      return "Ready in yard";
    default:
      return "Updated just now";
  }
}

function serviceLeadTimeFromZone(baseTripFee: number) {
  return baseTripFee > 0 ? "Next available route" : "2 hour dispatch window";
}

function serviceAddressFromJobsite(jobsite: CompanySnapshot["orders"][number]["jobsite"] | null) {
  if (!jobsite) {
    return "Address pending";
  }

  const parts = [jobsite.addressLine1, jobsite.city, jobsite.region].filter(Boolean);
  return parts.join(", ");
}

async function persistSitePhoto(tenantSlug: string, bookingId: string, file?: File | null) {
  if (!file || file.size === 0) {
    return null;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Site photo must be a JPG, PNG, or WebP image.");
  }

  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Site photo must be under 4MB.");
  }

  if (hasSupabaseEnv()) {
    return {
      label: file.name,
      url: await uploadWasteAssetToStorage(tenantSlug, "bookings", bookingId, file),
    };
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
  if (hasSupabaseEnv()) {
    return uploadProfilePhotoToStorage(tenantSlug, customerId, file);
  }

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

async function persistDocumentFile(tenantSlug: string, entityId: string, file: File) {
  if (hasSupabaseEnv()) {
    return uploadWasteAssetToStorage(tenantSlug, "documents", entityId, file);
  }

  const extension = path.extname(file.name) || ".bin";
  const safeBase = slugify(path.basename(file.name, extension)) || "document";
  const fileName = `${entityId}-${safeBase}${extension.toLowerCase()}`;
  const directory = path.join(PHOTO_ROOT, tenantSlug, "documents");
  const destination = path.join(directory, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await mkdir(directory, { recursive: true });
  await writeFile(destination, buffer);

  return `/uploads/waste/${tenantSlug}/documents/${fileName}`;
}

function hashSecret(value: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(value, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifySecret(value: string, storedHash: string | null | undefined) {
  if (!storedHash) {
    return false;
  }

  if (storedHash === "seeded-password-hash") {
    return value === DEFAULT_ADMIN_PASSWORD;
  }

  const [salt, key] = storedHash.split(":");

  if (!salt || !key) {
    return false;
  }

  const derived = scryptSync(value, salt, 64);
  const stored = Buffer.from(key, "hex");

  return stored.length === derived.length && timingSafeEqual(stored, derived);
}

async function loadCompanySnapshot(tenantSlug: string) {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  try {
    const company = await prisma.company.findFirst({
      ...companyArgs,
      where: {
        slug: {
          in: getTenantSlugAliases(tenantSlug),
        },
      },
    });

    if (!company) {
      return null;
    }

    return {
      company,
      template: getTemplateForTenant(tenantSlug),
      requestedSlug: tenantSlug,
    };
  } catch {
    return null;
  }
}

function mapCompanySnapshotToTenant(snapshot: CompanySnapshot, template: TenantRecord, requestedSlug: string): TenantRecord {
  const revenueByCustomer = new Map<string, number>();

  snapshot.payments.forEach((payment) => {
    if (!payment.customerId) {
      return;
    }

    revenueByCustomer.set(payment.customerId, (revenueByCustomer.get(payment.customerId) ?? 0) + asNumber(payment.amount));
  });

  const customerActiveRentalCounts = new Map<string, number>();
  snapshot.orders.forEach((order) => {
    const status = mapDbOrderStatus(order);
    if (["SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"].includes(status)) {
      customerActiveRentalCounts.set(order.customerId, (customerActiveRentalCounts.get(order.customerId) ?? 0) + 1);
    }
  });

  const monthlyLabels = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    return MONTHS[date.getMonth()];
  });

  const templateSizes = new Map(template.dumpsterSizes.map((size) => [size.cubicYards, size]));
  const templateAreas = new Map(template.serviceAreas.map((area) => [area.id, area]));

  return {
    ...template,
    slug: requestedSlug,
    companyName: snapshot.name,
    shortName: template.shortName || snapshot.name,
    website: snapshot.website ?? template.website,
    contactEmail: snapshot.supportEmail,
    phone: snapshot.supportPhone ?? template.phone,
    headquarters: template.headquarters,
    dumpsterSizes: snapshot.dumpsterSizes.map((size) => {
      const templateSize = templateSizes.get(size.cubicYards);
      const generic = genericSizeMetadata(size.cubicYards);

      return {
        id: size.id,
        label: templateSize?.label ?? `${size.cubicYards} Yard`,
        cubicYards: size.cubicYards,
        tonAllowanceTons: asNumber(size.includedTonnage),
        dimensionsFeet: size.dimensions ?? templateSize?.dimensionsFeet ?? "Dimensions pending",
        imagePath: templateSize?.imagePath,
        drivewayFit: templateSize?.drivewayFit ?? generic.drivewayFit,
        pickupTruckLoads: templateSize?.pickupTruckLoads ?? generic.pickupTruckLoads,
        basePrice: asNumber(size.basePrice),
        includedDays: size.includedDays,
        extraDayFee: asNumber(size.extensionFeePerDay),
        popular: templateSize?.popular,
        bestFor: templateSize?.bestFor ?? generic.bestFor,
        useCases: templateSize?.useCases ?? generic.useCases,
        acceptedMaterials: templateSize?.acceptedMaterials ?? generic.acceptedMaterials,
      };
    }),
    serviceAreas: snapshot.serviceZones.map((zone, index) => {
      const templateArea = template.serviceAreas[index] ?? templateAreas.get(zone.code.toLowerCase());

      return {
        id: zone.id,
        name: zone.name,
        leadTime: templateArea?.leadTime ?? serviceLeadTimeFromZone(asNumber(zone.baseTripFee)),
        distanceBand: asNumber(zone.baseTripFee) > 0 ? "extended" : "local",
        tripSurcharge: asNumber(zone.baseTripFee),
      };
    }),
    staff: snapshot.users
      .filter((user) => user.role?.key !== "customer_portal")
      .map((user) => ({
        id: user.id,
        name: fullName(user.firstName, user.lastName),
        role: mapRoleKeyToStaffRole(user.role?.key),
        status: "ONLINE",
        lastActive: user.lastLoginAt ? "Recently active" : "Awaiting login",
      })),
    customers: snapshot.customers.map((customer) => ({
      id: customer.id,
      name: fullName(customer.firstName, customer.lastName),
      company: customer.companyName ?? undefined,
      email: customer.email,
      phone: customer.phone ?? "",
      lifetimeValue: revenueByCustomer.get(customer.id) ?? 0,
      activeRentals: customerActiveRentalCounts.get(customer.id) ?? 0,
      profilePhotoUrl: customer.profilePhotoUrl ?? undefined,
      notificationPreferences: toPortalPreferences(customer.notificationPreferencesJson),
      jobsites: [],
    })),
    containers: snapshot.dumpsterAssets.map((asset) => ({
      id: asset.id,
      code: asset.assetTag,
      sizeId: asset.dumpsterSizeId,
      status:
        asset.status === DbAssetStatus.IN_YARD && !asset.jobsiteId
          ? "AVAILABLE"
          : mapDbAssetStatus(asset.status),
      yard: asset.yard?.name ?? "Active route",
      nextAvailable: nextAvailableLabel(
        asset.status === DbAssetStatus.IN_YARD && !asset.jobsiteId ? "AVAILABLE" : mapDbAssetStatus(asset.status),
      ),
    })),
    bookings: snapshot.orders.map((order) => {
      const pricingSnapshot = asRecord(order.pricingSnapshot);
      const siteChecklist = asStringArray(order.siteReadyChecklist);
      const sitePhoto = order.photos.find((photo) => photo.kind === PhotoKind.BOOKING_SITE);

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        sizeId: order.dumpsterSizeId,
        serviceAreaId: order.serviceZoneId ?? snapshot.serviceZones[0]?.id ?? "",
        status: mapDbOrderStatus(order),
        serviceAddress: serviceAddressFromJobsite(order.jobsite),
        dropoffDate: toIsoDate(order.scheduledStartAt ?? order.requestedAt),
        pickupDate: toIsoDate(order.scheduledEndAt ?? order.requestedAt),
        requestedAt: order.requestedAt.toISOString(),
        materialType: materialFromSnapshot(pricingSnapshot.materialType),
        quoteTotal: asNumber(order.totalAmount),
        invoiceStatus: mapDbInvoiceStatus(order.invoice?.status ?? DbInvoiceStatus.DRAFT, order.invoice?.balanceDueAmount),
        driverName: order.assignedDriver ? fullName(order.assignedDriver.firstName, order.assignedDriver.lastName) : undefined,
        notes: order.internalNotes ?? undefined,
        propertyType: mapCustomerTypeToProperty(order.customer.customerType),
        serviceSpeed: typeof pricingSnapshot.serviceSpeed === "string" ? pricingSnapshot.serviceSpeed : "Next route",
        placement: typeof pricingSnapshot.placement === "string" ? pricingSnapshot.placement : order.jobsite?.nickname ?? "Driveway",
        accessRequirements: siteChecklist,
        permitNote: typeof pricingSnapshot.permitNote === "string" ? pricingSnapshot.permitNote : undefined,
        sitePhotoLabel: sitePhoto?.caption ?? undefined,
        sitePhotoUrl: sitePhoto?.url ?? undefined,
        requestMode: pricingSnapshot.requestMode === "QUOTE" ? "QUOTE" : "BOOKING",
      } satisfies BookingRecord;
    }),
    invoices: snapshot.invoices.map((invoice) => ({
      id: invoice.id,
      bookingId: invoice.orderId ?? "",
      invoiceNumber: invoice.invoiceNumber,
      amount: asNumber(invoice.totalAmount),
      status: mapDbInvoiceStatus(invoice.status, invoice.balanceDueAmount),
      dueDate: toIsoDate(invoice.dueAt),
    })),
    monthlyBookings: monthlyLabels.map((label) => ({
      month: label,
      total: snapshot.orders.filter((order) => MONTHS[order.requestedAt.getMonth()] === label).length,
    })),
  };
}

export async function getPrismaTenant(tenantSlug: string) {
  const snapshot = await loadCompanySnapshot(tenantSlug);

  if (!snapshot) {
    return null;
  }

  return mapCompanySnapshotToTenant(snapshot.company, snapshot.template, tenantSlug);
}

export async function listPrismaPublicTenants() {
  const tenant = await getPrismaTenant("cr-waste");
  return tenant ? [tenant] : [];
}

async function requirePrismaCompany(tenantSlug: string) {
  const snapshot = await loadCompanySnapshot(tenantSlug);

  if (!snapshot) {
    throw new Error("Database workspace not found for this tenant.");
  }

  return snapshot;
}

async function generateOrderNumber(companyId: string, template: TenantRecord) {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const count = await prisma.order.count({ where: { companyId } });
  return `${companyCode(template)}-${year}${month}${String(count + 1).padStart(3, "0")}`;
}

async function generateInvoiceNumber(companyId: string, template: TenantRecord) {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const count = await prisma.invoice.count({ where: { companyId } });
  return `INV-${companyCode(template)}-${year}${String(count + 1).padStart(4, "0")}`;
}

async function generateQuoteNumber(companyId: string, template: TenantRecord) {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const count = await prisma.quote.count({ where: { companyId } });
  return `Q-${companyCode(template)}-${year}${String(count + 1).padStart(4, "0")}`;
}

function normalizeDate(value: string, label: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label} is required.`);
  }

  return date;
}

function setUtcMidday(date: Date) {
  const next = new Date(date);
  next.setUTCHours(12, 0, 0, 0);
  return next;
}

async function assertAvailability(companyId: string, dumpsterSizeId: string, startAt: Date, endAt: Date) {
  const totalContainers = await prisma.dumpsterAsset.count({
    where: {
      companyId,
      dumpsterSizeId,
      status: {
        not: DbAssetStatus.MAINTENANCE,
      },
    },
  });

  const overlapping = await prisma.order.count({
    where: {
      companyId,
      dumpsterSizeId,
      status: {
        in: [
          DbOrderStatus.DRAFT,
          DbOrderStatus.SCHEDULED,
          DbOrderStatus.DISPATCHED,
          DbOrderStatus.EN_ROUTE,
          DbOrderStatus.ARRIVED,
          DbOrderStatus.DELIVERED,
          DbOrderStatus.ACTIVE_RENTAL,
          DbOrderStatus.PICKUP_REQUESTED,
          DbOrderStatus.SWAP_REQUESTED,
          DbOrderStatus.RELOCATE_REQUESTED,
        ],
      },
      scheduledStartAt: {
        lte: endAt,
      },
      scheduledEndAt: {
        gte: startAt,
      },
    },
  });

  return totalContainers > overlapping;
}

export async function createPrismaBookingRequest(input: BookingRequestInput) {
  const { company, template, requestedSlug } = await requirePrismaCompany(input.tenantSlug);
  const email = normalizeEmail(input.email);
  const fullNameValue = input.fullName.trim();
  const phone = input.phone.trim();
  const serviceAddress = input.serviceAddress.trim();
  const dropoffAt = setUtcMidday(normalizeDate(input.dropoffDate, "Drop-off date"));
  const pickupAt = setUtcMidday(normalizeDate(input.pickupDate, "Pickup date"));

  if (pickupAt.getTime() < dropoffAt.getTime()) {
    throw new Error("Pickup date must be on or after the drop-off date.");
  }

  const customerName = splitName(fullNameValue);
  const size = company.dumpsterSizes.find((item) => item.id === input.sizeId);
  const zone = company.serviceZones.find((item) => item.id === input.serviceAreaId);

  if (!size) {
    throw new Error("Select a valid container size.");
  }

  if (!zone) {
    throw new Error("Select a valid service area.");
  }

  if (input.requestMode === "BOOKING") {
    const available = await assertAvailability(company.id, size.id, dropoffAt, pickupAt);

    if (!available) {
      throw new Error("That container size is fully committed for those dates. Please choose another size or date.");
    }
  }
  const rentalDays = Math.max(1, Math.ceil((pickupAt.getTime() - dropoffAt.getTime()) / 86_400_000));
  const quote = estimateQuote(
    mapCompanySnapshotToTenant(company, template, requestedSlug),
    size.id,
    zone.id,
    input.dropoffDate,
    input.pickupDate,
    input.serviceSpeed,
  );
  const orderNumber = await generateOrderNumber(company.id, template);
  const invoiceNumber = await generateInvoiceNumber(company.id, template);

  const uploadedPhoto = input.sitePhoto ? await persistSitePhoto(requestedSlug, orderNumber, input.sitePhoto) : null;

  const result = await prisma.$transaction(async (tx) => {
    const existingCustomer = await tx.customer.findUnique({
      where: {
        companyId_email: {
          companyId: company.id,
          email,
        },
      },
    });

    const customer =
      existingCustomer ??
      (await tx.customer.create({
        data: {
          companyId: company.id,
          firstName: customerName.firstName,
          lastName: customerName.lastName,
          email,
          phone,
          customerType:
            input.propertyType === "Commercial"
              ? DbCustomerType.COMMERCIAL
              : input.propertyType === "Job site"
                ? DbCustomerType.CONTRACTOR
                : DbCustomerType.HOMEOWNER,
          textOptIn: input.accessSelections.includes("Text me updates"),
          notificationPreferencesJson: fromPortalPreferences({
            bookingEmails: true,
            smsUpdates: input.accessSelections.includes("Text me updates"),
            invoiceReminders: true,
          }),
        },
      }));

    if (existingCustomer) {
      await tx.customer.update({
        where: { id: customer.id },
        data: {
          firstName: customerName.firstName,
          lastName: customerName.lastName,
          phone,
          customerType:
            input.propertyType === "Commercial"
              ? DbCustomerType.COMMERCIAL
              : input.propertyType === "Job site"
                ? DbCustomerType.CONTRACTOR
                : DbCustomerType.HOMEOWNER,
          textOptIn: input.accessSelections.includes("Text me updates"),
        },
      });
    }

    const existingJobsite = await tx.jobsite.findFirst({
      where: {
        companyId: company.id,
        customerId: customer.id,
        addressLine1: serviceAddress,
      },
    });

    const jobsite =
      existingJobsite ??
      (await tx.jobsite.create({
        data: {
          companyId: company.id,
          customerId: customer.id,
          branchId: company.serviceZones[0]?.branchId ?? null,
          serviceZoneId: zone.id,
          nickname: input.placement,
          addressLine1: serviceAddress,
          city: "Bethlehem",
          region: "PA",
          postalCode: "18017",
          placementInstructions: input.notes?.trim() || undefined,
          gateCode: input.accessSelections.includes("Gate / code access") ? "Provided in notes" : undefined,
          lowWires: /wire/i.test(input.notes ?? ""),
          blockedAccess: false,
          softGround: /soft ground/i.test(input.notes ?? ""),
          permitNeeded: Boolean(input.permitNote?.trim()),
        },
      }));

    const order = await tx.order.create({
      data: {
        companyId: company.id,
        customerId: customer.id,
        jobsiteId: jobsite.id,
        serviceZoneId: zone.id,
        dumpsterSizeId: size.id,
        serviceType: ServiceType.DELIVERY,
        status: input.requestMode === "QUOTE" ? DbOrderStatus.QUOTED : DbOrderStatus.PENDING_PAYMENT,
        orderNumber,
        requestedAt: new Date(),
        scheduledStartAt: dropoffAt,
        scheduledEndAt: pickupAt,
        rentalDays,
        includedTonnage: size.includedTonnage,
        subtotalAmount: quote.baseRate,
        surchargeAmount: quote.areaSurcharge + quote.servicePremium + quote.extraDayFee + quote.environmentalFee,
        taxAmount: 0,
        totalAmount: quote.total,
        pricingSnapshot: {
          requestMode: input.requestMode,
          materialType: input.materialType,
          propertyType: input.propertyType,
          serviceSpeed: input.serviceSpeed,
          placement: input.placement,
          accessSelections: input.accessSelections,
          permitNote: input.permitNote?.trim() || null,
        },
        siteReadyChecklist: input.accessSelections,
        placementConfirmed: false,
        internalNotes: input.notes?.trim() || null,
      },
    });

    const invoice = await tx.invoice.create({
      data: {
        companyId: company.id,
        customerId: customer.id,
        orderId: order.id,
        invoiceNumber,
        status: input.requestMode === "QUOTE" ? DbInvoiceStatus.DRAFT : DbInvoiceStatus.OPEN,
        subtotalAmount: quote.baseRate,
        surchargeAmount: quote.areaSurcharge + quote.servicePremium + quote.extraDayFee + quote.environmentalFee,
        taxAmount: 0,
        totalAmount: quote.total,
        balanceDueAmount: quote.total,
        issuedAt: new Date(),
        dueAt: pickupAt,
        lineItemsJson: [
          { label: `${size.label} rental`, amount: quote.baseRate },
          { label: "Area surcharge", amount: quote.areaSurcharge },
          { label: "Service speed premium", amount: quote.servicePremium },
          { label: "Extra days", amount: quote.extraDayFee },
          { label: "Environmental fee", amount: quote.environmentalFee },
        ],
      },
    });

    await tx.orderLineItem.createMany({
      data: [
        {
          companyId: company.id,
          orderId: order.id,
          invoiceId: invoice.id,
          label: `${size.label} rental`,
          quantity: 1,
          unitAmount: quote.baseRate,
          totalAmount: quote.baseRate,
          sortOrder: 1,
        },
        {
          companyId: company.id,
          orderId: order.id,
          invoiceId: invoice.id,
          label: "Area surcharge",
          quantity: 1,
          unitAmount: quote.areaSurcharge,
          totalAmount: quote.areaSurcharge,
          sortOrder: 2,
        },
        {
          companyId: company.id,
          orderId: order.id,
          invoiceId: invoice.id,
          label: "Service speed premium",
          quantity: 1,
          unitAmount: quote.servicePremium,
          totalAmount: quote.servicePremium,
          sortOrder: 3,
        },
      ],
    });

    if (uploadedPhoto) {
      await tx.photo.create({
        data: {
          companyId: company.id,
          orderId: order.id,
          jobsiteId: jobsite.id,
          kind: PhotoKind.BOOKING_SITE,
          url: uploadedPhoto.url,
          caption: uploadedPhoto.label,
        },
      });
    }

    await writeActivityLog(tx, {
      companyId: company.id,
      customerId: customer.id,
      orderId: order.id,
      invoiceId: invoice.id,
      action: input.requestMode === "QUOTE" ? "booking.quote_created" : "booking.created",
      summary: `${order.orderNumber} created from public booking flow.`,
      metadataJson: {
        sizeId: size.id,
        serviceZoneId: zone.id,
        requestMode: input.requestMode,
      },
    });

    return { customer, order, invoice };
  });

  return {
    booking: {
      id: result.order.id,
      orderNumber: result.order.orderNumber,
    },
    invoice: {
      id: result.invoice.id,
      invoiceNumber: result.invoice.invoiceNumber,
    },
    customer: {
      id: result.customer.id,
    },
  };
}

export async function applyPrismaPortalAction(input: PortalActionInput, customerId?: string) {
  const { company, requestedSlug } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findUnique({
    where: { id: input.bookingId },
    include: { invoice: true, customer: true, jobsite: true, serviceZone: true, dumpsterSize: true, assignedDriver: true, photos: true },
  });

  if (!order || order.companyId !== company.id) {
    throw new Error("Booking not found");
  }

  if (customerId && order.customerId !== customerId) {
    throw new Error("This booking is not available in your portal.");
  }

  await prisma.$transaction(async (tx) => {
    if (input.action === "REQUEST_PICKUP") {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: DbOrderStatus.PICKUP_REQUESTED,
          internalNotes: appendNote(order.internalNotes, "Customer requested pickup."),
        },
      });

      await writeActivityLog(tx, {
        companyId: company.id,
        customerId: order.customerId,
        orderId: order.id,
        action: "portal.pickup_requested",
        summary: `${order.orderNumber} was marked ready for pickup from the customer portal.`,
      });
    }

    if (input.action === "REQUEST_SWAP") {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: DbOrderStatus.SWAP_REQUESTED,
          internalNotes: appendNote(order.internalNotes, `Swap-out requested${input.note ? `: ${input.note.trim()}` : "."}`),
        },
      });

      await writeActivityLog(tx, {
        companyId: company.id,
        customerId: order.customerId,
        orderId: order.id,
        action: "portal.swap_requested",
        summary: `${order.orderNumber} swap request submitted from the customer portal.`,
      });
    }

    if (input.action === "REQUEST_EXTENSION") {
      const extraDays = Math.max(1, input.extraDays);
      const nextPickup = new Date(order.scheduledEndAt ?? order.requestedAt);
      nextPickup.setDate(nextPickup.getDate() + extraDays);
      const surcharge = asNumber(order.dumpsterSize.extensionFeePerDay) * extraDays;

      await tx.order.update({
        where: { id: order.id },
        data: {
          scheduledEndAt: nextPickup,
          rentalDays: order.rentalDays + extraDays,
          totalAmount: {
            increment: surcharge,
          },
          internalNotes: appendNote(order.internalNotes, `Customer requested ${extraDays} extra rental day(s).`),
        },
      });

      if (order.invoice) {
        await tx.invoice.update({
          where: { id: order.invoice.id },
          data: {
            totalAmount: { increment: surcharge },
            balanceDueAmount: { increment: surcharge },
            dueAt: nextPickup,
          },
        });
      }

      await writeActivityLog(tx, {
        companyId: company.id,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        action: "portal.extension_requested",
        summary: `${order.orderNumber} extension request submitted for ${extraDays} day(s).`,
        metadataJson: { extraDays, surcharge },
      });
    }
  });

  const tenant = await getPrismaTenant(requestedSlug);

  if (!tenant) {
    throw new Error("Unable to refresh that booking.");
  }

  const booking = tenant.bookings.find((item) => item.id === order.id);

  if (!booking) {
    throw new Error("Booking not found");
  }

  return booking;
}

export async function payPrismaInvoice(tenantSlug: string, invoiceId: string, customerId?: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { order: true },
  });

  if (!invoice || invoice.companyId !== company.id) {
    throw new Error("Invoice not found");
  }

  if (customerId && invoice.customerId !== customerId) {
    throw new Error("This invoice is not available in your portal.");
  }

  if (invoice.status === DbInvoiceStatus.PAID) {
    return {
      id: invoice.id,
      bookingId: invoice.orderId ?? "",
      invoiceNumber: invoice.invoiceNumber,
      amount: asNumber(invoice.totalAmount),
      status: "PAID" as InvoiceStatus,
      dueDate: toIsoDate(invoice.dueAt),
    };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const nextInvoice = await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        status: DbInvoiceStatus.PAID,
        paidAt: new Date(),
        balanceDueAmount: 0,
      },
    });

    if (invoice.orderId) {
      await tx.order.update({
        where: { id: invoice.orderId },
        data: {
          status:
            invoice.order?.status === DbOrderStatus.QUOTED
              ? DbOrderStatus.QUOTED
              : invoice.order?.assignedDriverId || invoice.order?.assignedTruckId
                ? DbOrderStatus.SCHEDULED
                : DbOrderStatus.CONFIRMED,
        },
      });
    }

    await writeActivityLog(tx, {
      companyId: company.id,
      customerId: invoice.customerId,
      orderId: invoice.orderId,
      invoiceId: invoice.id,
      action: "payment.invoice_paid",
      summary: `${invoice.invoiceNumber} marked paid.`,
    });

    return nextInvoice;
  });

  return {
    id: updated.id,
    bookingId: updated.orderId ?? "",
    invoiceNumber: updated.invoiceNumber,
    amount: asNumber(updated.totalAmount),
    status: "PAID" as InvoiceStatus,
    dueDate: toIsoDate(updated.dueAt),
  };
}

export async function createPrismaWasteInvoiceCheckoutSession(input: {
  tenantSlug: string;
  invoiceId: string;
  origin: string;
  customerId?: string;
}) {
  const stripe = getStripeClient();

  if (!stripe) {
    throw new Error("Stripe is not configured for this environment.");
  }

  const { company, requestedSlug } = await requirePrismaCompany(input.tenantSlug);
  const invoice = await prisma.invoice.findUnique({
    where: { id: input.invoiceId },
    include: { order: { include: { jobsite: true } }, customer: true },
  });

  if (!invoice || invoice.companyId !== company.id) {
    throw new Error("Invoice not found.");
  }

  if (!invoice.order) {
    throw new Error("Booking not found for this invoice.");
  }

  if (input.customerId && invoice.customerId !== input.customerId) {
    throw new Error("This invoice is not available for your account.");
  }

  if (invoice.status === DbInvoiceStatus.PAID) {
    throw new Error("This invoice has already been paid.");
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    billing_address_collection: "auto",
    allow_promotion_codes: true,
    success_url: `${input.origin}/t/${requestedSlug}/portal?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/t/${requestedSlug}/portal?payment=cancelled&invoice=${invoice.id}`,
    metadata: {
      tenantSlug: requestedSlug,
      invoiceId: invoice.id,
      bookingId: invoice.order.id,
      customerId: invoice.customerId,
    },
    payment_intent_data: {
      metadata: {
        tenantSlug: requestedSlug,
        invoiceId: invoice.id,
        bookingId: invoice.order.id,
        customerId: invoice.customerId,
      },
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(asNumber(invoice.totalAmount) * 100),
          product_data: {
            name: `${company.name} invoice ${invoice.invoiceNumber}`,
            description: invoice.order.jobsite ? serviceAddressFromJobsite(invoice.order.jobsite) : "Roll-off service",
          },
        },
      },
    ],
  });

  await prisma.$transaction(async (tx) => {
    await writeActivityLog(tx, {
      companyId: company.id,
      customerId: invoice.customerId,
      orderId: invoice.order?.id ?? null,
      invoiceId: invoice.id,
      action: "payment.checkout_started",
      summary: `${invoice.invoiceNumber} checkout session created.`,
      metadataJson: {
        sessionId: session.id,
      },
    });
  });

  if (!session.url) {
    throw new Error("Stripe checkout did not return a redirect URL.");
  }

  return {
    url: session.url,
    sessionId: session.id,
  };
}

export async function confirmPrismaWasteInvoiceCheckoutSession(input: {
  tenantSlug: string;
  sessionId: string;
  customerId?: string;
}) {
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

  const invoice = await syncPrismaInvoicePaymentState({
    tenantSlug: input.tenantSlug,
    invoiceId: session.metadata.invoiceId,
    customerId: input.customerId,
    orderId: session.metadata.bookingId ?? undefined,
    providerReference: typeof session.payment_intent === "string" ? session.payment_intent : session.id,
    sessionId: session.id,
    amountMinor: session.amount_total ?? undefined,
    succeeded: true,
  });

  return {
    ok: true,
    invoice,
    message: `${invoice.invoiceNumber} has been paid successfully.`,
  };
}

export async function syncPrismaInvoicePaymentState(input: {
  tenantSlug: string;
  invoiceId: string;
  customerId?: string;
  orderId?: string;
  providerReference?: string;
  sessionId?: string;
  amountMinor?: number;
  succeeded: boolean;
}) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const invoice = await prisma.invoice.findUnique({
    where: { id: input.invoiceId },
    include: { order: true },
  });

  if (!invoice || invoice.companyId !== company.id) {
    throw new Error("Invoice not found.");
  }

  if (input.customerId && invoice.customerId !== input.customerId) {
    throw new Error("This invoice is not available for the current customer.");
  }

  const amount = typeof input.amountMinor === "number" ? input.amountMinor / 100 : asNumber(invoice.totalAmount);
  const providerReference = input.providerReference ?? input.sessionId ?? invoice.invoiceNumber;

  const updatedInvoice = await prisma.$transaction(async (tx) => {
    const existingPayment = await tx.payment.findFirst({
      where: {
        companyId: company.id,
        providerReference,
      },
    });

    if (existingPayment) {
      await tx.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: input.succeeded ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED,
          amount,
          capturedAt: input.succeeded ? new Date() : null,
          metadataJson: {
            sessionId: input.sessionId ?? null,
            invoiceId: invoice.id,
          },
        },
      });
    } else {
      await tx.payment.create({
        data: {
          companyId: company.id,
          customerId: invoice.customerId,
          invoiceId: invoice.id,
          orderId: invoice.orderId,
          provider: "stripe",
          providerReference,
          methodType: "CARD",
          status: input.succeeded ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED,
          amount,
          capturedAt: input.succeeded ? new Date() : null,
          metadataJson: {
            sessionId: input.sessionId ?? null,
            invoiceId: invoice.id,
          },
        },
      });
    }

    const nextInvoice = await tx.invoice.update({
      where: { id: invoice.id },
      data: input.succeeded
        ? {
            status: DbInvoiceStatus.PAID,
            paidAt: new Date(),
            balanceDueAmount: 0,
          }
        : {
            status: DbInvoiceStatus.OPEN,
          },
    });

    if (invoice.orderId) {
      await tx.order.update({
        where: { id: invoice.orderId },
        data: input.succeeded
          ? {
              status:
                invoice.order?.assignedDriverId || invoice.order?.assignedTruckId
                  ? DbOrderStatus.SCHEDULED
                  : DbOrderStatus.CONFIRMED,
            }
          : {
              status: DbOrderStatus.PENDING_PAYMENT,
            },
      });
    }

    await writeActivityLog(tx, {
      companyId: company.id,
      customerId: invoice.customerId,
      orderId: invoice.orderId,
      invoiceId: invoice.id,
      action: input.succeeded ? "payment.succeeded" : "payment.failed",
      summary: `${invoice.invoiceNumber} payment ${input.succeeded ? "succeeded" : "failed"}.`,
      metadataJson: {
        providerReference,
        amount,
        sessionId: input.sessionId ?? null,
      },
    });

    return nextInvoice;
  });

  return {
    id: updatedInvoice.id,
    bookingId: updatedInvoice.orderId ?? input.orderId ?? "",
    invoiceNumber: updatedInvoice.invoiceNumber,
    amount: asNumber(updatedInvoice.totalAmount),
    status: mapDbInvoiceStatus(updatedInvoice.status, updatedInvoice.balanceDueAmount),
    dueDate: toIsoDate(updatedInvoice.dueAt),
  } satisfies InvoiceRecord;
}

async function syncDispatchAssignmentForOrder(
  tx: Prisma.TransactionClient,
  input: {
    companyId: string;
    order: {
      id: string;
      requestedAt: Date;
      scheduledStartAt?: Date | null;
      assetId?: string | null;
      jobsite: { branchId?: string | null } | null;
    };
    assignedDriverId?: string | null;
    assignedTruckId?: string | null;
    dispatcherId?: string | null;
    reassignReason?: string | null;
  },
) {
  await tx.dispatchAssignment.deleteMany({ where: { orderId: input.order.id } });
  await tx.routeStop.deleteMany({ where: { orderId: input.order.id } });

  if (!input.assignedDriverId && !input.assignedTruckId) {
    return;
  }

  const routeDate = routeDateFromOrder(input.order);
  let route = await tx.route.findFirst({
    where: {
      companyId: input.companyId,
      driverId: input.assignedDriverId ?? null,
      truckId: input.assignedTruckId ?? null,
      routeDate,
    },
  });

  if (!route) {
    route = await tx.route.create({
      data: {
        companyId: input.companyId,
        branchId: input.order.jobsite?.branchId ?? null,
        driverId: input.assignedDriverId ?? null,
        truckId: input.assignedTruckId ?? null,
        routeDate,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
  }

  const maxSequence = await tx.routeStop.aggregate({
    where: { routeId: route.id },
    _max: { sequence: true },
  });

  const routeStop = await tx.routeStop.create({
    data: {
      routeId: route.id,
      orderId: input.order.id,
      assetId: input.order.assetId ?? null,
      sequence: (maxSequence._max.sequence ?? 0) + 1,
      stopStatus: "PENDING",
    },
  });

  await tx.dispatchAssignment.create({
    data: {
      companyId: input.companyId,
      branchId: input.order.jobsite?.branchId ?? null,
      orderId: input.order.id,
      routeId: route.id,
      routeStopId: routeStop.id,
      truckId: input.assignedTruckId ?? null,
      dispatcherId: input.dispatcherId ?? null,
      reassignReason: input.reassignReason ?? null,
    },
  });
}

export async function updatePrismaBookingAdmin(input: AdminBookingUpdateInput) {
  const { company, requestedSlug } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findUnique({
    where: { id: input.bookingId },
    include: { invoice: true, jobsite: true, assignedDriver: true, assignedTruck: true },
  });

  if (!order || order.companyId !== company.id) {
    throw new Error("Booking not found");
  }

  let assignedDriverId = input.assignedDriverId ?? order.assignedDriverId;
  const assignedTruckId = input.assignedTruckId ?? order.assignedTruckId;

  if (!assignedDriverId && input.driverName?.trim()) {
    const [firstName, ...rest] = input.driverName.trim().split(/\s+/);
    const lastName = rest.join(" ");
    const namedDriver = await prisma.user.findFirst({
      where: {
        companyId: company.id,
        role: { key: "driver" },
        firstName: { equals: firstName, mode: "insensitive" },
        ...(lastName ? { lastName: { equals: lastName, mode: "insensitive" } } : {}),
      },
      select: { id: true },
    });
    assignedDriverId = namedDriver?.id ?? null;
  }

  const nextStatus = mapUiBookingStatus(input.status);

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        assignedDriverId,
        assignedTruckId,
        internalNotes:
          assignedDriverId && assignedDriverId !== order.assignedDriverId
            ? appendNote(order.internalNotes, "Dispatch assignment updated.")
            : order.internalNotes,
      },
    });

    if (assignedDriverId || assignedTruckId) {
      await syncDispatchAssignmentForOrder(tx, {
        companyId: company.id,
        order,
        assignedDriverId: assignedDriverId ?? null,
        assignedTruckId: assignedTruckId ?? null,
        dispatcherId: input.actor?.userId ?? null,
        reassignReason: "Updated from dispatch board.",
      });
    }

    const assetStatus = order.assetId ? assetStatusFromOrderStatus(nextStatus) : null;

    if (order.assetId && assetStatus) {
      await tx.dumpsterAsset.update({
        where: { id: order.assetId },
        data: {
          status: assetStatus,
          jobsiteId: assetStatus === DbAssetStatus.IN_YARD ? null : order.jobsiteId,
        },
      });
    }

    if (input.invoiceStatus && order.invoice) {
      await tx.invoice.update({
        where: { id: order.invoice.id },
        data: {
          status: mapUiInvoiceStatus(input.invoiceStatus),
          paidAt: input.invoiceStatus === "PAID" ? new Date() : null,
          balanceDueAmount: input.invoiceStatus === "PAID" ? 0 : undefined,
        },
      });
    }

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor?.userId ?? null,
      actorEmail: input.actor?.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "dispatch.order_updated",
      summary: `${order.orderNumber} updated to ${nextStatus.toLowerCase()}.`,
      metadataJson: {
        status: nextStatus,
        assignedDriverId,
        assignedTruckId,
        invoiceStatus: input.invoiceStatus ?? null,
      },
    });
  });

  const tenant = await getPrismaTenant(requestedSlug);

  if (!tenant) {
    throw new Error("Unable to refresh that booking.");
  }

  const booking = tenant.bookings.find((item) => item.id === order.id);

  if (!booking) {
    throw new Error("Booking not found");
  }

  return booking;
}

export async function deletePrismaBookingAdmin(tenantSlug: string, bookingId: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const order = await prisma.order.findUnique({
    where: { id: bookingId },
    include: { invoice: true },
  });

  if (!order || order.companyId !== company.id) {
    throw new Error("Booking not found");
  }

  await prisma.photo.deleteMany({ where: { orderId: order.id } });
  await prisma.payment.deleteMany({ where: { orderId: order.id } });

  if (order.invoice) {
    await prisma.invoice.delete({ where: { id: order.invoice.id } });
  }

  await prisma.order.delete({ where: { id: order.id } });

  return {
    id: order.id,
    orderNumber: order.orderNumber,
  };
}

export async function updatePrismaContainerAdmin(input: AdminContainerUpdateInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const asset = await prisma.dumpsterAsset.findUnique({
    where: { id: input.containerId },
    include: { yard: true },
  });

  if (!asset || asset.companyId !== company.id) {
    throw new Error("Container not found");
  }

  const updated = await prisma.dumpsterAsset.update({
    where: { id: asset.id },
    data: {
      status: mapUiContainerStatus(input.status),
    },
    include: {
      yard: true,
      dumpsterSize: true,
    },
  });

  return {
    id: updated.id,
    code: updated.assetTag,
    sizeId: updated.dumpsterSizeId,
    status: input.status,
    yard: updated.yard?.name ?? "Active route",
    nextAvailable: nextAvailableLabel(input.status),
  } satisfies ContainerRecord;
}

export async function updatePrismaPricingAdmin(input: PricingUpdateInput) {
  const { requestedSlug } = await requirePrismaCompany(input.tenantSlug);

  if (input.type === "SIZE") {
    await prisma.dumpsterSize.update({
      where: { id: input.sizeId },
      data: {
        basePrice: Math.max(0, input.basePrice),
        extensionFeePerDay: Math.max(0, input.extraDayFee),
        includedDays: Math.max(1, input.includedDays),
      },
    });
  } else {
    await prisma.serviceZone.update({
      where: { id: input.serviceAreaId },
      data: {
        baseTripFee: Math.max(0, input.tripSurcharge),
      },
    });
  }

  const tenant = await getPrismaTenant(requestedSlug);

  if (!tenant) {
    throw new Error("Unable to refresh settings.");
  }

  return tenant;
}

export async function getPrismaTenantAdminSessionByAuthUserId(authUserId: string) {
  const admin = await prisma.user.findFirst({
    where: {
      authUserId,
      role: {
        key: {
          in: [...STAFF_ROLE_KEYS],
        },
      },
    },
    include: {
      role: true,
      company: {
        select: { slug: true },
      },
    },
  });

  if (!admin) {
    return null;
  }

  await prisma.user.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    tenantSlug: admin.company.slug,
    userId: admin.id,
    email: admin.email,
    role: mapRoleKeyToStaffRole(admin.role?.key),
  };
}

export async function linkPrismaTenantAdminAuthUser(tenantSlug: string, email: string, authUserId: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const normalizedEmail = normalizeEmail(email);
  const admin = await prisma.user.findFirst({
    where: {
      companyId: company.id,
      email: normalizedEmail,
      role: {
        key: {
          in: [...STAFF_ROLE_KEYS],
        },
      },
    },
    include: {
      role: true,
      company: {
        select: { slug: true },
      },
    },
  });

  if (!admin) {
    return null;
  }

  if (!admin.authUserId || admin.authUserId === authUserId) {
    await prisma.user.update({
      where: { id: admin.id },
      data: {
        authUserId,
        lastLoginAt: new Date(),
      },
    });
  }

  return {
    tenantSlug: admin.company.slug,
    userId: admin.id,
    email: admin.email,
    role: mapRoleKeyToStaffRole(admin.role?.key),
  };
}

export async function authenticatePrismaTenantAdmin(tenantSlug: string, email: string, password: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const normalizedEmail = normalizeEmail(email);
  const admin = await prisma.user.findFirst({
    where: {
      companyId: company.id,
      email: normalizedEmail,
      role: {
        key: {
          in: [...STAFF_ROLE_KEYS],
        },
      },
    },
    include: { role: true },
  });

  if (!admin || !verifySecret(password, admin.passwordHash)) {
    return null;
  }

  await prisma.user.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    tenantSlug,
    userId: admin.id,
    email: normalizedEmail,
    role: mapRoleKeyToStaffRole(admin.role?.key),
  };
}

export async function hasPrismaTenantAdmin(tenantSlug: string, email: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const user = await prisma.user.findFirst({
    where: {
      companyId: company.id,
      email: normalizeEmail(email),
      role: {
        key: {
          in: [...STAFF_ROLE_KEYS],
        },
      },
    },
    select: { id: true },
  });

  return Boolean(user);
}

export async function getPrismaPortalCustomerSessionByAuthUserId(authUserId: string, tenantSlug?: string) {
  const customer = await prisma.customer.findFirst({
    where: {
      authUserId,
      ...(tenantSlug
        ? {
            company: {
              slug: {
                in: getTenantSlugAliases(tenantSlug),
              },
            },
          }
        : {}),
    },
    include: {
      company: {
        select: { slug: true },
      },
    },
  });

  if (!customer) {
    return null;
  }

  return {
    tenantSlug: customer.company.slug,
    customerId: customer.id,
  };
}

export async function linkPrismaPortalCustomerAuthUser(
  tenantSlug: string,
  email: string,
  orderNumber: string,
  authUserId: string,
) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const normalizedEmail = normalizeEmail(email);
  const order = await prisma.order.findFirst({
    where: {
      companyId: company.id,
      orderNumber: orderNumber.trim().toUpperCase(),
      customer: {
        email: normalizedEmail,
      },
    },
    include: {
      customer: {
        include: {
          company: {
            select: { slug: true },
          },
        },
      },
    },
  });

  if (!order) {
    return null;
  }

  const customer = await prisma.customer.update({
    where: { id: order.customerId },
    data: { authUserId },
    include: {
      company: {
        select: { slug: true },
      },
    },
  });

  return {
    tenantSlug: customer.company.slug,
    customerId: customer.id,
    orderNumber: order.orderNumber,
  };
}

export async function authenticatePrismaPortalCustomer(tenantSlug: string, email: string, orderNumber: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const normalizedEmail = normalizeEmail(email);
  const order = await prisma.order.findFirst({
    where: {
      companyId: company.id,
      orderNumber: orderNumber.trim().toUpperCase(),
      customer: {
        email: normalizedEmail,
      },
    },
    select: {
      id: true,
      orderNumber: true,
      customerId: true,
    },
  });

  if (!order) {
    return null;
  }

  return {
    tenantSlug,
    customerId: order.customerId,
    orderNumber: order.orderNumber,
  };
}

export async function updatePrismaPortalCustomerProfile(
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
  const { company } = await requirePrismaCompany(tenantSlug);
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });

  if (!customer || customer.companyId !== company.id) {
    throw new Error("Customer not found");
  }

  const name = splitName(input.name);
  const updated = await prisma.customer.update({
    where: { id: customer.id },
    data: {
      firstName: name.firstName,
      lastName: name.lastName,
      companyName: input.company?.trim() || null,
      email: normalizeEmail(input.email),
      phone: input.phone.trim(),
      textOptIn: Boolean(input.notificationPreferences?.smsUpdates),
      notificationPreferencesJson: fromPortalPreferences({
        bookingEmails: Boolean(input.notificationPreferences?.bookingEmails),
        smsUpdates: Boolean(input.notificationPreferences?.smsUpdates),
        invoiceReminders: Boolean(input.notificationPreferences?.invoiceReminders),
      }),
    },
  });

  return {
    id: updated.id,
    name: fullName(updated.firstName, updated.lastName),
    company: updated.companyName ?? undefined,
    email: updated.email,
    phone: updated.phone ?? "",
    lifetimeValue: 0,
    activeRentals: 0,
    profilePhotoUrl: updated.profilePhotoUrl ?? undefined,
    notificationPreferences: toPortalPreferences(updated.notificationPreferencesJson),
    jobsites: [],
  } satisfies CustomerRecord;
}

export async function updatePrismaPortalCustomerPhoto(tenantSlug: string, customerId: string, file: File) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });

  if (!customer || customer.companyId !== company.id) {
    throw new Error("Customer not found");
  }

  const url = await persistProfilePhoto(tenantSlug, customerId, file);
  await prisma.customer.update({
    where: { id: customer.id },
    data: { profilePhotoUrl: url },
  });

  return url;
}

export async function clearPrismaPortalCustomerPhoto(tenantSlug: string, customerId: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });

  if (!customer || customer.companyId !== company.id) {
    throw new Error("Customer not found");
  }

  await prisma.customer.update({
    where: { id: customer.id },
    data: { profilePhotoUrl: null },
  });
}

export async function createPrismaDocumentUpload(input: {
  tenantSlug: string;
  title: string;
  file: File;
  orderId?: string;
  invoiceId?: string;
  customerId?: string;
  actorUserId?: string | null;
  actorEmail?: string | null;
}) {
  const { company, requestedSlug } = await requirePrismaCompany(input.tenantSlug);
  const [order, invoice, customer] = await Promise.all([
    input.orderId
      ? prisma.order.findUnique({
          where: { id: input.orderId },
          select: { id: true, customerId: true, companyId: true },
        })
      : null,
    input.invoiceId
      ? prisma.invoice.findUnique({
          where: { id: input.invoiceId },
          select: { id: true, customerId: true, companyId: true },
        })
      : null,
    input.customerId
      ? prisma.customer.findUnique({
          where: { id: input.customerId },
          select: { id: true, companyId: true },
        })
      : null,
  ]);

  if (order && order.companyId !== company.id) {
    throw new Error("That order does not belong to this workspace.");
  }

  if (invoice && invoice.companyId !== company.id) {
    throw new Error("That invoice does not belong to this workspace.");
  }

  if (customer && customer.companyId !== company.id) {
    throw new Error("That customer does not belong to this workspace.");
  }

  const resolvedCustomerId = customer?.id ?? order?.customerId ?? invoice?.customerId ?? null;
  const entityId = order?.id ?? invoice?.id ?? resolvedCustomerId ?? company.id;
  const fileUrl = await persistDocumentFile(requestedSlug, entityId, input.file);

  const document = await prisma.$transaction(async (tx) => {
    const created = await tx.document.create({
      data: {
        companyId: company.id,
        customerId: resolvedCustomerId,
        orderId: order?.id ?? null,
        invoiceId: invoice?.id ?? null,
        uploadedById: input.actorUserId ?? null,
        title: input.title.trim() || input.file.name,
        fileName: input.file.name,
        fileUrl,
        mimeType: input.file.type || null,
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actorUserId ?? null,
      actorEmail: input.actorEmail ?? null,
      customerId: resolvedCustomerId,
      orderId: order?.id ?? null,
      invoiceId: invoice?.id ?? null,
      action: "document.uploaded",
      summary: `${created.title} uploaded.`,
      metadataJson: {
        documentId: created.id,
        fileName: created.fileName,
      },
    });

    return created;
  });

  return document;
}

export async function getPrismaDashboardData(tenantSlug: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [scheduledToday, unassignedJobs, activeDrivers, completedJobs, unpaidInvoices, overduePickups, revenue, activity, attentionOrders, notifications] =
    await Promise.all([
      prisma.order.count({
        where: {
          companyId: company.id,
          scheduledStartAt: { gte: today, lt: tomorrow },
          status: { in: dashboardAssignedStatuses },
        },
      }),
      prisma.order.count({
        where: {
          companyId: company.id,
          assignedDriverId: null,
          status: { in: [DbOrderStatus.DRAFT, DbOrderStatus.QUOTED, DbOrderStatus.PENDING_PAYMENT, DbOrderStatus.CONFIRMED, DbOrderStatus.SCHEDULED] },
        },
      }),
      prisma.user.count({
        where: {
          companyId: company.id,
          role: { key: "driver" },
          assignedOrders: {
            some: {
              status: { in: [DbOrderStatus.DISPATCHED, DbOrderStatus.EN_ROUTE, DbOrderStatus.ARRIVED, DbOrderStatus.DELIVERED, DbOrderStatus.ACTIVE_RENTAL] },
            },
          },
        },
      }),
      prisma.order.count({
        where: {
          companyId: company.id,
          status: DbOrderStatus.COMPLETED,
        },
      }),
      prisma.invoice.count({
        where: {
          companyId: company.id,
          status: { in: [DbInvoiceStatus.OPEN, DbInvoiceStatus.PARTIALLY_PAID, DbInvoiceStatus.PAST_DUE] },
        },
      }),
      prisma.order.count({
        where: {
          companyId: company.id,
          status: { in: [DbOrderStatus.DELIVERED, DbOrderStatus.ACTIVE_RENTAL, DbOrderStatus.PICKUP_REQUESTED] },
          scheduledEndAt: { lt: new Date() },
        },
      }),
      prisma.invoice.aggregate({
        where: { companyId: company.id },
        _sum: { totalAmount: true, balanceDueAmount: true },
      }),
      prisma.activityLog.findMany({
        where: { companyId: company.id },
        include: { actorUser: true },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.order.findMany({
        where: {
          companyId: company.id,
          status: {
            in: [
              DbOrderStatus.DRAFT,
              DbOrderStatus.QUOTED,
              DbOrderStatus.PENDING_PAYMENT,
              DbOrderStatus.CONFIRMED,
              DbOrderStatus.SCHEDULED,
              DbOrderStatus.DISPATCHED,
              DbOrderStatus.EN_ROUTE,
              DbOrderStatus.ARRIVED,
              DbOrderStatus.DELIVERED,
              DbOrderStatus.ACTIVE_RENTAL,
              DbOrderStatus.PICKUP_REQUESTED,
              DbOrderStatus.SWAP_REQUESTED,
              DbOrderStatus.RELOCATE_REQUESTED,
              DbOrderStatus.FAILED_ATTEMPT,
            ],
          },
        },
        include: {
          customer: true,
          invoice: true,
          assignedDriver: true,
          assignedTruck: true,
        },
        orderBy: [{ scheduledStartAt: "asc" }, { requestedAt: "desc" }],
        take: 30,
      }),
      prisma.notification.findMany({
        where: {
          companyId: company.id,
          status: DbNotificationStatus.QUEUED,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  const intakeReviewStatuses = new Set<DbOrderStatus>([DbOrderStatus.DRAFT, DbOrderStatus.QUOTED, DbOrderStatus.PENDING_PAYMENT]);

  const intakeQueue = attentionOrders
    .filter((order) => intakeReviewStatuses.has(order.status))
    .slice(0, 4)
    .map((order) => ({
      id: order.id,
      title: `${order.orderNumber} intake review`,
      detail: `${fullName(order.customer.firstName, order.customer.lastName)} • ${order.status.replaceAll("_", " ").toLowerCase()}`,
      href: `/ops/orders/${order.id}`,
      tone: "default" as const,
    }));

  const dispatchQueue = attentionOrders
    .filter((order) => !order.assignedDriverId || !order.assignedTruckId)
    .slice(0, 4)
    .map((order) => ({
      id: order.id,
      title: `${order.orderNumber} needs assignment`,
      detail: `${order.assignedDriverId ? "Driver ready" : "Driver missing"} • ${order.assignedTruckId ? "Truck ready" : "Truck missing"}`,
      href: `/ops/orders/${order.id}`,
      tone: "danger" as const,
    }));

  const exceptionQueue = attentionOrders
    .filter((order) => dashboardExceptionStatuses.includes(order.status))
    .slice(0, 4)
    .map((order) => ({
      id: order.id,
      title: `${order.orderNumber} flagged for attention`,
      detail: `${order.status.replaceAll("_", " ")} • ${fullName(order.customer.firstName, order.customer.lastName)}`,
      href: `/ops/orders/${order.id}`,
      tone: "danger" as const,
    }));

  const paymentQueue = attentionOrders
    .filter((order) => isOpenInvoiceStatus(order.invoice?.status))
    .slice(0, 4)
    .map((order) => ({
      id: order.id,
      title: `${order.orderNumber} payment follow-up`,
      detail: `${order.invoice?.status.replaceAll("_", " ")} • ${fullName(order.customer.firstName, order.customer.lastName)}`,
      href: `/ops/orders/${order.id}`,
      tone: "default" as const,
    }));

  const tomorrowPrep = attentionOrders
    .filter((order) => {
      if (!order.scheduledStartAt) {
        return false;
      }

      return order.scheduledStartAt >= tomorrow && order.scheduledStartAt < new Date(tomorrow.getTime() + 1000 * 60 * 60 * 24);
    })
    .slice(0, 4)
    .map((order) => ({
      id: order.id,
      title: `${order.orderNumber} tomorrow prep`,
      detail: `${fullName(order.customer.firstName, order.customer.lastName)} • ${order.assignedDriver ? fullName(order.assignedDriver.firstName, order.assignedDriver.lastName) : "Driver pending"}`,
      href: `/ops/orders/${order.id}`,
      tone: order.assignedDriverId && order.assignedTruckId ? ("success" as const) : ("default" as const),
    }));

  const notificationQueue = notifications.map((notification) => ({
    id: notification.id,
    title: notification.subject ?? `${notification.channel} notification queued`,
    detail: `${notification.recipient} • ${notification.channel.toLowerCase()}`,
    href: notification.orderId ? `/ops/orders/${notification.orderId}` : "/ops/invoices",
    tone: "default" as const,
  }));

  return {
    metrics: [
      { label: "Today's scheduled jobs", value: String(scheduledToday) },
      { label: "Unassigned jobs", value: String(unassignedJobs), tone: unassignedJobs ? ("danger" as const) : ("default" as const) },
      { label: "Active drivers", value: String(activeDrivers), tone: activeDrivers ? ("success" as const) : ("default" as const) },
      { label: "Completed jobs", value: String(completedJobs) },
      { label: "Unpaid invoices", value: String(unpaidInvoices), tone: unpaidInvoices ? ("danger" as const) : ("default" as const) },
      { label: "Overdue pickups", value: String(overduePickups), tone: overduePickups ? ("danger" as const) : ("default" as const) },
    ],
    revenueSummary: {
      openRevenue: formatCurrency(asNumber(revenue._sum.balanceDueAmount)),
      paidRevenue: formatCurrency(asNumber(revenue._sum.totalAmount) - asNumber(revenue._sum.balanceDueAmount)),
    },
    activity: activity.map((entry) => ({
      id: entry.id,
      at: entry.createdAt.toISOString(),
      title: entry.summary ?? entry.action,
      detail: entry.actorUser ? `${fullName(entry.actorUser.firstName, entry.actorUser.lastName)} • ${entry.action}` : entry.action,
      href: entry.orderId ? `/orders/${entry.orderId}` : entry.invoiceId ? `/invoices?search=${encodeURIComponent(entry.invoiceId)}` : "/dashboard",
    })),
    attention: [
      { title: "Intake triage", empty: "No orders waiting on intake review.", items: intakeQueue },
      { title: "Assignment gaps", empty: "Every live order has a driver and truck.", items: dispatchQueue },
      { title: "Exceptions", empty: "No failed attempts or active exceptions.", items: exceptionQueue },
      { title: "Payment follow-up", empty: "No open invoice follow-up needed.", items: paymentQueue },
      { title: "Tomorrow prep", empty: "Nothing queued for tomorrow yet.", items: tomorrowPrep },
      { title: "Queued communication", empty: "No customer updates waiting in the queue.", items: notificationQueue },
    ],
  };
}

export async function getPrismaDispatchBoardData(tenantSlug: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const newRequestStatuses: DbOrderStatus[] = [DbOrderStatus.DRAFT, DbOrderStatus.QUOTED, DbOrderStatus.PENDING_PAYMENT];
  const unassignedBoardStatuses = new Set<DbOrderStatus>([
    ...newRequestStatuses,
    DbOrderStatus.CONFIRMED,
    DbOrderStatus.SCHEDULED,
  ]);

  const [orders, drivers, trucks] = await Promise.all([
    prisma.order.findMany({
      where: {
        companyId: company.id,
        status: {
          in: [
            DbOrderStatus.DRAFT,
            DbOrderStatus.QUOTED,
            DbOrderStatus.PENDING_PAYMENT,
            DbOrderStatus.CONFIRMED,
            DbOrderStatus.SCHEDULED,
            DbOrderStatus.DISPATCHED,
            DbOrderStatus.EN_ROUTE,
            DbOrderStatus.ARRIVED,
            DbOrderStatus.DELIVERED,
            DbOrderStatus.ACTIVE_RENTAL,
            DbOrderStatus.PICKUP_REQUESTED,
            DbOrderStatus.SWAP_REQUESTED,
            DbOrderStatus.RELOCATE_REQUESTED,
            DbOrderStatus.FAILED_ATTEMPT,
          ],
        },
      },
      include: {
        customer: true,
        jobsite: true,
        invoice: true,
        dumpsterSize: true,
        assignedDriver: true,
        assignedTruck: true,
      },
      orderBy: [{ scheduledStartAt: "asc" }, { requestedAt: "desc" }],
    }),
    prisma.user.findMany({
      where: {
        companyId: company.id,
        role: { key: "driver" },
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    prisma.truck.findMany({
      where: { companyId: company.id },
      orderBy: { unitNumber: "asc" },
    }),
  ]);

  const activeDriverLoads = new Map<string, number>();
  const activeTruckLoads = new Map<string, number>();

  for (const order of orders) {
    if (order.assignedDriverId && dashboardAssignedStatuses.includes(order.status)) {
      activeDriverLoads.set(order.assignedDriverId, (activeDriverLoads.get(order.assignedDriverId) ?? 0) + 1);
    }

    if (order.assignedTruckId && dashboardAssignedStatuses.includes(order.status)) {
      activeTruckLoads.set(order.assignedTruckId, (activeTruckLoads.get(order.assignedTruckId) ?? 0) + 1);
    }
  }

  const availableDriverOptions = drivers.map((driver) => ({
    id: driver.id,
    name: fullName(driver.firstName, driver.lastName),
    load: activeDriverLoads.get(driver.id) ?? 0,
  }));

  const availableTruckOptions = trucks.map((truck) => ({
    id: truck.id,
    label: truck.label ?? truck.unitNumber,
    load: activeTruckLoads.get(truck.id) ?? 0,
  }));

  const rows = orders.map((order) => {
    const suggestedDriver = availableDriverOptions
      .filter((driver) => driver.id !== order.assignedDriverId)
      .sort((left, right) => left.load - right.load || left.name.localeCompare(right.name))[0];
    const suggestedTruck = availableTruckOptions
      .filter((truck) => truck.id !== order.assignedTruckId)
      .sort((left, right) => left.load - right.load || left.label.localeCompare(right.label))[0];

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      customer: fullName(order.customer.firstName, order.customer.lastName),
      customerPhone: order.customer.phone ?? null,
      address: serviceAddressFromJobsite(order.jobsite),
      label: `${order.dumpsterSize.label} • ${order.serviceType.replaceAll("_", " ")}`,
      eta: toIsoDate(order.scheduledStartAt ?? order.requestedAt),
      notes: order.internalNotes ?? "No internal notes",
      status: order.status,
      assignedDriverId: order.assignedDriverId,
      assignedTruckId: order.assignedTruckId,
      driverName: order.assignedDriver ? fullName(order.assignedDriver.firstName, order.assignedDriver.lastName) : "Unassigned",
      truckName: order.assignedTruck ? order.assignedTruck.unitNumber : "Truck pending",
      paymentState: order.invoice?.status.replaceAll("_", " ") ?? "No invoice",
      attentionFlags: orderAttentionFlags({
        status: order.status,
        assignedDriverId: order.assignedDriverId,
        assignedTruckId: order.assignedTruckId,
        invoiceStatus: order.invoice?.status,
        scheduledEndAt: order.scheduledEndAt,
        customerType: order.customer.customerType,
      }),
      suggestedDriverId: !order.assignedDriverId ? suggestedDriver?.id ?? null : null,
      suggestedDriverName: !order.assignedDriverId ? suggestedDriver?.name ?? null : null,
      suggestedTruckId: !order.assignedTruckId ? suggestedTruck?.id ?? null : null,
      suggestedTruckLabel: !order.assignedTruckId ? suggestedTruck?.label ?? null : null,
      recommendationReason:
        !order.assignedDriverId || !order.assignedTruckId
          ? "Suggested from the lightest active route load."
          : null,
    };
  });

  return {
    metrics: [
      { label: "New requests", value: String(rows.filter((row) => newRequestStatuses.includes(row.status)).length) },
      { label: "Assigned", value: String(rows.filter((row) => row.assignedDriverId).length), tone: "success" as const },
      { label: "On site", value: String(rows.filter((row) => dashboardOnsiteStatuses.includes(row.status)).length) },
      { label: "Attention", value: String(rows.filter((row) => dashboardExceptionStatuses.includes(row.status)).length), tone: "danger" as const },
    ],
    columns: [
      {
        title: "Unassigned",
        jobs: rows.filter((row) => !row.assignedDriverId && unassignedBoardStatuses.has(row.status)),
      },
      {
        title: "Assigned",
        jobs: rows.filter((row) => row.assignedDriverId && dashboardAssignedStatuses.includes(row.status)),
      },
      {
        title: "On site",
        jobs: rows.filter((row) => dashboardOnsiteStatuses.includes(row.status)),
      },
      {
        title: "Attention",
        jobs: rows.filter((row) => dashboardExceptionStatuses.includes(row.status)),
      },
    ],
    drivers: drivers.map((driver) => ({
      id: driver.id,
      name: fullName(driver.firstName, driver.lastName),
    })),
    trucks: trucks.map((truck) => ({
      id: truck.id,
      label: truck.label ?? truck.unitNumber,
    })),
  };
}

export async function getPrismaDriverBoardData(tenantSlug: string, viewer: { userId: string; role: StaffRole }) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const where =
    viewer.role === "DRIVER"
      ? {
          companyId: company.id,
          assignedDriverId: viewer.userId,
        }
      : {
          companyId: company.id,
          assignedDriverId: { not: null },
        };

  const orders = await prisma.order.findMany({
    where: {
      ...where,
      status: {
        in: [
          DbOrderStatus.SCHEDULED,
          DbOrderStatus.DISPATCHED,
          DbOrderStatus.EN_ROUTE,
          DbOrderStatus.ARRIVED,
          DbOrderStatus.DELIVERED,
          DbOrderStatus.ACTIVE_RENTAL,
          DbOrderStatus.PICKUP_REQUESTED,
        ],
      },
    },
    include: {
      customer: true,
      jobsite: true,
      invoice: true,
      dumpsterSize: true,
      assignedDriver: true,
      assignedTruck: true,
    },
    orderBy: [{ scheduledStartAt: "asc" }, { requestedAt: "asc" }],
  });

  const driverName =
    viewer.role === "DRIVER"
      ? fullName(orders[0]?.assignedDriver?.firstName ?? "", orders[0]?.assignedDriver?.lastName ?? "").trim() || "Driver"
      : "Dispatch preview";

  return {
    driverName,
    metrics: [
      { label: "Assigned stops", value: String(orders.length) },
      { label: "Delivered", value: String(orders.filter((order) => order.status === DbOrderStatus.DELIVERED).length), tone: "success" as const },
      { label: "Pickup queue", value: String(orders.filter((order) => order.status === DbOrderStatus.PICKUP_REQUESTED).length) },
      { label: "Truck", value: orders[0]?.assignedTruck?.unitNumber ?? "Pending" },
    ],
    jobs: orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      customer: fullName(order.customer.firstName, order.customer.lastName),
      customerPhone: order.customer.phone ?? null,
      address: serviceAddressFromJobsite(order.jobsite),
      title: `${order.serviceType.replaceAll("_", " ")} • ${order.dumpsterSize.label}`,
      status: order.status,
      truck: order.assignedTruck?.unitNumber ?? "Truck pending",
      notes: order.internalNotes ?? "No stop notes",
      scheduledFor: toIsoDate(order.scheduledStartAt ?? order.requestedAt),
      paymentState: order.invoice?.status.replaceAll("_", " ") ?? "No invoice",
      attentionFlags: orderAttentionFlags({
        status: order.status,
        assignedDriverId: order.assignedDriverId,
        assignedTruckId: order.assignedTruckId,
        invoiceStatus: order.invoice?.status,
        scheduledEndAt: order.scheduledEndAt,
        customerType: order.customer.customerType,
      }),
    })),
  };
}

export async function getPrismaOrderWorkspaceDetail(tenantSlug: string, orderId: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      contractorAccount: true,
      jobsite: true,
      serviceZone: true,
      dumpsterSize: true,
      assignedDriver: true,
      assignedTruck: true,
      invoice: true,
      activityLogs: {
        include: {
          actorUser: true,
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      },
      notes: {
        include: {
          createdBy: true,
        },
        orderBy: { createdAt: "desc" },
        take: 24,
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 12,
      },
    },
  });

  if (!order) {
    return null;
  }

  const [drivers, trucks, companyOrders] = await Promise.all([
    prisma.user.findMany({
      where: {
        companyId: company.id,
        role: { key: "driver" },
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    prisma.truck.findMany({
      where: { companyId: company.id },
      orderBy: { unitNumber: "asc" },
    }),
    prisma.order.findMany({
      where: {
        companyId: company.id,
        status: {
          in: [
            DbOrderStatus.CONFIRMED,
            DbOrderStatus.SCHEDULED,
            DbOrderStatus.DISPATCHED,
            DbOrderStatus.EN_ROUTE,
            DbOrderStatus.ARRIVED,
            DbOrderStatus.DELIVERED,
            DbOrderStatus.ACTIVE_RENTAL,
            DbOrderStatus.PICKUP_REQUESTED,
          ],
        },
      },
      select: {
        id: true,
        assignedDriverId: true,
        assignedTruckId: true,
      },
    }),
  ]);

  const driverLoads = new Map<string, number>();
  const truckLoads = new Map<string, number>();

  for (const activeOrder of companyOrders) {
    if (activeOrder.assignedDriverId) {
      driverLoads.set(activeOrder.assignedDriverId, (driverLoads.get(activeOrder.assignedDriverId) ?? 0) + (activeOrder.id === order.id ? 0 : 1));
    }

    if (activeOrder.assignedTruckId) {
      truckLoads.set(activeOrder.assignedTruckId, (truckLoads.get(activeOrder.assignedTruckId) ?? 0) + (activeOrder.id === order.id ? 0 : 1));
    }
  }

  const driverOptions = drivers.map((driver) => ({
    id: driver.id,
    name: fullName(driver.firstName, driver.lastName),
    activeJobs: driverLoads.get(driver.id) ?? 0,
  }));
  const truckOptions = trucks.map((truck) => ({
    id: truck.id,
    label: truck.label ?? truck.unitNumber,
    activeJobs: truckLoads.get(truck.id) ?? 0,
  }));
  const suggestedDriver = driverOptions.sort((left, right) => left.activeJobs - right.activeJobs || left.name.localeCompare(right.name))[0] ?? null;
  const suggestedTruck = truckOptions.sort((left, right) => left.activeJobs - right.activeJobs || left.label.localeCompare(right.label))[0] ?? null;

  const relatedQuotes = await prisma.quote.findMany({
    where: {
      companyId: company.id,
      customerId: order.customerId,
      jobsiteId: order.jobsiteId,
      serviceType: order.serviceType,
    },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  const quotes = relatedQuotes
    .filter((quote) => {
      const snapshot = asRecord(quote.pricingSnapshot);
      return snapshot.orderId === order.id || quote.createdAt >= new Date(order.createdAt.getTime() - 1000 * 60 * 60 * 24);
    })
    .map((quote) => {
      const snapshot = asRecord(quote.pricingSnapshot);
      return {
        id: quote.id,
        quoteNumber: quote.quoteNumber,
        totalAmount: formatCurrency(asNumber(quote.totalAmount)),
        expiresAt: quote.expiresAt ? quote.expiresAt.toISOString() : null,
        createdAt: quote.createdAt.toISOString(),
        summary: typeof snapshot.message === "string" ? snapshot.message : "Custom pricing offer",
      };
    });

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status.replaceAll("_", " "),
    customerName: fullName(order.customer.firstName, order.customer.lastName),
    customerEmail: order.customer.email,
    customerPhone: order.customer.phone ?? null,
    contractorName: order.contractorAccount?.name ?? null,
    serviceAddress: serviceAddressFromJobsite(order.jobsite),
    serviceType: order.serviceType.replaceAll("_", " "),
    sizeLabel: order.dumpsterSize.label,
    dropoffDate: toIsoDate(order.scheduledStartAt ?? order.requestedAt),
    pickupDate: toIsoDate(order.scheduledEndAt),
    assignedDriverId: order.assignedDriverId ?? null,
    driverName: order.assignedDriver ? fullName(order.assignedDriver.firstName, order.assignedDriver.lastName) : "Unassigned",
    assignedTruckId: order.assignedTruckId ?? null,
    truckName: order.assignedTruck?.label ?? order.assignedTruck?.unitNumber ?? "Truck pending",
    internalNotes: order.internalNotes ?? "",
    attentionFlags: orderAttentionFlags({
      status: order.status,
      assignedDriverId: order.assignedDriverId,
      assignedTruckId: order.assignedTruckId,
      invoiceStatus: order.invoice?.status,
      scheduledEndAt: order.scheduledEndAt,
      customerType: order.customer.customerType,
    }),
    assignmentOptions: {
      drivers: driverOptions,
      trucks: truckOptions,
      suggestedDriver,
      suggestedTruck,
    },
    invoice: order.invoice
      ? {
          id: order.invoice.id,
          invoiceNumber: order.invoice.invoiceNumber,
          amount: formatCurrency(asNumber(order.invoice.totalAmount)),
          status: order.invoice.status.replaceAll("_", " "),
          dueAt: order.invoice.dueAt ? order.invoice.dueAt.toISOString() : null,
        }
      : null,
    notes: order.notes.map((note) => ({
      id: note.id,
      audience: note.visibility === DbNoteVisibility.CUSTOMER ? "CUSTOMER" : inferInternalAudience(note.body),
      visibility: note.visibility,
      body: stripAudiencePrefix(note.body),
      createdAt: note.createdAt.toISOString(),
      authorName: note.createdBy ? fullName(note.createdBy.firstName, note.createdBy.lastName) : "System",
    })),
    quotes,
    notifications: order.notifications.map((notification) => ({
      id: notification.id,
      channel: notification.channel,
      recipient: notification.recipient,
      status: notification.status,
      subject: notification.subject ?? null,
      bodyPreview: notification.bodyPreview ?? null,
      createdAt: notification.createdAt.toISOString(),
    })),
    activity: order.activityLogs.map((entry) => ({
      id: entry.id,
      createdAt: entry.createdAt.toISOString(),
      summary: entry.summary ?? entry.action,
      actorName: entry.actorUser ? fullName(entry.actorUser.firstName, entry.actorUser.lastName) : "System",
      detail: entry.action,
    })),
  };
}

function audiencePrefix(audience: OrderMessageAudience) {
  switch (audience) {
    case "DISPATCH":
      return "[Dispatch]";
    case "DRIVER":
      return "[Driver]";
    case "CUSTOMER":
      return "[Customer]";
    default:
      return "[Internal]";
  }
}

function stripAudiencePrefix(body: string) {
  return body.replace(/^\[(Internal|Dispatch|Driver|Customer)\]\s*/i, "").trim();
}

function inferInternalAudience(body: string): OrderMessageAudience {
  if (/^\[dispatch\]/i.test(body)) {
    return "DISPATCH";
  }

  if (/^\[driver\]/i.test(body)) {
    return "DRIVER";
  }

  return "INTERNAL";
}

export async function createPrismaOrderWorkspaceMessage(input: OrderWorkspaceMessageInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      assignedDriver: true,
      invoice: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  const trimmedBody = input.body.trim();

  if (!trimmedBody) {
    throw new Error("Message text is required.");
  }

  const visibility = input.audience === "CUSTOMER" ? DbNoteVisibility.CUSTOMER : DbNoteVisibility.INTERNAL;
  const prefixedBody = `${audiencePrefix(input.audience)} ${trimmedBody}`;

  await prisma.$transaction(async (tx) => {
    await tx.note.create({
      data: {
        companyId: company.id,
        createdById: input.actor.userId ?? null,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        visibility,
        body: prefixedBody,
      },
    });

    if (input.audience !== "CUSTOMER") {
      await tx.order.update({
        where: { id: order.id },
        data: {
          internalNotes: appendNote(order.internalNotes, `${audiencePrefix(input.audience)} ${trimmedBody}`),
        },
      });
    }

    const shouldQueueCustomerNotification = input.audience === "CUSTOMER";
    const shouldQueueDriverNotification = input.audience === "DRIVER" && order.assignedDriver?.email;

    if (shouldQueueCustomerNotification || shouldQueueDriverNotification) {
      await tx.notification.create({
        data: {
          companyId: company.id,
          customerId: shouldQueueCustomerNotification ? order.customerId : null,
          orderId: order.id,
          invoiceId: order.invoice?.id ?? null,
          triggeredByUserId: input.actor.userId ?? null,
          channel: input.channel === "SMS" ? DbNotificationChannel.SMS : DbNotificationChannel.EMAIL,
          templateKey: input.audience === "CUSTOMER" ? "ops-customer-update" : "ops-driver-update",
          recipient: shouldQueueCustomerNotification
            ? (input.channel === "SMS" ? order.customer.phone ?? order.customer.email : order.customer.email)
            : order.assignedDriver?.email ?? "",
          status: DbNotificationStatus.QUEUED,
          subject: input.audience === "CUSTOMER" ? `Update for ${order.orderNumber}` : `Dispatch update for ${order.orderNumber}`,
          bodyPreview: trimmedBody,
        },
      });
    }

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "order.message_created",
      summary: `${input.audience.toLowerCase()} message added to ${order.orderNumber}.`,
      metadataJson: { audience: input.audience, body: trimmedBody, channel: input.channel ?? null },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function createPrismaOrderWorkspaceOffer(input: OrderWorkspaceOfferInput) {
  const { company, template } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      invoice: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("Offer amount must be greater than zero.");
  }

  const quoteNumber = await generateQuoteNumber(company.id, template);
  const expiresAt = input.expiresAt ? setUtcMidday(normalizeDate(input.expiresAt, "Offer expiration")) : null;
  const message = input.message.trim();

  await prisma.$transaction(async (tx) => {
    const quote = await tx.quote.create({
      data: {
        companyId: company.id,
        customerId: order.customerId,
        contractorAccountId: order.contractorAccountId,
        jobsiteId: order.jobsiteId,
        serviceZoneId: order.serviceZoneId,
        dumpsterSizeId: order.dumpsterSizeId,
        serviceType: order.serviceType,
        quoteNumber,
        pricingSnapshot: {
          source: "ops_custom_offer",
          orderId: order.id,
          amount: input.amount,
          message,
        },
        subtotalAmount: input.amount,
        totalAmount: input.amount,
        expiresAt,
      },
    });

    await tx.note.create({
      data: {
        companyId: company.id,
        createdById: input.actor.userId ?? null,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        visibility: DbNoteVisibility.CUSTOMER,
        body: `[Customer] Offer ${quote.quoteNumber}: ${message}`,
      },
    });

    await tx.notification.create({
      data: {
        companyId: company.id,
        customerId: order.customerId,
        orderId: order.id,
        triggeredByUserId: input.actor.userId ?? null,
        channel: input.channel === "SMS" ? DbNotificationChannel.SMS : DbNotificationChannel.EMAIL,
        templateKey: "ops-custom-offer",
        recipient: input.channel === "SMS" ? order.customer.phone ?? order.customer.email : order.customer.email,
        status: DbNotificationStatus.QUEUED,
        subject: `New offer for ${order.orderNumber}`,
        bodyPreview: `${quote.quoteNumber} • ${formatCurrency(input.amount)} • ${message}`,
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "order.offer_created",
      summary: `Offer ${quote.quoteNumber} created for ${order.orderNumber}.`,
      metadataJson: {
        quoteId: quote.id,
        quoteNumber: quote.quoteNumber,
        amount: input.amount,
        channel: input.channel ?? null,
      },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function sendPrismaOrderInvoice(input: OrderWorkspaceInvoiceSendInput) {
  const { company, template } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      invoice: true,
      lineItems: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  await prisma.$transaction(async (tx) => {
    let invoice = order.invoice;

    if (!invoice) {
      const invoiceNumber = await generateInvoiceNumber(company.id, template);
      invoice = await tx.invoice.create({
        data: {
          companyId: company.id,
          customerId: order.customerId,
          contractorAccountId: order.contractorAccountId,
          orderId: order.id,
          invoiceNumber,
          status: DbInvoiceStatus.OPEN,
          subtotalAmount: order.subtotalAmount,
          surchargeAmount: order.surchargeAmount,
          taxAmount: order.taxAmount,
          totalAmount: order.totalAmount,
          balanceDueAmount: order.totalAmount,
          issuedAt: new Date(),
          dueAt: order.scheduledEndAt ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
          lineItemsJson: order.lineItems.length
            ? order.lineItems.map((item) => ({
                label: item.label,
                quantity: asNumber(item.quantity),
                amount: asNumber(item.totalAmount),
              }))
            : [{ label: "Roll-off service", quantity: 1, amount: asNumber(order.totalAmount) }],
        },
      });

      if (order.lineItems.length) {
        for (const lineItem of order.lineItems) {
          await tx.orderLineItem.update({
            where: { id: lineItem.id },
            data: { invoiceId: invoice.id },
          });
        }
      } else {
        await tx.orderLineItem.create({
          data: {
            companyId: company.id,
            orderId: order.id,
            invoiceId: invoice.id,
            label: "Roll-off service",
            quantity: 1,
            unitAmount: order.totalAmount,
            totalAmount: order.totalAmount,
            lineType: "SERVICE",
          },
        });
      }
    } else {
      invoice = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          status: invoice.status === DbInvoiceStatus.DRAFT ? DbInvoiceStatus.OPEN : invoice.status,
          issuedAt: invoice.issuedAt ?? new Date(),
          dueAt: invoice.dueAt ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
        },
      });
    }

    await tx.notification.create({
      data: {
        companyId: company.id,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: invoice.id,
        triggeredByUserId: input.actor.userId ?? null,
        channel: input.channel === "SMS" ? DbNotificationChannel.SMS : DbNotificationChannel.EMAIL,
        templateKey: "ops-invoice-send",
        recipient: input.channel === "SMS" ? order.customer.phone ?? order.customer.email : order.customer.email,
        status: DbNotificationStatus.QUEUED,
        subject: `Invoice ${invoice.invoiceNumber} for ${order.orderNumber}`,
        bodyPreview: `Invoice ${invoice.invoiceNumber} for ${formatCurrency(asNumber(invoice.totalAmount))}`,
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: invoice.id,
      action: "invoice.sent_from_ops",
      summary: `Invoice ${invoice.invoiceNumber} queued to customer for ${order.orderNumber}.`,
      metadataJson: { channel: input.channel ?? null, invoiceNumber: invoice.invoiceNumber },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function assignPrismaOrderWorkspace(input: OrderWorkspaceAssignInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      jobsite: true,
      invoice: true,
      assignedDriver: true,
      assignedTruck: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  const nextDriverId = input.assignedDriverId ?? order.assignedDriverId ?? null;
  const nextTruckId = input.assignedTruckId ?? order.assignedTruckId ?? null;

  if (input.dispatchNow && (!nextDriverId || !nextTruckId)) {
    throw new Error("Choose both a driver and a truck before dispatching this order.");
  }

  const nextStatus = input.dispatchNow ? DbOrderStatus.DISPATCHED : nextDriverId || nextTruckId ? DbOrderStatus.SCHEDULED : order.status;

  await prisma.$transaction(async (tx) => {
    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        assignedDriverId: nextDriverId,
        assignedTruckId: nextTruckId,
        internalNotes: appendNote(
          order.internalNotes,
          input.note?.trim()
            ? `[Dispatch] ${input.note.trim()}`
            : input.dispatchNow
              ? "[Dispatch] Order dispatched to field crew."
              : "[Dispatch] Assignment updated from the order workspace.",
        ),
      },
      include: {
        assignedDriver: true,
        assignedTruck: true,
      },
    });

    await syncDispatchAssignmentForOrder(tx, {
      companyId: company.id,
      order,
      assignedDriverId: nextDriverId,
      assignedTruckId: nextTruckId,
      dispatcherId: input.actor.userId ?? null,
      reassignReason: input.note?.trim() || (input.dispatchNow ? "Dispatched from order workspace." : "Assignment updated from order workspace."),
    });

    await tx.note.create({
      data: {
        companyId: company.id,
        createdById: input.actor.userId ?? null,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        visibility: DbNoteVisibility.INTERNAL,
        body: `[Dispatch] ${input.note?.trim() || (input.dispatchNow ? "Order dispatched to field crew." : "Assignment updated from the order workspace.")}`,
      },
    });

    if (updatedOrder.assignedDriver?.email) {
      await tx.notification.create({
        data: {
          companyId: company.id,
          orderId: order.id,
          triggeredByUserId: input.actor.userId ?? null,
          channel: DbNotificationChannel.EMAIL,
          templateKey: input.dispatchNow ? "driver-dispatch-ready" : "driver-assignment-updated",
          recipient: updatedOrder.assignedDriver.email,
          status: DbNotificationStatus.QUEUED,
          subject: input.dispatchNow ? `Dispatch now: ${order.orderNumber}` : `Assignment update: ${order.orderNumber}`,
          bodyPreview: `${updatedOrder.assignedTruck?.label ?? updatedOrder.assignedTruck?.unitNumber ?? "Truck pending"} • ${serviceAddressFromJobsite(order.jobsite)}`,
        },
      });
    }

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: input.dispatchNow ? "dispatch.order_dispatched" : "dispatch.assignment_updated",
      summary: `${order.orderNumber} ${input.dispatchNow ? "dispatched" : "assignment updated"}.`,
      metadataJson: {
        assignedDriverId: nextDriverId,
        assignedTruckId: nextTruckId,
        status: nextStatus,
        note: input.note?.trim() ?? null,
      },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function createPrismaOrderException(input: OrderWorkspaceExceptionInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      invoice: true,
      assignedDriver: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  if (input.actor.staffRole === "DRIVER" && order.assignedDriverId !== input.actor.userId) {
    throw new Error("Drivers can only report issues on their own assigned stops.");
  }

  const message = input.message.trim();

  if (!message) {
    throw new Error("Add a short exception note so dispatch knows what happened.");
  }

  const nextStatus = exceptionStatusForCode(input.code);

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        internalNotes: appendNote(order.internalNotes, `[Exception] ${exceptionLabel(input.code)}: ${message}`),
      },
    });

    await tx.note.create({
      data: {
        companyId: company.id,
        createdById: input.actor.userId ?? null,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        visibility: DbNoteVisibility.INTERNAL,
        body: `[Dispatch] Exception reported: ${exceptionLabel(input.code)} — ${message}`,
      },
    });

    await tx.notification.create({
      data: {
        companyId: company.id,
        orderId: order.id,
        triggeredByUserId: input.actor.userId ?? null,
        channel: DbNotificationChannel.EMAIL,
        templateKey: "dispatch-exception",
        recipient: input.actor.email ?? order.assignedDriver?.email ?? "dispatch@ops.local",
        status: DbNotificationStatus.QUEUED,
        subject: `Exception on ${order.orderNumber}`,
        bodyPreview: `${exceptionLabel(input.code)} • ${message}`,
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "dispatch.exception_reported",
      summary: `${order.orderNumber} flagged for ${exceptionLabel(input.code)}.`,
      metadataJson: {
        code: input.code,
        message,
      },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function resolvePrismaOrderException(input: OrderWorkspaceExceptionResolutionInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      invoice: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  const nextStatus =
    input.nextStatus === "ACTIVE_RENTAL"
      ? DbOrderStatus.ACTIVE_RENTAL
      : input.nextStatus === "PICKUP_REQUESTED"
        ? DbOrderStatus.PICKUP_REQUESTED
        : input.nextStatus === "COMPLETED"
          ? DbOrderStatus.COMPLETED
          : DbOrderStatus.SCHEDULED;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        internalNotes: appendNote(order.internalNotes, `[Dispatch] Exception resolved${input.message?.trim() ? `: ${input.message.trim()}` : "."}`),
      },
    });

    await tx.note.create({
      data: {
        companyId: company.id,
        createdById: input.actor.userId ?? null,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        visibility: DbNoteVisibility.INTERNAL,
        body: `[Dispatch] Exception resolved${input.message?.trim() ? `: ${input.message.trim()}` : "."}`,
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "dispatch.exception_resolved",
      summary: `${order.orderNumber} moved back to ${nextStatus.toLowerCase()}.`,
      metadataJson: {
        nextStatus,
        message: input.message?.trim() ?? null,
      },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function sendPrismaOrderReadinessChecklist(input: OrderWorkspaceChecklistInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      companyId: company.id,
    },
    include: {
      customer: true,
      invoice: true,
    },
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.note.create({
      data: {
        companyId: company.id,
        createdById: input.actor.userId ?? null,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        visibility: DbNoteVisibility.CUSTOMER,
        body: "[Customer] Delivery readiness checklist sent to customer.",
      },
    });

    await tx.notification.create({
      data: {
        companyId: company.id,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: order.invoice?.id ?? null,
        triggeredByUserId: input.actor.userId ?? null,
        channel: input.channel === "SMS" ? DbNotificationChannel.SMS : DbNotificationChannel.EMAIL,
        templateKey: "delivery-readiness-checklist",
        recipient: input.channel === "SMS" ? order.customer.phone ?? order.customer.email : order.customer.email,
        status: DbNotificationStatus.QUEUED,
        subject: `Delivery checklist for ${order.orderNumber}`,
        bodyPreview: "Gate access, driveway clearance, low-wire checks, and placement readiness.",
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actor.userId ?? null,
      actorEmail: input.actor.email ?? null,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "customer.readiness_checklist_sent",
      summary: `Delivery checklist queued for ${order.orderNumber}.`,
      metadataJson: {
        channel: input.channel ?? null,
      },
    });
  });

  return getPrismaOrderWorkspaceDetail(input.tenantSlug, input.orderId);
}

export async function applyPrismaDriverBookingUpdate(input: DriverBookingUpdateInput) {
  const { company } = await requirePrismaCompany(input.tenantSlug);
  const order = await prisma.order.findUnique({
    where: { id: input.bookingId },
    include: { assignedDriver: true, invoice: true },
  });

  if (!order || order.companyId !== company.id) {
    throw new Error("Assigned booking not found.");
  }

  if (input.actorRole === "DRIVER" && order.assignedDriverId !== input.actorUserId) {
    throw new Error("Drivers can only update their own assigned bookings.");
  }

  const nextStatus =
    input.status === "DELIVERED"
      ? DbOrderStatus.DELIVERED
      : input.status === "COMPLETED"
        ? DbOrderStatus.COMPLETED
        : input.status === "PICKUP_REQUESTED"
          ? DbOrderStatus.PICKUP_REQUESTED
          : DbOrderStatus.DISPATCHED;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        deliveredAt: nextStatus === DbOrderStatus.DELIVERED ? new Date() : order.deliveredAt,
        completedAt: nextStatus === DbOrderStatus.COMPLETED ? new Date() : order.completedAt,
        internalNotes: input.note?.trim() ? appendNote(order.internalNotes, input.note.trim()) : order.internalNotes,
      },
    });

    if (order.assetId) {
      const nextAssetStatus = assetStatusFromOrderStatus(nextStatus);

      if (nextAssetStatus) {
        await tx.dumpsterAsset.update({
          where: { id: order.assetId },
          data: {
            status: nextAssetStatus,
            jobsiteId: nextAssetStatus === DbAssetStatus.IN_YARD ? null : order.jobsiteId,
          },
        });
      }
    }

    await tx.routeStop.updateMany({
      where: { orderId: order.id },
      data: {
        stopStatus: nextStatus === DbOrderStatus.COMPLETED ? "COMPLETE" : nextStatus === DbOrderStatus.DELIVERED ? "ARRIVED" : "EN_ROUTE",
        completedAt: nextStatus === DbOrderStatus.COMPLETED ? new Date() : undefined,
        arrivedAt: nextStatus === DbOrderStatus.DELIVERED ? new Date() : undefined,
      },
    });

    await writeActivityLog(tx, {
      companyId: company.id,
      actorUserId: input.actorUserId,
      customerId: order.customerId,
      orderId: order.id,
      invoiceId: order.invoice?.id ?? null,
      action: "driver.status_updated",
      summary: `${order.orderNumber} updated to ${nextStatus.toLowerCase()} from the driver workflow.`,
      metadataJson: { status: nextStatus, note: input.note ?? null },
    });
  });

  const tenant = await getPrismaTenant(input.tenantSlug);
  const booking = tenant?.bookings.find((item) => item.id === input.bookingId);

  if (!booking) {
    throw new Error("Unable to refresh that booking.");
  }

  return booking;
}

export async function updatePrismaTenantAdminPassword(tenantSlug: string, email: string, nextPassword: string) {
  const { company } = await requirePrismaCompany(tenantSlug);
  const user = await prisma.user.findFirst({
    where: {
      companyId: company.id,
      email: normalizeEmail(email),
    },
  });

  if (!user) {
    throw new Error("The admin account for this reset link no longer exists.");
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashSecret(nextPassword),
    },
  });

  return {
    tenantSlug,
    email: updated.email,
  };
}
