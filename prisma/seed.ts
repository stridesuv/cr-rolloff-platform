import { randomBytes, scryptSync } from "node:crypto";
import {
  AgreementStatus,
  AssetStatus,
  CustomerType,
  InvoiceStatus,
  MaintenanceStatus,
  NoteVisibility,
  NotificationChannel,
  NotificationStatus,
  OrderStatus,
  PaymentMethodType,
  PaymentStatus,
  PermitStatus,
  PhotoKind,
  PricingRuleType,
  PrismaClient,
  RouteStatus,
  ServiceType,
  StopStatus,
  SupportThreadStatus,
  UserStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

function hashSecret(value: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(value, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const DEFAULT_ADMIN_PASSWORD = process.env.CR_WASTE_ADMIN_PASSWORD ?? "ContainerOps2026!";

async function resetCompany(slug: string) {
  const existing = await prisma.company.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (!existing) {
    return;
  }

  const companyId = existing.id;

  await prisma.supportMessage.deleteMany({ where: { companyId } });
  await prisma.supportThread.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.maintenanceLog.deleteMany({ where: { companyId } });
  await prisma.agreement.deleteMany({ where: { companyId } });
  await prisma.permit.deleteMany({ where: { companyId } });
  await prisma.notification.deleteMany({ where: { companyId } });
  await prisma.note.deleteMany({ where: { companyId } });
  await prisma.photo.deleteMany({ where: { companyId } });
  await prisma.weightTicket.deleteMany({ where: { companyId } });
  await prisma.payment.deleteMany({ where: { companyId } });
  await prisma.paymentMethod.deleteMany({ where: { companyId } });
  await prisma.invoice.deleteMany({ where: { companyId } });
  await prisma.dispatchAssignment.deleteMany({ where: { companyId } });
  await prisma.routeStop.deleteMany({ where: { route: { companyId } } });
  await prisma.route.deleteMany({ where: { companyId } });
  await prisma.order.deleteMany({ where: { companyId } });
  await prisma.quote.deleteMany({ where: { companyId } });
  await prisma.assetLocationHistory.deleteMany({ where: { companyId } });
  await prisma.abandonedCart.deleteMany({ where: { companyId } });
  await prisma.dumpsterAsset.deleteMany({ where: { companyId } });
  await prisma.dumpsterSize.deleteMany({ where: { companyId } });
  await prisma.pricingRule.deleteMany({ where: { companyId } });
  await prisma.serviceZone.deleteMany({ where: { companyId } });
  await prisma.permit.deleteMany({ where: { companyId } });
  await prisma.jobsite.deleteMany({ where: { companyId } });
  await prisma.customer.deleteMany({ where: { companyId } });
  await prisma.driverProfile.deleteMany({ where: { companyId } });
  await prisma.truck.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.role.deleteMany({ where: { companyId } });
  await prisma.yard.deleteMany({ where: { companyId } });
  await prisma.branch.deleteMany({ where: { companyId } });
  await prisma.contractorAccount.deleteMany({ where: { companyId } });
  await prisma.company.delete({ where: { id: companyId } });
}

async function main() {
  const slug = "cr-waste";
  await resetCompany(slug);

  const company = await prisma.company.create({
    data: {
      slug,
      name: "C&R Container Services",
      legalName: "C&R Container Services LLC",
      supportEmail: "dispatch.cr@outlook.com",
      supportPhone: "(610) 849-1775",
      website: "https://crwaste.com",
      timezone: "America/New_York",
      currency: "USD",
    },
  });

  const branch = await prisma.branch.create({
    data: {
      companyId: company.id,
      name: "Lehigh Valley Branch",
      code: "LV",
      phone: "(610) 555-0180",
      email: "ops@crcontainer.com",
      addressLine1: "245 Industrial Way",
      city: "Bethlehem",
      region: "PA",
      postalCode: "18017",
    },
  });

  const yard = await prisma.yard.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      name: "Main Yard",
      code: "YARD-01",
      addressLine1: "245 Industrial Way",
      city: "Bethlehem",
      region: "PA",
      postalCode: "18017",
    },
  });

  const [adminRole, dispatcherRole, officeStaffRole, driverRole, contractorRole, customerRole] = await Promise.all([
    prisma.role.create({
      data: {
        companyId: company.id,
        key: "admin_owner",
        label: "Admin / Owner",
        permissionsJson: ["orders:*", "billing:*", "assets:*", "reports:*", "settings:*"],
      },
    }),
    prisma.role.create({
      data: {
        companyId: company.id,
        key: "dispatcher",
        label: "Dispatcher",
        permissionsJson: ["orders:read", "dispatch:write", "assets:read", "customers:read"],
      },
    }),
    prisma.role.create({
      data: {
        companyId: company.id,
        key: "office_staff",
        label: "Office Staff",
        permissionsJson: ["orders:read", "customers:read", "invoices:read", "portal:assist"],
      },
    }),
    prisma.role.create({
      data: {
        companyId: company.id,
        key: "driver",
        label: "Driver",
        permissionsJson: ["route:read", "stops:update", "photos:create", "tickets:create"],
      },
    }),
    prisma.role.create({
      data: {
        companyId: company.id,
        key: "contractor_manager",
        label: "Contractor Account Manager",
        permissionsJson: ["jobsites:read", "orders:read", "orders:create", "payments:read"],
      },
    }),
    prisma.role.create({
      data: {
        companyId: company.id,
        key: "customer_portal",
        label: "Customer",
        permissionsJson: ["portal:read", "pickup:request", "extension:request", "invoice:pay"],
      },
    }),
  ]);

  const owner = await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      roleId: adminRole.id,
      email: "owner@crwaste.com",
      passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
      firstName: "Chris",
      lastName: "Ramos",
      phone: "(610) 555-0101",
      status: UserStatus.ACTIVE,
    },
  });

  const dispatcher = await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      roleId: dispatcherRole.id,
      email: "dispatch.cr@outlook.com",
      passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
      firstName: "Morgan",
      lastName: "Lee",
      phone: "(610) 555-0102",
      status: UserStatus.ACTIVE,
    },
  });

  const driverUser = await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      roleId: driverRole.id,
      email: "driver1@crwaste.com",
      passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
      firstName: "Andre",
      lastName: "Brooks",
      phone: "(610) 555-0103",
      status: UserStatus.ACTIVE,
    },
  });

  await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      roleId: officeStaffRole.id,
      email: "office@crwaste.com",
      passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
      firstName: "Mia",
      lastName: "Thomas",
      phone: "(610) 555-0104",
      status: UserStatus.ACTIVE,
    },
  });

  await prisma.driverProfile.create({
    data: {
      companyId: company.id,
      userId: driverUser.id,
      licenseNumber: "PA-CDL-44719",
      notes: "Primary hook-lift driver for the Bethlehem yard.",
    },
  });

  const contractorAccount = await prisma.contractorAccount.create({
    data: {
      companyId: company.id,
      name: "Keystone Build Group",
      billingEmail: "ap@keystonebuild.com",
      phone: "(610) 555-0188",
      paymentTermsDays: 30,
      customPricingEnabled: true,
      portalEnabled: true,
    },
  });

  const contractorManager = await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      contractorAccountId: contractorAccount.id,
      roleId: contractorRole.id,
      email: "pm@keystonebuild.com",
      passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
      firstName: "Ava",
      lastName: "Carter",
      phone: "(610) 555-0190",
      status: UserStatus.ACTIVE,
    },
  });

  const homeownerPortalUser = await prisma.user.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      roleId: customerRole.id,
      email: "julia.parker@example.com",
      passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
      firstName: "Julia",
      lastName: "Parker",
      phone: "(610) 555-0140",
      status: UserStatus.ACTIVE,
    },
  });

  const homeowner = await prisma.customer.create({
    data: {
      companyId: company.id,
      portalUserId: homeownerPortalUser.id,
      customerType: CustomerType.HOMEOWNER,
      firstName: "Julia",
      lastName: "Parker",
      email: "julia.parker@example.com",
      phone: "(610) 555-0140",
      textOptIn: true,
    },
  });

  const contractorCustomer = await prisma.customer.create({
    data: {
      companyId: company.id,
      contractorAccountId: contractorAccount.id,
      customerType: CustomerType.CONTRACTOR,
      firstName: "Ava",
      lastName: "Carter",
      companyName: "Keystone Build Group",
      email: "pm@keystonebuild.com",
      phone: "(610) 555-0190",
      textOptIn: true,
    },
  });

  const [zoneCore, zoneExtended] = await Promise.all([
    prisma.serviceZone.create({
      data: {
        companyId: company.id,
        branchId: branch.id,
        name: "Core Lehigh",
        code: "CORE",
        postalCodes: ["18017", "18018", "18102"],
        baseTripFee: 0,
        distanceRatePerMile: 3.5,
        fuelSurcharge: 18,
        sameDayPremium: 95,
        nextDayPremium: 35,
        permitGuidance: "Street placements in Bethlehem may require a borough permit.",
      },
    }),
    prisma.serviceZone.create({
      data: {
        companyId: company.id,
        branchId: branch.id,
        name: "Extended Radius",
        code: "EXT",
        postalCodes: ["18064", "18951", "19464"],
        baseTripFee: 45,
        distanceRatePerMile: 4.75,
        fuelSurcharge: 24,
        sameDayPremium: 125,
        nextDayPremium: 55,
        permitGuidance: "Confirm township right-of-way permit rules before promising curb placement.",
      },
    }),
  ]);

  const [size10, size15, size20, size40] = await Promise.all([
    prisma.dumpsterSize.create({
      data: {
        companyId: company.id,
        code: "10YD",
        label: "10 Yard",
        cubicYards: 10,
        dimensions: "12' L x 8' W x 4' H",
        includedDays: 7,
        includedTonnage: 2,
        basePrice: 395,
        extensionFeePerDay: 25,
        overageFeePerTon: 145,
      },
    }),
    prisma.dumpsterSize.create({
      data: {
        companyId: company.id,
        code: "15YD",
        label: "15 Yard",
        cubicYards: 15,
        dimensions: "14' L x 8' W x 4.5' H",
        includedDays: 7,
        includedTonnage: 3,
        basePrice: 455,
        extensionFeePerDay: 30,
        overageFeePerTon: 145,
      },
    }),
    prisma.dumpsterSize.create({
      data: {
        companyId: company.id,
        code: "20YD",
        label: "20 Yard",
        cubicYards: 20,
        dimensions: "16' L x 8' W x 4.5' H",
        includedDays: 7,
        includedTonnage: 4,
        basePrice: 525,
        extensionFeePerDay: 35,
        overageFeePerTon: 145,
      },
    }),
    prisma.dumpsterSize.create({
      data: {
        companyId: company.id,
        code: "40YD",
        label: "40 Yard",
        cubicYards: 40,
        dimensions: "23' L x 8' W x 7' H",
        includedDays: 10,
        includedTonnage: 6,
        basePrice: 745,
        extensionFeePerDay: 55,
        overageFeePerTon: 165,
      },
    }),
  ]);

  await prisma.pricingRule.createMany({
    data: [
      {
        companyId: company.id,
        serviceZoneId: zoneCore.id,
        dumpsterSizeId: size20.id,
        ruleType: PricingRuleType.BASE_PRICE,
        name: "20 yard core zone base",
        priority: 10,
        configJson: { amount: 525 },
      },
      {
        companyId: company.id,
        serviceZoneId: zoneExtended.id,
        ruleType: PricingRuleType.ZONE_SURCHARGE,
        name: "Extended zone trip charge",
        priority: 20,
        configJson: { amount: 45 },
      },
      {
        companyId: company.id,
        contractorAccountId: contractorAccount.id,
        dumpsterSizeId: size15.id,
        ruleType: PricingRuleType.CONTRACTOR_OVERRIDE,
        name: "Keystone preferred 15 yard rate",
        priority: 5,
        configJson: { amount: 425 },
      },
      {
        companyId: company.id,
        ruleType: PricingRuleType.RUSH_FEE,
        name: "Same-day premium",
        priority: 30,
        configJson: { sameDay: 95, nextDay: 35 },
      },
    ],
  });

  const [homeJobsite, contractorJobsite] = await Promise.all([
    prisma.jobsite.create({
      data: {
        companyId: company.id,
        branchId: branch.id,
        customerId: homeowner.id,
        serviceZoneId: zoneCore.id,
        nickname: "Parker Driveway",
        addressLine1: "84 Evergreen Terrace",
        city: "Bethlehem",
        region: "PA",
        postalCode: "18017",
        placementInstructions: "Driver should back container to the left side of the driveway near the garage.",
        gateCode: "None",
        lowWires: false,
        blockedAccess: false,
        softGround: false,
        permitNeeded: false,
      },
    }),
    prisma.jobsite.create({
      data: {
        companyId: company.id,
        branchId: branch.id,
        customerId: contractorCustomer.id,
        contractorAccountId: contractorAccount.id,
        serviceZoneId: zoneExtended.id,
        nickname: "Warehouse Renovation",
        addressLine1: "1125 Commerce Park",
        city: "Quakertown",
        region: "PA",
        postalCode: "18951",
        placementInstructions: "Stage along the east loading dock. Keep fire lane clear.",
        gateCode: "3821",
        lowWires: true,
        blockedAccess: false,
        softGround: false,
        permitNeeded: true,
      },
    }),
  ]);

  const [asset10, asset15, asset20, asset40] = await Promise.all([
    prisma.dumpsterAsset.create({
      data: {
        companyId: company.id,
        yardId: yard.id,
        dumpsterSizeId: size10.id,
        assetTag: "CR-1007",
        serialNumber: "CR10-1007",
        qrCodeValue: "asset://CR-1007",
      },
    }),
    prisma.dumpsterAsset.create({
      data: {
        companyId: company.id,
        yardId: yard.id,
        dumpsterSizeId: size15.id,
        assetTag: "CR-1504",
        serialNumber: "CR15-1504",
        qrCodeValue: "asset://CR-1504",
      },
    }),
    prisma.dumpsterAsset.create({
      data: {
        companyId: company.id,
        yardId: yard.id,
        dumpsterSizeId: size20.id,
        assetTag: "CR-2012",
        serialNumber: "CR20-2012",
        qrCodeValue: "asset://CR-2012",
      },
    }),
    prisma.dumpsterAsset.create({
      data: {
        companyId: company.id,
        yardId: yard.id,
        dumpsterSizeId: size40.id,
        assetTag: "CR-4011",
        serialNumber: "CR40-4011",
        qrCodeValue: "asset://CR-4011",
      },
    }),
  ]);

  const truck = await prisma.truck.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      unitNumber: "TRK-07",
      label: "Peterbilt Hook Lift",
      capacityDescription: "Roll-off truck up to 40 yard containers",
      hoistType: "Hook lift",
    },
  });

  const quote = await prisma.quote.create({
    data: {
      companyId: company.id,
      customerId: homeowner.id,
      jobsiteId: homeJobsite.id,
      serviceZoneId: zoneCore.id,
      dumpsterSizeId: size20.id,
      serviceType: ServiceType.DELIVERY,
      quoteNumber: "Q-2026-0001",
      pricingSnapshot: {
        base: 515,
        fuel: 18,
        rush: 0,
        taxes: 32.58,
      },
      subtotalAmount: 533,
      totalAmount: 565.58,
      expiresAt: new Date("2026-04-12T23:59:00.000Z"),
    },
  });

  const order = await prisma.order.create({
    data: {
      companyId: company.id,
      customerId: homeowner.id,
      jobsiteId: homeJobsite.id,
      serviceZoneId: zoneCore.id,
      dumpsterSizeId: size20.id,
      assetId: asset20.id,
      assignedDriverId: driverUser.id,
      assignedTruckId: truck.id,
      quoteId: quote.id,
      serviceType: ServiceType.DELIVERY,
      status: OrderStatus.SCHEDULED,
      orderNumber: "ORD-2026-1042",
      requestedAt: new Date("2026-04-05T13:00:00.000Z"),
      scheduledStartAt: new Date("2026-04-07T12:00:00.000Z"),
      scheduledEndAt: new Date("2026-04-07T16:00:00.000Z"),
      rentalDays: 7,
      includedTonnage: 2.5,
      estimatedTonnage: 2.1,
      subtotalAmount: 533,
      surchargeAmount: 18,
      taxAmount: 32.58,
      totalAmount: 565.58,
      pricingSnapshot: {
        size: "20YD",
        zone: "CORE",
        addOns: [],
        audit: [{ by: "system", reason: "public booking calculation" }],
      },
      prohibitedChecklist: ["No paint", "No hazardous waste", "No batteries"],
      placementConfirmed: true,
      siteReadyChecklist: ["Cars removed", "Driveway clear", "Gate unlocked"],
      internalNotes: "Customer requested 30-minute call ahead.",
    },
  });

  await prisma.quote.update({
    where: { id: quote.id },
    data: { convertedToOrderId: order.id },
  });

  const invoice = await prisma.invoice.create({
    data: {
      companyId: company.id,
      customerId: homeowner.id,
      orderId: order.id,
      invoiceNumber: "INV-2026-1042",
      status: InvoiceStatus.OPEN,
      subtotalAmount: 533,
      surchargeAmount: 18,
      taxAmount: 32.58,
      totalAmount: 565.58,
      balanceDueAmount: 150,
      issuedAt: new Date("2026-04-05T13:02:00.000Z"),
      dueAt: new Date("2026-04-07T12:00:00.000Z"),
      lineItemsJson: [
        { label: "20 yard delivery", amount: 515 },
        { label: "Fuel surcharge", amount: 18 },
        { label: "Tax", amount: 32.58 },
      ],
    },
  });

  const paymentMethod = await prisma.paymentMethod.create({
    data: {
      companyId: company.id,
      customerId: homeowner.id,
      methodType: PaymentMethodType.CARD,
      provider: "stripe",
      providerReference: "pm_seed_visa_4242",
      brand: "Visa",
      last4: "4242",
      expMonth: 6,
      expYear: 2028,
      isDefault: true,
    },
  });

  await prisma.payment.create({
    data: {
      companyId: company.id,
      customerId: homeowner.id,
      invoiceId: invoice.id,
      orderId: order.id,
      paymentMethodId: paymentMethod.id,
      provider: "stripe",
      providerReference: "pi_seed_1042",
      methodType: PaymentMethodType.CARD,
      status: PaymentStatus.SUCCEEDED,
      amount: 415.58,
      feeAmount: 12.04,
      capturedAt: new Date("2026-04-05T13:04:00.000Z"),
      metadataJson: { type: "deposit", source: "checkout" },
    },
  });

  const route = await prisma.route.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      driverId: driverUser.id,
      truckId: truck.id,
      startYardId: yard.id,
      endYardId: yard.id,
      routeDate: new Date("2026-04-07T00:00:00.000Z"),
      status: RouteStatus.PUBLISHED,
      plannedDistanceMiles: 46.5,
      publishedAt: new Date("2026-04-06T21:30:00.000Z"),
    },
  });

  const routeStop = await prisma.routeStop.create({
    data: {
      routeId: route.id,
      orderId: order.id,
      assetId: asset20.id,
      sequence: 1,
      stopStatus: StopStatus.PENDING,
      plannedArrivalAt: new Date("2026-04-07T13:00:00.000Z"),
      etaAt: new Date("2026-04-07T13:15:00.000Z"),
      latitude: 40.6429,
      longitude: -75.3705,
      customerVisibleEta: true,
      notes: "Tight driveway entry. Approach from northbound side.",
    },
  });

  await prisma.dispatchAssignment.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      orderId: order.id,
      routeId: route.id,
      routeStopId: routeStop.id,
      truckId: truck.id,
      dispatcherId: dispatcher.id,
      reassignReason: "Initial assignment from day board.",
    },
  });

  await prisma.assetLocationHistory.createMany({
    data: [
      {
        companyId: company.id,
        assetId: asset20.id,
        orderId: order.id,
        routeStopId: routeStop.id,
        status: AssetStatus.RESERVED,
        placeLabel: "Main Yard staging lane",
        occurredAt: new Date("2026-04-06T16:10:00.000Z"),
      },
      {
        companyId: company.id,
        assetId: asset20.id,
        orderId: order.id,
        status: AssetStatus.DELIVERED,
        placeLabel: "84 Evergreen Terrace",
        occurredAt: new Date("2026-04-07T13:18:00.000Z"),
      },
    ],
  });

  await prisma.photo.createMany({
    data: [
      {
        companyId: company.id,
        orderId: order.id,
        jobsiteId: homeJobsite.id,
        kind: PhotoKind.BOOKING_SITE,
        url: "/uploads/seed/homeowner-driveway.jpg",
        caption: "Customer uploaded driveway reference photo",
      },
      {
        companyId: company.id,
        orderId: order.id,
        assetId: asset20.id,
        routeStopId: routeStop.id,
        createdById: driverUser.id,
        kind: PhotoKind.AFTER_DELIVERY,
        url: "/uploads/seed/container-delivered.jpg",
        caption: "Delivered and squared to driveway edge",
      },
    ],
  });

  await prisma.note.createMany({
    data: [
      {
        companyId: company.id,
        createdById: dispatcher.id,
        customerId: homeowner.id,
        orderId: order.id,
        invoiceId: invoice.id,
        visibility: NoteVisibility.INTERNAL,
        body: "Customer prefers SMS over phone calls for ETA updates.",
      },
      {
        companyId: company.id,
        createdById: contractorManager.id,
        customerId: contractorCustomer.id,
        visibility: NoteVisibility.CONTRACTOR,
        body: "Warehouse project needs two more 30 yard swaps next week.",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        companyId: company.id,
        customerId: homeowner.id,
        orderId: order.id,
        invoiceId: invoice.id,
        triggeredByUserId: dispatcher.id,
        channel: NotificationChannel.SMS,
        templateKey: "eta_window",
        recipient: homeowner.phone ?? homeowner.email,
        status: NotificationStatus.DELIVERED,
        bodyPreview: "Your C&R delivery is on the way with an ETA of 1:15 PM.",
        sentAt: new Date("2026-04-07T12:35:00.000Z"),
      },
      {
        companyId: company.id,
        customerId: homeowner.id,
        orderId: order.id,
        invoiceId: invoice.id,
        triggeredByUserId: owner.id,
        channel: NotificationChannel.EMAIL,
        templateKey: "invoice_issued",
        recipient: homeowner.email,
        status: NotificationStatus.SENT,
        subject: "Invoice INV-2026-1042 is ready",
        bodyPreview: "Your order invoice is ready in the C&R customer portal.",
        sentAt: new Date("2026-04-05T13:05:00.000Z"),
      },
    ],
  });

  await prisma.permit.create({
    data: {
      companyId: company.id,
      jobsiteId: contractorJobsite.id,
      municipality: "Quakertown Borough",
      guidanceText: "Required because the container will occupy the curb lane overnight.",
      status: PermitStatus.REQUIRED,
      requiredByAt: new Date("2026-04-10T12:00:00.000Z"),
    },
  });

  await prisma.agreement.create({
    data: {
      companyId: company.id,
      contractorAccountId: contractorAccount.id,
      customerId: contractorCustomer.id,
      title: "Keystone Build Group Net Terms Agreement",
      agreementType: "Credit application",
      status: AgreementStatus.SIGNED,
      version: "2026.1",
      fileUrl: "/agreements/keystone-net-terms.pdf",
      sentAt: new Date("2026-03-15T14:00:00.000Z"),
      signedAt: new Date("2026-03-16T10:30:00.000Z"),
    },
  });

  await prisma.maintenanceLog.create({
    data: {
      companyId: company.id,
      assetId: asset15.id,
      reportedById: driverUser.id,
      title: "Rear roller wear",
      description: "Inspect rear roller before next dispatch to avoid yard hold.",
      severity: "medium",
      status: MaintenanceStatus.OPEN,
    },
  });

  const supportThread = await prisma.supportThread.create({
    data: {
      companyId: company.id,
      customerId: homeowner.id,
      orderId: order.id,
      subject: "Need pickup on Friday afternoon",
      status: SupportThreadStatus.OPEN,
    },
  });

  await prisma.supportMessage.create({
    data: {
      companyId: company.id,
      threadId: supportThread.id,
      senderUserId: homeownerPortalUser.id,
      body: "If possible, I would like to request pickup after 2 PM this Friday.",
    },
  });

  await prisma.abandonedCart.create({
    data: {
      companyId: company.id,
      email: "missed.quote@example.com",
      phone: "(610) 555-0179",
      jobsiteAddress: "701 Market Street, Allentown, PA",
      dumpsterSizeId: size10.id,
      quoteSnapshot: {
        size: "10YD",
        serviceType: "DELIVERY",
        zone: "CORE",
        estimatedTotal: 452.11,
      },
      lastTouchedAt: new Date("2026-04-05T15:45:00.000Z"),
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        companyId: company.id,
        actorUserId: dispatcher.id,
        actorEmail: dispatcher.email,
        entityType: "Order",
        entityId: order.id,
        action: "dispatch.assignment.created",
        summary: "Assigned order to Andre Brooks and TRK-07.",
      },
      {
        companyId: company.id,
        actorUserId: owner.id,
        actorEmail: owner.email,
        entityType: "PricingRule",
        entityId: contractorAccount.id,
        action: "pricing.override.created",
        summary: "Added contractor-specific 30 yard preferred rate for Keystone Build Group.",
      },
    ],
  });

  console.log("Seeded C&R roll-off platform data:");
  console.log(`- Company: ${company.name}`);
  console.log(`- Branch: ${branch.name}`);
  console.log(`- Yard assets: ${[asset10, asset15, asset20, asset40].length}`);
  console.log(`- Roles: 5`);
  console.log(`- Customers: 2`);
  console.log(`- Active order: ${order.orderNumber}`);
  console.log(`- Default admin email: dispatch.cr@outlook.com`);
  console.log(`- Default admin password: ${DEFAULT_ADMIN_PASSWORD}`);
  console.log(`- Route date: 2026-04-07`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
