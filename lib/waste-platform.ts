export type TenantFeatureKey =
  | "instantQuotes"
  | "onlinePayments"
  | "smsPlaceholders"
  | "swapRequests"
  | "rentalExtensions"
  | "customDomains"
  | "driverApp"
  | "quickbooksReady";

export type BookingStatus =
  | "NEW_REQUEST"
  | "QUOTED"
  | "SCHEDULED"
  | "DELIVERED"
  | "PICKUP_REQUESTED"
  | "COMPLETED"
  | "OVERDUE";

export type ContainerStatus =
  | "AVAILABLE"
  | "RESERVED"
  | "DELIVERED"
  | "PICKUP_REQUESTED"
  | "IN_YARD"
  | "MAINTENANCE";

export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "PAST_DUE";

export type StaffRole = "COMPANY_ADMIN" | "DISPATCHER" | "DRIVER" | "BILLING" | "OFFICE_STAFF";

export type WasteMaterial =
  | "Mixed debris"
  | "Concrete"
  | "Roofing"
  | "Cardboard"
  | "Clean fill"
  | "Construction"
  | "Household cleanout";

export type ServiceArea = {
  id: string;
  name: string;
  leadTime: string;
  distanceBand: "local" | "extended";
  tripSurcharge: number;
};

export type DumpsterSize = {
  id: string;
  label: string;
  cubicYards: number;
  tonAllowanceTons: number;
  dimensionsFeet: string;
  imagePath?: string;
  drivewayFit: string;
  pickupTruckLoads: string;
  basePrice: number;
  includedDays: number;
  extraDayFee: number;
  popular?: boolean;
  bestFor: string;
  useCases: string[];
  acceptedMaterials: WasteMaterial[];
};

export type StaffMember = {
  id: string;
  name: string;
  role: StaffRole;
  status: "ONLINE" | "OFF_SHIFT" | "ON_ROUTE";
  lastActive: string;
};

export type CustomerNotificationPreferences = {
  bookingEmails: boolean;
  smsUpdates: boolean;
  invoiceReminders: boolean;
};

export type CustomerRecord = {
  id: string;
  name: string;
  company?: string;
  email: string;
  phone: string;
  lifetimeValue: number;
  activeRentals: number;
  stripeCustomerId?: string;
  profilePhotoUrl?: string;
  notificationPreferences?: CustomerNotificationPreferences;
  jobsites?: string[];
};

export type ContainerRecord = {
  id: string;
  code: string;
  sizeId: string;
  status: ContainerStatus;
  yard: string;
  nextAvailable: string;
};

export type BookingRecord = {
  id: string;
  orderNumber: string;
  customerId: string;
  sizeId: string;
  serviceAreaId: string;
  status: BookingStatus;
  serviceAddress: string;
  dropoffDate: string;
  pickupDate: string;
  requestedAt: string;
  materialType: WasteMaterial;
  quoteTotal: number;
  invoiceStatus: InvoiceStatus;
  driverName?: string;
  notes?: string;
  propertyType?: string;
  serviceSpeed?: string;
  placement?: string;
  accessRequirements?: string[];
  permitNote?: string;
  sitePhotoLabel?: string;
  sitePhotoUrl?: string;
  requestMode?: "BOOKING" | "QUOTE";
};

export type InvoiceRecord = {
  id: string;
  bookingId: string;
  invoiceNumber: string;
  amount: number;
  status: InvoiceStatus;
  dueDate: string;
};

export type TenantRecord = {
  slug: string;
  workspaceState: "ACTIVE" | "INTERNAL_TEMPLATE";
  publiclyListed: boolean;
  companyName: string;
  shortName: string;
  heroTitle: string;
  heroSubtitle: string;
  servicePromise: string;
  website: string;
  contactEmail: string;
  phone: string;
  headquarters: string;
  logoText: string;
  brand: {
    primary: string;
    accent: string;
    surface: string;
    mutedSurface: string;
    highlight: string;
  };
  supportedDomains: string[];
  featureFlags: Record<TenantFeatureKey, boolean>;
  serviceAreas: ServiceArea[];
  dumpsterSizes: DumpsterSize[];
  staff: StaffMember[];
  customers: CustomerRecord[];
  containers: ContainerRecord[];
  bookings: BookingRecord[];
  invoices: InvoiceRecord[];
  monthlyBookings: Array<{ month: string; total: number }>;
  onboardingChecklist: string[];
  emailTemplates: Array<{ id: string; name: string; channel: "email" | "sms"; summary: string }>;
  serviceTerms: string[];
};

export type QuoteBreakdown = {
  baseRate: number;
  areaSurcharge: number;
  servicePremium: number;
  extraDays: number;
  extraDayFee: number;
  environmentalFee: number;
  total: number;
};

const tenants: TenantRecord[] = [
  {
    slug: "cr-waste",
    workspaceState: "ACTIVE",
    publiclyListed: true,
    companyName: "C&R Container Services",
    shortName: "C&R Waste",
    heroTitle: "Book roll-off dumpsters with dispatch-level clarity.",
    heroSubtitle:
      "Online booking, live rental tracking, and office-side controls tuned for Bethlehem, Allentown, Stroudsburg, and the wider Lehigh Valley.",
    servicePromise: "Same-day friendly dispatch with contractor-ready scheduling.",
    website: "https://crwaste.com/",
    contactEmail: "dispatch.cr@outlook.com",
    phone: "(610) 849-1775",
    headquarters: "1240 Win Dr, Bethlehem, PA 18017",
    logoText: "C&R",
    brand: {
      primary: "#f47b20",
      accent: "#163a2f",
      surface: "#fff7ed",
      mutedSurface: "#edf7ef",
      highlight: "#4cb36b",
    },
    supportedDomains: ["portal.crwaste.com", "book.crwaste.com"],
    featureFlags: {
      instantQuotes: true,
      onlinePayments: true,
      smsPlaceholders: true,
      swapRequests: true,
      rentalExtensions: true,
      customDomains: true,
      driverApp: false,
      quickbooksReady: false,
    },
    serviceAreas: [
      { id: "bethlehem", name: "Bethlehem", leadTime: "2 hour dispatch window", distanceBand: "local", tripSurcharge: 0 },
      { id: "allentown", name: "Allentown", leadTime: "Half-day scheduling", distanceBand: "local", tripSurcharge: 20 },
      { id: "easton", name: "Easton", leadTime: "Half-day scheduling", distanceBand: "local", tripSurcharge: 22 },
      { id: "stroudsburg", name: "Stroudsburg / Poconos", leadTime: "Next available route", distanceBand: "extended", tripSurcharge: 55 },
    ],
    dumpsterSizes: [
      {
        id: "ten-yard",
        label: "10 Yard",
        cubicYards: 10,
        tonAllowanceTons: 2,
        dimensionsFeet: "12' L x 8' W x 4' H",
        imagePath: "/brand/cr-dumpster-10.png",
        drivewayFit: "Fits most standard driveways",
        pickupTruckLoads: "3-4 pickup loads",
        basePrice: 395,
        includedDays: 7,
        extraDayFee: 25,
        bestFor: "Concrete, dirt, and smaller renovation jobs",
        useCases: ["Bathroom remodel", "Small roofing patch", "Concrete or dirt cleanup"],
        acceptedMaterials: ["Concrete", "Clean fill", "Mixed debris"],
      },
      {
        id: "fifteen-yard",
        label: "15 Yard",
        cubicYards: 15,
        tonAllowanceTons: 3,
        dimensionsFeet: "14' L x 8' W x 4.5' H",
        imagePath: "/brand/cr-dumpster-15.png",
        drivewayFit: "Comfortable fit for most residential drives",
        pickupTruckLoads: "4-5 pickup loads",
        basePrice: 455,
        includedDays: 7,
        extraDayFee: 30,
        popular: true,
        bestFor: "Roofing, garage cleanouts, and kitchen remodels",
        useCases: ["Shingle tear-off", "Garage cleanout", "Kitchen renovation debris"],
        acceptedMaterials: ["Roofing", "Mixed debris", "Household cleanout", "Construction"],
      },
      {
        id: "twenty-yard",
        label: "20 Yard",
        cubicYards: 20,
        tonAllowanceTons: 4,
        dimensionsFeet: "16' L x 8' W x 4.5' H",
        imagePath: "/brand/cr-dumpster-20.png",
        drivewayFit: "Needs a longer driveway or job-site pad",
        pickupTruckLoads: "6-8 pickup loads",
        basePrice: 525,
        includedDays: 7,
        extraDayFee: 35,
        bestFor: "Whole-home cleanouts and active job sites",
        useCases: ["Basement cleanout", "Deck removal", "Mid-size contractor jobs"],
        acceptedMaterials: ["Construction", "Household cleanout", "Mixed debris", "Cardboard"],
      },
      {
        id: "forty-yard",
        label: "40 Yard",
        cubicYards: 40,
        tonAllowanceTons: 6,
        dimensionsFeet: "23' L x 8' W x 7' H",
        imagePath: "/brand/cr-dumpster-40.png",
        drivewayFit: "Best for large jobsites, commercial pads, and high-volume cleanouts",
        pickupTruckLoads: "12-16 pickup loads",
        basePrice: 745,
        includedDays: 10,
        extraDayFee: 55,
        bestFor: "Large demolition, commercial renovation, and major property cleanouts",
        useCases: ["Commercial buildout", "Warehouse cleanup", "Major demolition"],
        acceptedMaterials: ["Construction", "Cardboard", "Mixed debris"],
      },
    ],
    staff: [
      { id: "staff-cr-1", name: "Dan Rivera", role: "COMPANY_ADMIN", status: "ONLINE", lastActive: "2 min ago" },
      { id: "staff-cr-2", name: "Javier Ortiz", role: "DISPATCHER", status: "ONLINE", lastActive: "Just now" },
      { id: "staff-cr-3", name: "Mia Thomas", role: "OFFICE_STAFF", status: "OFF_SHIFT", lastActive: "1 hr ago" },
      { id: "staff-cr-4", name: "Corey Neal", role: "DRIVER", status: "ON_ROUTE", lastActive: "On delivery" },
    ],
    customers: [
      {
        id: "cust-cr-1",
        name: "Paul Zimmerman",
        email: "paul@example.com",
        phone: "(484) 555-0172",
        lifetimeValue: 2280,
        activeRentals: 1,
      },
      {
        id: "cust-cr-2",
        name: "Gen Construction Group",
        company: "Gen Construction Group",
        email: "ops@genbuild.com",
        phone: "(610) 555-0135",
        lifetimeValue: 8340,
        activeRentals: 2,
      },
      {
        id: "cust-cr-3",
        name: "Lehigh Roll-Off Logistics",
        company: "Lehigh Roll-Off Logistics",
        email: "dispatch@lehighwaste.com",
        phone: "(484) 555-0199",
        lifetimeValue: 12450,
        activeRentals: 3,
      },
      {
        id: "cust-cr-4",
        name: "Nina Polk",
        email: "nina.polk@example.com",
        phone: "(610) 555-0147",
        lifetimeValue: 930,
        activeRentals: 0,
      },
    ],
    containers: [
      { id: "cont-cr-1", code: "CR-101", sizeId: "fifteen-yard", status: "DELIVERED", yard: "Bethlehem Yard", nextAvailable: "2026-04-05" },
      { id: "cont-cr-2", code: "CR-118", sizeId: "twenty-yard", status: "AVAILABLE", yard: "Bethlehem Yard", nextAvailable: "Available now" },
      { id: "cont-cr-3", code: "CR-129", sizeId: "forty-yard", status: "RESERVED", yard: "Bethlehem Yard", nextAvailable: "2026-04-04" },
      { id: "cont-cr-4", code: "CR-141", sizeId: "ten-yard", status: "MAINTENANCE", yard: "Service Bay", nextAvailable: "2026-04-07" },
      { id: "cont-cr-5", code: "CR-154", sizeId: "twenty-yard", status: "PICKUP_REQUESTED", yard: "Easton Route", nextAvailable: "Awaiting pickup" },
    ],
    bookings: [
      {
        id: "book-cr-1",
        orderNumber: "CR-24051",
        customerId: "cust-cr-2",
        sizeId: "twenty-yard",
        serviceAreaId: "bethlehem",
        status: "DELIVERED",
        serviceAddress: "18 Broad Street, Bethlehem, PA",
        dropoffDate: "2026-04-02",
        pickupDate: "2026-04-06",
        requestedAt: "2026-03-31T09:10:00.000Z",
        materialType: "Construction",
        quoteTotal: 570,
        invoiceStatus: "SENT",
        driverName: "Corey Neal",
        notes: "Call foreman before arrival. Alley placement.",
        sitePhotoLabel: "rear-yard-access.jpg",
      },
      {
        id: "book-cr-2",
        orderNumber: "CR-24052",
        customerId: "cust-cr-1",
        sizeId: "fifteen-yard",
        serviceAreaId: "allentown",
        status: "PICKUP_REQUESTED",
        serviceAddress: "401 Cedar Crest Blvd, Allentown, PA",
        dropoffDate: "2026-03-29",
        pickupDate: "2026-04-03",
        requestedAt: "2026-03-27T14:45:00.000Z",
        materialType: "Roofing",
        quoteTotal: 510,
        invoiceStatus: "PAID",
        notes: "Leave clear path for shingles.",
      },
      {
        id: "book-cr-3",
        orderNumber: "CR-24053",
        customerId: "cust-cr-4",
        sizeId: "ten-yard",
        serviceAreaId: "bethlehem",
        status: "NEW_REQUEST",
        serviceAddress: "77 Willow Park Rd, Bethlehem, PA",
        dropoffDate: "2026-04-05",
        pickupDate: "2026-04-10",
        requestedAt: "2026-04-03T08:12:00.000Z",
        materialType: "Household cleanout",
        quoteTotal: 420,
        invoiceStatus: "DRAFT",
      },
      {
        id: "book-cr-4",
        orderNumber: "CR-24047",
        customerId: "cust-cr-3",
        sizeId: "forty-yard",
        serviceAreaId: "stroudsburg",
        status: "OVERDUE",
        serviceAddress: "210 Main Street, Stroudsburg, PA",
        dropoffDate: "2026-03-20",
        pickupDate: "2026-03-30",
        requestedAt: "2026-03-18T11:22:00.000Z",
        materialType: "Construction",
        quoteTotal: 845,
        invoiceStatus: "PAST_DUE",
        notes: "Extension already approved twice.",
      },
    ],
    invoices: [
      { id: "inv-cr-1", bookingId: "book-cr-1", invoiceNumber: "INV-CR-24051", amount: 570, status: "SENT", dueDate: "2026-04-08" },
      { id: "inv-cr-2", bookingId: "book-cr-2", invoiceNumber: "INV-CR-24052", amount: 510, status: "PAID", dueDate: "2026-04-03" },
      { id: "inv-cr-3", bookingId: "book-cr-3", invoiceNumber: "INV-CR-24053", amount: 420, status: "DRAFT", dueDate: "2026-04-10" },
      { id: "inv-cr-4", bookingId: "book-cr-4", invoiceNumber: "INV-CR-24047", amount: 845, status: "PAST_DUE", dueDate: "2026-03-31" },
    ],
    monthlyBookings: [
      { month: "Nov", total: 24 },
      { month: "Dec", total: 29 },
      { month: "Jan", total: 31 },
      { month: "Feb", total: 26 },
      { month: "Mar", total: 34 },
      { month: "Apr", total: 18 },
    ],
    onboardingChecklist: [
      "Create tenant record and assign plan",
      "Upload logo, primary color, and service terms",
      "Enter service areas and local trip surcharges",
      "Add dumpster sizes, included days, and extra-day fees",
      "Invite office staff and dispatcher logins",
      "Import first 50 customers and publish branded domain",
    ],
    emailTemplates: [
      { id: "tmpl-cr-1", name: "Booking confirmed", channel: "email", summary: "Sent after quote approval with delivery window and preparation checklist." },
      { id: "tmpl-cr-2", name: "Pickup requested", channel: "sms", summary: "Placeholder SMS for same-day pickup acknowledgment." },
      { id: "tmpl-cr-3", name: "Invoice due reminder", channel: "email", summary: "Pre-due reminder with a secure portal payment link." },
    ],
    serviceTerms: [
      "Materials restricted by local landfill rules are blocked at booking time.",
      "Weight overages are billed after haul ticket confirmation.",
      "Driveway protection and clear placement access are customer responsibilities.",
    ],
  },
  {
    slug: "summit-site",
    workspaceState: "INTERNAL_TEMPLATE",
    publiclyListed: false,
    companyName: "Summit Site Services",
    shortName: "Summit",
    heroTitle: "Reusable tenant shell for regional hauling brands.",
    heroSubtitle:
      "Branding, service zones, pricing, staff, and inventory can all shift without forking the product.",
    servicePromise: "Blue-collar operations with polished digital booking.",
    website: "https://summitsiteservices.example.com",
    contactEmail: "ops@summitsite.example.com",
    phone: "(303) 555-0188",
    headquarters: "4100 Morrison Rd, Denver, CO",
    logoText: "SUMMIT",
    brand: {
      primary: "#0d7f7a",
      accent: "#102033",
      surface: "#effcfa",
      mutedSurface: "#edf2f8",
      highlight: "#7dd3fc",
    },
    supportedDomains: ["portal.summitsite.example.com"],
    featureFlags: {
      instantQuotes: true,
      onlinePayments: false,
      smsPlaceholders: true,
      swapRequests: true,
      rentalExtensions: false,
      customDomains: true,
      driverApp: false,
      quickbooksReady: true,
    },
    serviceAreas: [
      { id: "denver", name: "Denver Core", leadTime: "2 hour dispatch window", distanceBand: "local", tripSurcharge: 0 },
      { id: "aurora", name: "Aurora", leadTime: "Next route block", distanceBand: "local", tripSurcharge: 18 },
      { id: "golden", name: "Golden / West corridor", leadTime: "Next route block", distanceBand: "extended", tripSurcharge: 34 },
    ],
    dumpsterSizes: [
      {
        id: "summit-12",
        label: "12 Yard",
        cubicYards: 12,
        tonAllowanceTons: 2,
        dimensionsFeet: "12' L x 8' W x 4.25' H",
        drivewayFit: "Works on most standard driveways",
        pickupTruckLoads: "4 pickup loads",
        basePrice: 379,
        includedDays: 5,
        extraDayFee: 22,
        bestFor: "Garage cleanups and light remodeling",
        useCases: ["Attic cleanup", "Light remodel", "Small moving purge"],
        acceptedMaterials: ["Household cleanout", "Cardboard", "Mixed debris"],
      },
      {
        id: "summit-20",
        label: "20 Yard",
        cubicYards: 20,
        tonAllowanceTons: 4,
        dimensionsFeet: "16' L x 8' W x 4.5' H",
        drivewayFit: "Better on extended drives or job sites",
        pickupTruckLoads: "6-8 pickup loads",
        basePrice: 499,
        includedDays: 7,
        extraDayFee: 28,
        popular: true,
        bestFor: "Contractor standard size for residential construction",
        useCases: ["Roof tear-off", "Siding job", "General contractor cleanup"],
        acceptedMaterials: ["Construction", "Roofing", "Mixed debris"],
      },
      {
        id: "summit-40",
        label: "40 Yard",
        cubicYards: 40,
        tonAllowanceTons: 6,
        dimensionsFeet: "22' L x 8' W x 8' H",
        drivewayFit: "Commercial placement only in most cases",
        pickupTruckLoads: "12-16 pickup loads",
        basePrice: 749,
        includedDays: 10,
        extraDayFee: 48,
        bestFor: "Large commercial jobs and long debris runs",
        useCases: ["Major demolition", "Large commercial gut", "Warehouse cleanup"],
        acceptedMaterials: ["Construction", "Cardboard", "Mixed debris"],
      },
    ],
    staff: [
      { id: "staff-ss-1", name: "Riley Shaw", role: "COMPANY_ADMIN", status: "ONLINE", lastActive: "7 min ago" },
      { id: "staff-ss-2", name: "Chris Lane", role: "DISPATCHER", status: "ONLINE", lastActive: "Just now" },
      { id: "staff-ss-3", name: "Mason Lee", role: "DRIVER", status: "ON_ROUTE", lastActive: "On delivery" },
    ],
    customers: [
      {
        id: "cust-ss-1",
        name: "Mile High Interiors",
        company: "Mile High Interiors",
        email: "super@mhi.example.com",
        phone: "(303) 555-0102",
        lifetimeValue: 11980,
        activeRentals: 2,
      },
      {
        id: "cust-ss-2",
        name: "Tara Quinn",
        email: "tara.quinn@example.com",
        phone: "(720) 555-0108",
        lifetimeValue: 1440,
        activeRentals: 1,
      },
    ],
    containers: [
      { id: "cont-ss-1", code: "SS-220", sizeId: "summit-20", status: "AVAILABLE", yard: "Denver Yard", nextAvailable: "Available now" },
      { id: "cont-ss-2", code: "SS-246", sizeId: "summit-40", status: "DELIVERED", yard: "Aurora Route", nextAvailable: "2026-04-08" },
      { id: "cont-ss-3", code: "SS-261", sizeId: "summit-12", status: "IN_YARD", yard: "Denver Yard", nextAvailable: "Ready for cleaning" },
    ],
    bookings: [
      {
        id: "book-ss-1",
        orderNumber: "SS-31018",
        customerId: "cust-ss-1",
        sizeId: "summit-40",
        serviceAreaId: "aurora",
        status: "SCHEDULED",
        serviceAddress: "1888 Havana Street, Aurora, CO",
        dropoffDate: "2026-04-04",
        pickupDate: "2026-04-11",
        requestedAt: "2026-04-02T16:05:00.000Z",
        materialType: "Construction",
        quoteTotal: 811,
        invoiceStatus: "SENT",
      },
      {
        id: "book-ss-2",
        orderNumber: "SS-31011",
        customerId: "cust-ss-2",
        sizeId: "summit-12",
        serviceAreaId: "denver",
        status: "DELIVERED",
        serviceAddress: "1020 W 35th Ave, Denver, CO",
        dropoffDate: "2026-04-01",
        pickupDate: "2026-04-05",
        requestedAt: "2026-03-30T10:20:00.000Z",
        materialType: "Household cleanout",
        quoteTotal: 409,
        invoiceStatus: "DRAFT",
      },
    ],
    invoices: [
      { id: "inv-ss-1", bookingId: "book-ss-1", invoiceNumber: "INV-SS-31018", amount: 811, status: "SENT", dueDate: "2026-04-12" },
      { id: "inv-ss-2", bookingId: "book-ss-2", invoiceNumber: "INV-SS-31011", amount: 409, status: "DRAFT", dueDate: "2026-04-07" },
    ],
    monthlyBookings: [
      { month: "Nov", total: 18 },
      { month: "Dec", total: 17 },
      { month: "Jan", total: 20 },
      { month: "Feb", total: 24 },
      { month: "Mar", total: 28 },
      { month: "Apr", total: 11 },
    ],
    onboardingChecklist: [
      "Clone tenant starter",
      "Map pricing rules to local transfer station economics",
      "Set route zones and office users",
      "Connect invoices and accounting export",
    ],
    emailTemplates: [
      { id: "tmpl-ss-1", name: "Quote request received", channel: "email", summary: "Acknowledges requests when instant pricing is disabled for special materials." },
      { id: "tmpl-ss-2", name: "Swap-out ready", channel: "sms", summary: "Dispatcher placeholder for same-site exchange confirmation." },
    ],
    serviceTerms: [
      "Rental extensions require dispatcher approval for route planning.",
      "Concrete and heavy loads are priced separately by tonnage.",
    ],
  },
];

export function getSeedTenants() {
  return structuredClone(tenants);
}

export function listTenants() {
  return tenants;
}

export function listPublicTenants() {
  return tenants.filter((tenant) => tenant.publiclyListed);
}

export function listInternalTemplates() {
  return tenants.filter((tenant) => tenant.workspaceState === "INTERNAL_TEMPLATE");
}

export function getTenant(slug: string) {
  return tenants.find((tenant) => tenant.slug === slug);
}

export function getDefaultTenant() {
  return listPublicTenants()[0] ?? tenants[0];
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function estimateQuote(
  tenant: TenantRecord,
  sizeId: string,
  serviceAreaId: string,
  dropoffDate: string,
  pickupDate: string,
  serviceSpeed = "Next route",
): QuoteBreakdown {
  const size = tenant.dumpsterSizes.find((item) => item.id === sizeId) ?? tenant.dumpsterSizes[0];
  const area = tenant.serviceAreas.find((item) => item.id === serviceAreaId) ?? tenant.serviceAreas[0];
  const environmentalFee = 25;
  const servicePremium = serviceSpeed === "Same day" ? 95 : serviceSpeed === "Priority" ? 45 : 0;
  const pickup = new Date(pickupDate);
  const dropoff = new Date(dropoffDate);
  const diffDays = Math.max(1, Math.ceil((pickup.getTime() - dropoff.getTime()) / 86_400_000));
  const extraDays = Math.max(0, diffDays - size.includedDays);
  const extraDayFee = extraDays * size.extraDayFee;
  const total = size.basePrice + area.tripSurcharge + servicePremium + extraDayFee + environmentalFee;

  return {
    baseRate: size.basePrice,
    areaSurcharge: area.tripSurcharge,
    servicePremium,
    extraDays,
    extraDayFee,
    environmentalFee,
    total,
  };
}

function rangesOverlap(startA: string, endA: string, startB: string, endB: string) {
  return new Date(startA).getTime() <= new Date(endB).getTime() && new Date(startB).getTime() <= new Date(endA).getTime();
}

export function getAvailabilitySnapshot(
  tenant: TenantRecord,
  sizeId: string,
  dropoffDate: string,
  pickupDate: string,
  ignoreBookingId?: string,
) {
  const totalContainers = tenant.containers.filter((container) => container.sizeId === sizeId && container.status !== "MAINTENANCE").length;
  const blockingStatuses = new Set<BookingStatus>(["NEW_REQUEST", "SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"]);
  const overlappingBookings = tenant.bookings.filter(
    (booking) =>
      booking.sizeId === sizeId &&
      booking.id !== ignoreBookingId &&
      blockingStatuses.has(booking.status) &&
      rangesOverlap(dropoffDate, pickupDate, booking.dropoffDate, booking.pickupDate),
  );

  return {
    totalContainers,
    overlappingBookings: overlappingBookings.length,
    remainingContainers: Math.max(0, totalContainers - overlappingBookings.length),
    isAvailable: totalContainers > overlappingBookings.length,
  };
}

export function getDashboardSnapshot(tenant: TenantRecord) {
  const activeBookings = tenant.bookings.filter((booking) =>
    ["SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "OVERDUE"].includes(booking.status),
  );
  const overdue = tenant.bookings.filter((booking) => booking.status === "OVERDUE");
  const unpaidInvoices = tenant.invoices.filter((invoice) => invoice.status !== "PAID");
  const availableContainers = tenant.containers.filter((container) => container.status === "AVAILABLE");
  const revenue = tenant.invoices.filter((invoice) => invoice.status === "PAID").reduce((sum, invoice) => sum + invoice.amount, 0);

  return {
    metrics: [
      { label: "New booking requests", value: String(tenant.bookings.filter((booking) => booking.status === "NEW_REQUEST").length) },
      { label: "Active rentals", value: String(activeBookings.length) },
      { label: "Upcoming pickups", value: String(tenant.bookings.filter((booking) => booking.status === "PICKUP_REQUESTED").length) },
      { label: "Unpaid invoices", value: String(unpaidInvoices.length) },
    ],
    overdueCount: overdue.length,
    revenue,
    availableContainers: availableContainers.length,
  };
}

export function getRevenueBySize(tenant: TenantRecord) {
  return tenant.dumpsterSizes.map((size) => {
    const total = tenant.bookings
      .filter((booking) => booking.sizeId === size.id)
      .reduce((sum, booking) => sum + booking.quoteTotal, 0);

    return { label: size.label, total };
  });
}

export function getTopCustomers(tenant: TenantRecord) {
  return [...tenant.customers].sort((left, right) => right.lifetimeValue - left.lifetimeValue).slice(0, 4);
}

export function getPortalSnapshot(tenant: TenantRecord, customerId: string) {
  const customer = tenant.customers.find((item) => item.id === customerId);

  if (!customer) {
    return null;
  }

  const bookings = tenant.bookings.filter((booking) => booking.customerId === customer.id);
  const invoices = tenant.invoices.filter((invoice) => bookings.some((booking) => booking.id === invoice.bookingId));

  return {
    customer,
    bookings,
    invoices,
  };
}

export function sizeLabelFor(tenant: TenantRecord, sizeId: string) {
  return tenant.dumpsterSizes.find((size) => size.id === sizeId)?.label ?? sizeId;
}

export function serviceAreaLabelFor(tenant: TenantRecord, serviceAreaId: string) {
  return tenant.serviceAreas.find((area) => area.id === serviceAreaId)?.name ?? serviceAreaId;
}
