// @ts-nocheck
import { bookings as demoBookings, drivers, membershipPlans, tripTimeline, vehicles } from "@/lib/data/demo";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/server-session";
import { notifyRoles, notifyUsers } from "@/lib/services/notifications";
import { getStripeClient } from "@/lib/stripe";
import { calculateEstimate, EstimateInput } from "@/lib/services/pricing";
import type Stripe from "stripe";
import {
  BillingMode,
  Booking,
  BookingStatus,
  DriverLocationSummary,
  DispatchQueueItem,
  PaymentMethodType,
  StripeQuote,
  TripEvent,
} from "@/types/domain";

type CreateBookingInput = Partial<Booking> & {
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
};

type BookingRecord = {
  id: string;
  customerProfileId: string;
  bookingType: string;
  status: string;
  pickupAddress: string;
  dropoffAddress: string;
  scheduledAt: Date;
  passengerCount: number;
  luggageCount: number;
  childSeatCount: number;
  estimatedFare: { toNumber(): number } | number;
  finalFare: { toNumber(): number } | number | null;
  airline?: string | null;
  flightNumber?: string | null;
  airportServiceDirection?: string | null;
  conciergeRequested: boolean;
  securityRequested: boolean;
  meetAndGreetRequested: boolean;
  waitAndReturn: boolean;
  rideNotes: string | null;
  specialRequests: string | null;
  estimatedDistanceMi: number;
  estimatedDurationMin: number;
  vehicle: { label: string; class: string } | null;
  assignments: Array<{
    driverProfile: {
      id: string;
      user: { fullName: string };
      assignedVehicle?: { label: string } | null;
    };
  }>;
  payments: Array<{
    provider: string;
    providerPaymentIntentId: string | null;
    amount: { toNumber(): number } | number;
    status: string;
  }>;
};

const statusLabels: Record<BookingStatus, string> = {
  REQUESTED: "Reservation requested",
  CONFIRMED: "Reservation confirmed",
  ASSIGNED: "Chauffeur assigned",
  CHAUFFEUR_EN_ROUTE: "Chauffeur en route",
  ARRIVED: "Chauffeur arrived",
  IN_PROGRESS: "Trip in progress",
  TRIP_IN_PROGRESS: "Trip in progress",
  COMPLETED: "Trip completed",
  CANCELED: "Reservation canceled",
};

function numeric(value: { toNumber(): number } | number | null | undefined) {
  if (typeof value === "number") {
    return value;
  }

  return value?.toNumber() ?? 0;
}

function derivePaymentState(payment?: BookingRecord["payments"][number]): {
  billingMode: BillingMode;
  paymentMethodType: PaymentMethodType;
  paymentStatus: Booking["paymentStatus"];
  stripeQuote: StripeQuote;
} {
  if (!payment) {
    return {
      billingMode: "MEMBERSHIP" as BillingMode,
      paymentMethodType: "MEMBERSHIP_CARD" as PaymentMethodType,
      paymentStatus: "NOT_REQUIRED" as Booking["paymentStatus"],
      stripeQuote: {
        amountDue: 0,
        currency: "usd",
        mode: "setup" as const,
        status: "not_configured" as const,
        note: "Membership balance or offline billing will be applied by StRide when applicable.",
      },
    };
  }

  const paymentStatus: Booking["paymentStatus"] =
    payment.status === "CAPTURED"
      ? "PAID"
      : payment.status === "AUTHORIZED"
        ? "AUTHORIZED"
        : payment.status === "FAILED"
          ? "PENDING"
          : "PENDING";

  return {
    billingMode: "ONE_OFF_RIDE" as BillingMode,
    paymentMethodType: "STRIPE_PAYMENT_LINK" as PaymentMethodType,
    paymentStatus,
    stripeQuote: {
      amountDue: numeric(payment.amount),
      currency: "usd",
      mode: "payment" as const,
      status: payment.providerPaymentIntentId ? "ready" : "not_configured",
      paymentIntentId: payment.providerPaymentIntentId ?? undefined,
      note: payment.providerPaymentIntentId
        ? "Secure payment intent created for this reservation."
        : "Payment will be finalized once Stripe is configured for this environment.",
    },
  };
}

function toBooking(record: BookingRecord): Booking {
  const assigned = record.assignments[0];
  const payment = record.payments[0];
  const paymentState = derivePaymentState(payment);

  return {
    id: record.id,
    customerId: record.customerProfileId,
    type: record.bookingType as Booking["type"],
    status: record.status as Booking["status"],
    pickup: record.pickupAddress,
    dropoff: record.dropoffAddress,
    scheduledAt: record.scheduledAt.toISOString(),
    passengers: record.passengerCount,
    luggage: record.luggageCount,
    vehicleClass: (record.vehicle?.class as Booking["vehicleClass"]) ?? "LUXURY_SUV",
    estimatedFare: numeric(record.estimatedFare),
    finalFare: record.finalFare ? numeric(record.finalFare) : undefined,
    addOns: {
      concierge: record.conciergeRequested,
      security: record.securityRequested,
      childSeat: record.childSeatCount > 0,
      meetAndGreet: record.meetAndGreetRequested,
      waitAndReturn: record.waitAndReturn,
    },
    notes: record.rideNotes ?? undefined,
    specialRequests: record.specialRequests ?? undefined,
    airline: record.airline ?? undefined,
    flightNumber: record.flightNumber ?? undefined,
    airportServiceDirection:
      record.airportServiceDirection === "ARRIVAL" || record.airportServiceDirection === "DEPARTURE"
        ? record.airportServiceDirection
        : undefined,
    stops: [],
    driverId: assigned?.driverProfile.id,
    driverName: assigned?.driverProfile.user.fullName,
    vehicleLabel: record.vehicle?.label ?? assigned?.driverProfile.assignedVehicle?.label,
    durationMinutes: record.estimatedDurationMin,
    distanceMiles: record.estimatedDistanceMi,
    billingMode: paymentState.billingMode,
    paymentMethodType: paymentState.paymentMethodType,
    paymentStatus: paymentState.paymentStatus,
    stripeQuote: paymentState.stripeQuote,
  };
}

async function getCurrentCustomerProfileId() {
  const session = await getServerSession();

  if (!session.email || !process.env.DATABASE_URL) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    include: {
      customerProfile: true,
    },
  });

  return user?.customerProfile?.id ?? null;
}

async function getOrCreateCustomerProfileIdForBooking(input: CreateBookingInput) {
  const session = await getServerSession();

  if (session.email && process.env.DATABASE_URL) {
    const user = await prisma.user.findUnique({
      where: { email: session.email },
      include: {
        customerProfile: true,
      },
    });

    return user?.customerProfile?.id ?? null;
  }

  if (!process.env.DATABASE_URL) {
    return null;
  }

  if (input.billingMode === "MEMBERSHIP") {
    return null;
  }

  const guestEmail = input.guestEmail?.trim().toLowerCase();
  const guestName = input.guestName?.trim();
  const guestPhone = input.guestPhone?.trim();

  if (!guestEmail || !guestName || !guestPhone) {
    return null;
  }

  const existing = await prisma.user.findUnique({
    where: { email: guestEmail },
    include: {
      customerProfile: true,
    },
  });

  if (existing) {
    if (existing.role !== "CUSTOMER") {
      throw new Error("This email belongs to a managed StRide account. Please contact concierge for assistance.");
    }

    if (existing.passwordHash) {
      throw new Error("An account already exists for this email. Please sign in to continue.");
    }

    if (existing.customerProfile) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: guestName,
          phone: guestPhone,
        },
      });

      return existing.customerProfile.id;
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        fullName: guestName,
        phone: guestPhone,
        customerProfile: {
          create: {
            preferencesJson: {
              temperature: "",
              music: "",
              beverage: "",
              notes: "",
              paymentMethods: [],
            },
          },
        },
      },
      include: {
        customerProfile: true,
      },
    });

    return updated.customerProfile?.id ?? null;
  }

  const created = await prisma.user.create({
    data: {
      email: guestEmail,
      fullName: guestName,
      phone: guestPhone,
      role: "CUSTOMER",
      customerProfile: {
        create: {
          preferencesJson: {
            temperature: "",
            music: "",
            beverage: "",
            notes: "",
            paymentMethods: [],
          },
        },
      },
    },
    include: {
      customerProfile: true,
    },
  });

  return created.customerProfile?.id ?? null;
}

async function getBookingRecordById(id: string) {
  return prisma.booking.findFirst({
    where: {
      OR: [{ id }, { referenceCode: id }, { trackingCode: id }],
    },
    include: {
      vehicle: true,
      payments: {
        orderBy: { paidAt: "desc" },
        take: 1,
      },
      assignments: {
        include: {
          driverProfile: {
            include: {
              user: true,
              assignedVehicle: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
        take: 1,
      },
    },
  });
}

export async function listBookings() {
  const customerProfileId = await getCurrentCustomerProfileId();

  if (!customerProfileId || !process.env.DATABASE_URL) {
    return [];
  }

  const records = await prisma.booking.findMany({
    where: { customerProfileId },
    orderBy: { scheduledAt: "desc" },
    include: {
      vehicle: true,
      payments: {
        orderBy: { paidAt: "desc" },
        take: 1,
      },
      assignments: {
        include: {
          driverProfile: {
            include: {
              user: true,
              assignedVehicle: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
        take: 1,
      },
    },
  });

  return records.map((record) => toBooking(record as BookingRecord));
}

export async function getBookingById(id: string) {
  if (!process.env.DATABASE_URL) {
    return demoBookings.find((booking) => booking.id === id) ?? null;
  }

  const record = await getBookingRecordById(id);
  return record ? toBooking(record as BookingRecord) : null;
}

export async function getTripTimeline(bookingId: string): Promise<TripEvent[]> {
  if (!process.env.DATABASE_URL) {
    return tripTimeline;
  }

  const booking = await getBookingRecordById(bookingId);
  if (!booking) {
    return [];
  }

  const events = await prisma.tripStatusEvent.findMany({
    where: { bookingId: booking.id },
    orderBy: { createdAt: "asc" },
  });

  return events.map((event) => ({
    status: event.status as BookingStatus,
    label: event.label,
    timestamp: event.createdAt.toISOString(),
    notes: event.notes ?? undefined,
  }));
}

function formatBookingNotificationLine(booking: Pick<Booking, "pickup" | "dropoff" | "scheduledAt" | "airline" | "flightNumber" | "airportServiceDirection">) {
  const schedule = new Date(booking.scheduledAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const flight =
    booking.flightNumber || booking.airline
      ? ` • ${booking.airportServiceDirection?.toLowerCase() ?? "airport"} ${[booking.airline, booking.flightNumber].filter(Boolean).join(" ")}`
      : "";

  return `${booking.pickup} → ${booking.dropoff} • ${schedule}${flight}`;
}

export function createEstimate(input: EstimateInput) {
  return calculateEstimate(input);
}

export async function createStripeQuote(
  amountDue: number,
  paymentMethodType: PaymentMethodType,
  metadata?: Record<string, string>,
): Promise<StripeQuote> {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const stripe = getStripeClient();

  if (paymentMethodType === "MEMBERSHIP_CARD") {
    return {
      amountDue: 0,
      currency: "usd",
      mode: "setup",
      status: "not_configured",
      publishableKey,
      note: "Membership balance will be applied first. Card capture is only required if overages or add-ons remain.",
    };
  }

  if (!stripe || !publishableKey || amountDue <= 0) {
    return {
      amountDue,
      currency: "usd",
      mode: "payment",
      status: "not_configured",
      publishableKey,
      note: "Secure card checkout will activate once Stripe is configured for this environment.",
    };
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amountDue * 100),
    currency: "usd",
    automatic_payment_methods: {
      enabled: true,
    },
    metadata,
  });

  return {
    amountDue,
    currency: "usd",
    mode: "payment",
    status: "ready",
    clientSecret: paymentIntent.client_secret ?? undefined,
    paymentIntentId: paymentIntent.id,
    publishableKey,
      note: "Secure payment intent created. Complete checkout to finalize this reservation.",
  };
}

async function appendBookingEvent(bookingId: string, status: BookingStatus, label: string, notes?: string) {
  const latestEvent = await prisma.tripStatusEvent.findFirst({
    where: { bookingId },
    orderBy: { createdAt: "desc" },
  });

  if (latestEvent?.status === status && latestEvent.label === label) {
    return latestEvent;
  }

  return prisma.tripStatusEvent.create({
    data: {
      bookingId,
      status,
      label,
      notes,
    },
  });
}

type StripePaymentWebhookResult = {
  handled: boolean;
  bookingId?: string;
  paymentId?: string;
};

export async function syncStripePaymentIntent(
  paymentIntent: Stripe.PaymentIntent,
  eventType: Stripe.Event.Type,
): Promise<StripePaymentWebhookResult> {
  if (!process.env.DATABASE_URL) {
    return { handled: false };
  }

  const payment = await prisma.payment.findFirst({
    where: {
      provider: "stripe",
      providerPaymentIntentId: paymentIntent.id,
    },
    include: {
      booking: true,
    },
  });

  if (!payment) {
    return { handled: false };
  }

  let nextPaymentStatus: "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "REFUNDED" = payment.status;
  let eventStatus: BookingStatus = payment.booking.status as BookingStatus;
  let eventLabel: string | null = null;
  let eventNotes: string | undefined;
  const bookingUpdate: Partial<{ status: BookingStatus; finalFare: number }> = {};

  if (eventType === "payment_intent.succeeded") {
    nextPaymentStatus = "CAPTURED";
    eventStatus = payment.booking.status === "REQUESTED" ? "CONFIRMED" : (payment.booking.status as BookingStatus);
    eventLabel =
      payment.booking.status === "REQUESTED"
        ? statusLabels.CONFIRMED
        : "Payment received and reservation remains active";
    bookingUpdate.status = eventStatus;
    bookingUpdate.finalFare = paymentIntent.amount_received
      ? paymentIntent.amount_received / 100
      : numeric(payment.amount as never);
  } else if (eventType === "payment_intent.processing") {
    nextPaymentStatus = "AUTHORIZED";
    eventLabel = "Payment processing with Stripe";
    eventNotes = "Stripe is processing the payment. Reservation remains pending confirmation.";
  } else if (eventType === "payment_intent.payment_failed") {
    nextPaymentStatus = "FAILED";
    eventLabel = "Payment failed - action required";
    eventNotes = paymentIntent.last_payment_error?.message ?? "Stripe reported a failed payment attempt.";
  } else if (eventType === "payment_intent.canceled") {
    nextPaymentStatus = "FAILED";
    eventLabel = "Payment canceled";
    eventNotes = "The payment intent was canceled before completion.";
  } else {
    return {
      handled: false,
      bookingId: payment.bookingId,
      paymentId: payment.id,
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: nextPaymentStatus,
        paidAt: nextPaymentStatus === "CAPTURED" ? new Date() : payment.paidAt,
      },
    });

    if (bookingUpdate.status || bookingUpdate.finalFare !== undefined) {
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: {
          status: bookingUpdate.status,
          finalFare: bookingUpdate.finalFare,
        },
      });
    }
  });

  if (eventLabel) {
    await appendBookingEvent(payment.bookingId, eventStatus, eventLabel, eventNotes);
  }

  return {
    handled: true,
    bookingId: payment.bookingId,
    paymentId: payment.id,
  };
}

function getDriverScore(booking: Booking, driverId: string) {
  const driver = drivers.find((item) => item.id === driverId);
  const vehicle = vehicles.find((item) => item.id === driver?.vehicleId);

  if (!driver) {
    return null;
  }

  let score = driver.availability === "ONLINE" ? 78 : driver.availability === "BREAK" ? 46 : 28;
  if (vehicle?.class === booking.vehicleClass) {
    score += 18;
  }
  if ((booking.notes ?? "").toLowerCase().includes(driver.user.name.split(" ")[0].toLowerCase())) {
    score += 10;
  }
  if (driver.specialties?.some((item) => item.toLowerCase().includes("airport")) && booking.type === "AIRPORT") {
    score += 8;
  }

  const reason = [
    vehicle?.class === booking.vehicleClass ? "Vehicle class match" : "Nearest alternate class available",
    driver.availability === "ONLINE" ? "currently online" : `currently ${driver.availability.toLowerCase()}`,
    booking.type === "AIRPORT" && driver.specialties?.some((item) => item.toLowerCase().includes("airport"))
      ? "airport specialist"
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  return {
    driverId: driver.id,
    driverName: driver.user.name,
    vehicleLabel: vehicle?.label,
    score,
    reason,
  };
}

export function getDriverRecommendations(booking: Booking) {
  return drivers
    .map((driver) => getDriverScore(booking, driver.id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);
}

export async function getDispatchQueue(): Promise<DispatchQueueItem[]> {
  const currentBookings = process.env.DATABASE_URL ? await listBookings() : demoBookings;

  return [...currentBookings]
    .sort((left, right) => new Date(left.scheduledAt).getTime() - new Date(right.scheduledAt).getTime())
    .map((booking) => ({
      booking,
      recommendations: getDriverRecommendations(booking),
    }));
}

export async function createBooking(partial: CreateBookingInput) {
  const customerProfileId = await getOrCreateCustomerProfileIdForBooking(partial);

  if (!customerProfileId || !process.env.DATABASE_URL) {
    throw new Error("Complete your guest contact details or sign in to create this reservation.");
  }

  const customerProfile = await prisma.customerProfile.findUnique({
    where: { id: customerProfileId },
    include: {
      user: true,
      corporateAccount: true,
    },
  });

  if (!customerProfile) {
    throw new Error("Customer profile not found for booking.");
  }

  const activeSubscription = await prisma.membershipSubscription.findFirst({
    where: {
      customerProfileId,
      status: "ACTIVE",
    },
    include: {
      membershipPlan: true,
    },
    orderBy: { currentPeriodEnd: "desc" },
  });

  const resolvedMembershipPlan =
    partial.billingMode === "MEMBERSHIP"
      ? activeSubscription?.membershipPlan
        ? {
            id: activeSubscription.membershipPlan.id,
            name: activeSubscription.membershipPlan.name,
            monthlyPrice: numeric(activeSubscription.membershipPlan.monthlyPrice as never),
            includedMiles: activeSubscription.membershipPlan.includedMiles,
            includedRideCredits: activeSubscription.membershipPlan.includedRideCredits,
            perks: Array.isArray(activeSubscription.membershipPlan.perksJson)
              ? activeSubscription.membershipPlan.perksJson.map(String)
              : [],
            preferredRateMultiplier: activeSubscription.membershipPlan.preferredRateFactor,
            rolloverEnabled: activeSubscription.membershipPlan.rolloverEnabled,
            badge: activeSubscription.membershipPlan.name,
          }
        : membershipPlans[1]
      : undefined;
  const estimate = calculateEstimate({
    bookingType: partial.type ?? "ONE_WAY",
    vehicleClass: partial.vehicleClass ?? "LUXURY_SUV",
    distanceMiles: partial.distanceMiles ?? 16,
    durationMinutes: partial.durationMinutes ?? 45,
    addOns:
      partial.addOns ?? {
        concierge: false,
        security: false,
        childSeat: false,
        meetAndGreet: false,
        waitAndReturn: false,
      },
    membershipPlan: resolvedMembershipPlan,
  });

  const stripeQuote =
    partial.stripeQuote ??
    (await createStripeQuote(
      partial.paymentMethodType === "MEMBERSHIP_CARD" ? 0 : estimate.total,
      partial.paymentMethodType ?? (partial.billingMode === "MEMBERSHIP" ? "MEMBERSHIP_CARD" : "STRIPE_PAYMENT_LINK"),
      {
        source: "booking-create",
        customerProfileId,
      },
    ));

  const referenceCode = `STR-${Date.now().toString().slice(-6)}`;
  const trackingCode = `TRACK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const record = await prisma.booking.create({
    data: {
      referenceCode,
      trackingCode,
      customerProfileId,
      bookingType: partial.type ?? "ONE_WAY",
      status: "REQUESTED",
      pickupAddress: partial.pickup ?? "",
      dropoffAddress: partial.dropoff ?? "",
      scheduledAt: partial.scheduledAt ? new Date(partial.scheduledAt) : new Date(),
      passengerCount: partial.passengers ?? 1,
      luggageCount: partial.luggage ?? 0,
      childSeatCount: partial.addOns?.childSeat ? 1 : 0,
      rideNotes: partial.notes ?? null,
      specialRequests: partial.specialRequests ?? null,
      airline: partial.airline ?? null,
      flightNumber: partial.flightNumber ?? null,
      airportServiceDirection: partial.airportServiceDirection ?? null,
      conciergeRequested: partial.addOns?.concierge ?? false,
      securityRequested: partial.addOns?.security ?? false,
      meetAndGreetRequested: partial.addOns?.meetAndGreet ?? false,
      waitAndReturn: partial.addOns?.waitAndReturn ?? false,
      estimatedFare: estimate.total,
      paymentStatus:
        partial.paymentMethodType === "MEMBERSHIP_CARD"
          ? "AUTHORIZED"
          : stripeQuote.status === "ready"
            ? "PENDING"
            : "FAILED",
      estimatedDistanceMi: partial.distanceMiles ?? 16,
      estimatedDurationMin: partial.durationMinutes ?? 45,
      payments:
        partial.paymentMethodType !== "MEMBERSHIP_CARD"
          ? {
              create: {
                provider: "stripe",
                providerPaymentIntentId: stripeQuote.paymentIntentId ?? null,
                amount: estimate.total,
                status: stripeQuote.status === "ready" ? "PENDING" : "FAILED",
              },
            }
          : undefined,
      statusEvents: {
        create: {
          status: "REQUESTED",
          label: statusLabels.REQUESTED,
        },
      },
    },
    include: {
      vehicle: true,
      payments: true,
      assignments: {
        include: {
          driverProfile: {
            include: {
              user: true,
              assignedVehicle: true,
            },
          },
        },
      },
    },
  });

  const booking = toBooking(record as BookingRecord);
  booking.scheduleMode = partial.scheduleMode ?? "SCHEDULED";
  booking.billingMode = partial.billingMode ?? (partial.paymentMethodType === "MEMBERSHIP_CARD" ? "MEMBERSHIP" : "ONE_OFF_RIDE");
  booking.paymentMethodType =
    partial.paymentMethodType ?? (partial.billingMode === "MEMBERSHIP" ? "MEMBERSHIP_CARD" : "STRIPE_PAYMENT_LINK");
  booking.membershipApplied = partial.billingMode === "MEMBERSHIP";
  booking.membershipPlanName = resolvedMembershipPlan?.name;
  booking.occasionLabel = partial.occasionLabel;
  booking.dispatcherNotes = partial.dispatcherNotes;
  booking.preferredDriverId = partial.preferredDriverId;
  booking.preferredDriverName = partial.preferredDriverName;
  booking.stripeQuote = stripeQuote;
  booking.airline = partial.airline;
  booking.flightNumber = partial.flightNumber;
  booking.airportServiceDirection = partial.airportServiceDirection;

  const notificationLine = formatBookingNotificationLine(booking);
  const approvalNote = customerProfile.corporateAccount?.approvalRequired
    ? " Corporate approval is required before final dispatch."
    : "";

  await Promise.all([
    notifyUsers(
      [customerProfile.userId],
      "Your ride request is with dispatch",
      `We received your StRide booking and the dispatch team can now review it.${approvalNote}`,
    ),
    notifyRoles(
      ["ADMIN", "CONCIERGE"],
      customerProfile.corporateAccount?.approvalRequired ? "Corporate ride awaiting approval" : "New ride submitted to dispatch",
      `${customerProfile.user.fullName}: ${notificationLine}${approvalNote}`,
    ),
  ]);

  return booking;
}

export async function assignDriver(bookingId: string, driverId: string) {
  if (!process.env.DATABASE_URL) {
    const booking = demoBookings.find((item) => item.id === bookingId);
    const driver = drivers.find((item) => item.id === driverId);
    const vehicle = vehicles.find((item) => item.id === driver?.vehicleId);
    if (!booking || !driver) return null;
    booking.driverId = driver.id;
    booking.driverName = driver.user.name;
    booking.vehicleLabel = vehicle?.label;
    booking.status = "CONFIRMED";
    return booking;
  }

  const driver = await prisma.driverProfile.findUnique({
    where: { id: driverId },
    include: {
      user: true,
      assignedVehicle: true,
    },
  });

  if (!driver) {
    return null;
  }

  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "ASSIGNED",
      vehicleId: driver.assignedVehicleId ?? undefined,
      assignments: {
        create: {
          driverProfileId: driverId,
        },
      },
      statusEvents: {
        create: {
          status: "ASSIGNED",
          label: statusLabels.ASSIGNED,
        },
      },
    },
    include: {
      vehicle: true,
      payments: true,
      assignments: {
        include: {
          driverProfile: {
            include: {
              user: true,
              assignedVehicle: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
        take: 1,
      },
    },
  });

  const audience = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      pickupAddress: true,
      dropoffAddress: true,
      scheduledAt: true,
      airline: true,
      flightNumber: true,
      airportServiceDirection: true,
      customerProfile: {
        select: {
          user: {
            select: {
              id: true,
            },
          },
        },
      },
    },
  });

  if (audience) {
    const bookingLine = formatBookingNotificationLine({
      pickup: audience.pickupAddress,
      dropoff: audience.dropoffAddress,
      scheduledAt: audience.scheduledAt.toISOString(),
      airline: audience.airline ?? undefined,
      flightNumber: audience.flightNumber ?? undefined,
      airportServiceDirection:
        audience.airportServiceDirection === "ARRIVAL" || audience.airportServiceDirection === "DEPARTURE"
          ? audience.airportServiceDirection
          : undefined,
    });

    await Promise.all([
      notifyUsers(
        [audience.customerProfile.user.id],
        "Your chauffeur has been assigned",
        `${driver.user.fullName} has been attached to your StRide reservation. ${bookingLine}`,
      ),
      notifyUsers(
        [driver.user.id],
        "New StRide dispatch assignment",
        `You have been assigned: ${bookingLine}`,
      ),
    ]);
  }

  return toBooking(booking as BookingRecord);
}

export async function updateBookingStatus(bookingId: string, status: BookingStatus) {
  if (!process.env.DATABASE_URL) {
    const booking = demoBookings.find((item) => item.id === bookingId);
    if (!booking) return null;
    booking.status = status;
    return booking;
  }

  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status,
      statusEvents: {
        create: {
          status,
          label: statusLabels[status],
        },
      },
    },
    include: {
      vehicle: true,
      payments: true,
      assignments: {
        include: {
          driverProfile: {
            include: {
              user: true,
              assignedVehicle: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
        take: 1,
      },
    },
  });

  const customerAudience = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      customerProfile: {
        select: {
          user: {
            select: { id: true },
          },
        },
      },
      pickupAddress: true,
      dropoffAddress: true,
    },
  });

  if (customerAudience) {
    await notifyUsers(
      [customerAudience.customerProfile.user.id],
      "Ride status updated",
      `${statusLabels[status]} for ${customerAudience.pickupAddress} → ${customerAudience.dropoffAddress}.`,
    );
  }

  return toBooking(booking as BookingRecord);
}

export async function updateDriverLocation(input: {
  bookingId?: string;
  driverId?: string;
  latitude: number;
  longitude: number;
  heading?: number;
  speedMph?: number;
  accuracyMeters?: number;
  label?: string;
}) {
  if (!process.env.DATABASE_URL) {
    throw new Error("Live driver location requires a configured database.");
  }

  const session = await getServerSession();

  if (!session.userId || !session.role || !["DRIVER", "ADMIN"].includes(session.role)) {
    throw new Error("Only active StRide staff can update live location.");
  }

  let driverProfileId = input.driverId;

  if (session.role === "DRIVER") {
    const driver = await prisma.driverProfile.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });
    driverProfileId = driver?.id;
  }

  if (!driverProfileId) {
    throw new Error("No driver profile was found for this live location update.");
  }

  if (input.bookingId) {
    const assignment = await prisma.bookingAssignment.findFirst({
      where: {
        bookingId: input.bookingId,
        driverProfileId,
      },
      orderBy: { assignedAt: "desc" },
    });

    if (!assignment && session.role !== "ADMIN") {
      throw new Error("This booking is not assigned to the current driver.");
    }
  }

  return prisma.driverLocation.create({
    data: {
      driverProfileId,
      latitude: input.latitude,
      longitude: input.longitude,
      heading: input.heading,
      speedMph: input.speedMph,
      accuracyMeters: input.accuracyMeters,
      label: input.label,
    },
  });
}

export async function getLiveBookingTracking(id: string): Promise<{
  booking: Booking | null;
  driverLocation: DriverLocationSummary | null;
  shareUrl: string | null;
}> {
  if (!process.env.DATABASE_URL) {
    const fallback = demoBookings.find((booking) => booking.id === id || booking.trackingCode === id) ?? null;
    const origin = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3001";
    return {
      booking: fallback,
      driverLocation: null,
      shareUrl: fallback?.trackingCode ? `${origin}/trip/${fallback.trackingCode}` : null,
    };
  }

  const record = await prisma.booking.findFirst({
    where: {
      OR: [{ id }, { referenceCode: id }, { trackingCode: id }],
    },
    include: {
      vehicle: true,
      payments: {
        orderBy: { paidAt: "desc" },
        take: 1,
      },
      assignments: {
        include: {
          driverProfile: {
            include: {
              user: true,
              assignedVehicle: true,
              locations: {
                orderBy: { capturedAt: "desc" },
                take: 1,
              },
            },
          },
        },
        orderBy: { assignedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!record) {
    return {
      booking: null,
      driverLocation: null,
      shareUrl: null,
    };
  }

  const latestLocation = record.assignments[0]?.driverProfile.locations[0] ?? null;
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3001";

  return {
    booking: toBooking(record as BookingRecord),
    driverLocation: latestLocation
      ? {
          latitude: latestLocation.latitude,
          longitude: latestLocation.longitude,
          heading: latestLocation.heading ?? undefined,
          speedMph: latestLocation.speedMph ?? undefined,
          accuracyMeters: latestLocation.accuracyMeters ?? undefined,
          label: latestLocation.label ?? undefined,
          capturedAt: latestLocation.capturedAt.toISOString(),
        }
      : null,
    shareUrl: `${origin}/trip/${record.trackingCode}`,
  };
}

export function getBillingModeDefaultPaymentMethod(billingMode: BillingMode): PaymentMethodType {
  if (billingMode === "MEMBERSHIP") {
    return "MEMBERSHIP_CARD";
  }

  return "STRIPE_PAYMENT_LINK";
}
