// @ts-nocheck
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/server-session";
import { getStripeClient } from "@/lib/stripe";
import {
  Address,
  Booking,
  CustomerProfile,
  MembershipPlan,
  MembershipSubscription,
  PaymentMethodSummary,
  SavedRoute,
  WalletLedgerEntry,
} from "@/types/domain";

type PreferencePayload = {
  temperature?: string;
  music?: string;
  beverage?: string;
  notes?: string;
};

function createEmptyCustomerProfile(email?: string | null): CustomerProfile {
  return {
    id: "customer-empty",
    user: {
      id: "user-empty",
      name: "Your account",
      email: email ?? "",
      role: "CUSTOMER",
      phone: "",
    },
    firstName: "",
    lastName: "",
    profileImageUrl: undefined,
    membershipStatus: "STANDARD",
    blackCardHolder: false,
    paymentMethods: [],
    paymentMethodSummaries: [],
    savedAddresses: [],
    savedRoutes: [],
    preferences: {
      temperature: "",
      music: "",
      beverage: "",
      notes: "",
    },
    walletBalance: 0,
    milesRemaining: 0,
    rideCreditsRemaining: 0,
    notes: "",
  };
}

const emptyMembershipSubscription: MembershipSubscription = {
  id: "membership-empty",
  planId: "none",
  planName: "No active plan",
  status: "PAUSED",
  nextBillingDate: "",
  remainingMiles: 0,
  remainingRideCredits: 0,
  rolloverMiles: 0,
  ledger: [],
};

function toAddress(address: {
  id: string;
  label: string;
  kind: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string;
  postalCode: string;
  airportCode: string | null;
}): Address {
  return {
    id: address.id,
    label: address.label,
    kind: address.kind as Address["kind"],
    line1: address.line1,
    line2: address.line2 ?? undefined,
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    ...(address.airportCode ? { airportCode: address.airportCode } : {}),
  };
}

function toSavedRoute(route: {
  id: string;
  label: string;
  pickupAddress: string;
  dropoffAddress: string;
  kind: string;
}): SavedRoute {
  return {
    id: route.id,
    label: route.label,
    pickupAddress: route.pickupAddress,
    dropoffAddress: route.dropoffAddress,
    kind: route.kind,
  };
}

function toWalletEntry(entry: {
  id: string;
  entryType: string;
  reason: string;
  changeWalletAmount: { toNumber(): number } | number;
  changeMiles: number;
  changeRideCredits: number;
  createdAt: Date;
}): WalletLedgerEntry {
  const amount = typeof entry.changeWalletAmount === "number" ? entry.changeWalletAmount : entry.changeWalletAmount.toNumber();

  return {
    id: entry.id,
    entryType: entry.entryType,
    description: entry.reason,
    amountDelta: Number(amount),
    milesDelta: entry.changeMiles,
    rideCreditsDelta: entry.changeRideCredits,
    createdAt: entry.createdAt.toISOString(),
  };
}

function toBooking(record: {
  id: string;
  trackingCode: string;
  bookingType: string;
  status: string;
  pickupAddress: string;
  dropoffAddress: string;
  scheduledAt: Date;
  passengerCount: number;
  luggageCount: number;
  estimatedFare: { toNumber(): number } | number;
  finalFare: { toNumber(): number } | number | null;
  paymentStatus: string;
  conciergeRequested: boolean;
  securityRequested: boolean;
  childSeatCount: number;
  meetAndGreetRequested: boolean;
  waitAndReturn: boolean;
  rideNotes: string | null;
  specialRequests: string | null;
  estimatedDurationMin: number;
  estimatedDistanceMi: number;
  vehicle: { label: string; class: string } | null;
  assignments: Array<{ driverProfile: { id: string; user: { fullName: string } } }>;
}): Booking {
  const assigned = record.assignments[0];
  const estimatedFare = typeof record.estimatedFare === "number" ? record.estimatedFare : record.estimatedFare.toNumber();
  const finalFare =
    typeof record.finalFare === "number" ? record.finalFare : record.finalFare ? record.finalFare.toNumber() : undefined;

  return {
    id: record.id,
    trackingCode: record.trackingCode,
    customerId: "current-customer",
    type: record.bookingType as Booking["type"],
    status: record.status as Booking["status"],
    pickup: record.pickupAddress,
    dropoff: record.dropoffAddress,
    scheduledAt: record.scheduledAt.toISOString(),
    passengers: record.passengerCount,
    luggage: record.luggageCount,
    vehicleClass: (record.vehicle?.class as Booking["vehicleClass"]) ?? "LUXURY_SUV",
    estimatedFare,
    ...(finalFare !== undefined ? { finalFare } : {}),
    paymentStatus:
      record.paymentStatus === "CAPTURED"
        ? "PAID"
        : record.paymentStatus === "AUTHORIZED"
          ? "AUTHORIZED"
          : "PENDING",
    addOns: {
      concierge: record.conciergeRequested,
      security: record.securityRequested,
      childSeat: record.childSeatCount > 0,
      meetAndGreet: record.meetAndGreetRequested,
      waitAndReturn: record.waitAndReturn,
    },
    notes: record.rideNotes ?? undefined,
    specialRequests: record.specialRequests ?? undefined,
    stops: [],
    driverId: assigned?.driverProfile.id,
    driverName: assigned?.driverProfile.user.fullName,
    vehicleLabel: record.vehicle?.label,
    durationMinutes: record.estimatedDurationMin,
    distanceMiles: Number(record.estimatedDistanceMi),
  };
}

async function listStripePaymentMethodSummaries(stripeCustomerId?: string | null) {
  const stripe = getStripeClient();
  if (!stripe || !stripeCustomerId) {
    return [];
  }

  const methods = await stripe.paymentMethods.list({
    customer: stripeCustomerId,
    type: "card",
  });

  return methods.data.map<PaymentMethodSummary>((method) => ({
    id: method.id,
    label: `${method.card?.brand?.toUpperCase() ?? "CARD"} •••• ${method.card?.last4 ?? "0000"}`,
    brand: method.card?.brand ?? undefined,
    last4: method.card?.last4 ?? undefined,
    expMonth: method.card?.exp_month ?? undefined,
    expYear: method.card?.exp_year ?? undefined,
  }));
}

export async function listMembershipPlans(): Promise<MembershipPlan[]> {
  if (!process.env.DATABASE_URL) {
    return [];
  }

  const plans = await prisma.membershipPlan.findMany({
    orderBy: { monthlyPrice: "asc" },
  });

  return plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    monthlyPrice: Number(plan.monthlyPrice),
    includedMiles: plan.includedMiles,
    includedRideCredits: plan.includedRideCredits,
    perks: Array.isArray(plan.perksJson) ? plan.perksJson.map(String) : [],
    preferredRateMultiplier: plan.preferredRateFactor,
    rolloverEnabled: plan.rolloverEnabled,
    badge: plan.name,
  }));
}

export async function getCurrentCustomerPortalData() {
  const session = await getServerSession();

  if (!session.userId || !process.env.DATABASE_URL) {
    return {
      customerProfile: createEmptyCustomerProfile(session.email),
      bookings: [],
      membershipSubscription: emptyMembershipSubscription,
      mode: "empty" as const,
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        customerProfile: {
          include: {
            corporateAccount: true,
            savedAddresses: {
              orderBy: { label: "asc" },
            },
            savedRoutes: {
              orderBy: { updatedAt: "desc" },
            },
            subscriptions: {
              include: {
                membershipPlan: true,
                ledgerEntries: {
                  orderBy: { createdAt: "desc" },
                  take: 20,
                },
              },
              orderBy: { currentPeriodEnd: "desc" },
              take: 1,
            },
            mileLedgerEntries: {
              orderBy: { createdAt: "desc" },
              take: 50,
            },
            storedPaymentMethods: {
              orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
            },
            bookings: {
              include: {
                vehicle: true,
                assignments: {
                  include: {
                    driverProfile: {
                      include: {
                        user: true,
                      },
                    },
                  },
                  orderBy: { assignedAt: "desc" },
                  take: 1,
                },
              },
              orderBy: { scheduledAt: "desc" },
            },
          },
        },
      },
    });

    if (!user?.customerProfile) {
      return {
        customerProfile: createEmptyCustomerProfile(session.email),
        bookings: [],
        membershipSubscription: emptyMembershipSubscription,
        mode: "empty" as const,
      };
    }

    const preferences = (user.customerProfile.preferencesJson ?? {}) as PreferencePayload;
    const latestSubscription = user.customerProfile.subscriptions[0] ?? null;
    const ledgerEntries = user.customerProfile.mileLedgerEntries.map(toWalletEntry);
    const ledgerTotals = ledgerEntries.reduce(
      (totals, entry) => ({
        amount: totals.amount + entry.amountDelta,
        miles: totals.miles + entry.milesDelta,
        rides: totals.rides + entry.rideCreditsDelta,
      }),
      { amount: 0, miles: 0, rides: 0 },
    );

    const storedPaymentMethodSummaries = user.customerProfile.storedPaymentMethods.map<PaymentMethodSummary>((method) => ({
      id: method.id,
      label: `${method.brand?.toUpperCase() ?? "CARD"} •••• ${method.last4 ?? "0000"}`,
      brand: method.brand ?? undefined,
      last4: method.last4 ?? undefined,
      expMonth: method.expMonth ?? undefined,
      expYear: method.expYear ?? undefined,
      isDefault: method.isDefault,
    }));

    const stripePaymentMethods =
      storedPaymentMethodSummaries.length > 0
        ? storedPaymentMethodSummaries
        : await listStripePaymentMethodSummaries(user.customerProfile.stripeCustomerId);

    const paymentMethods = stripePaymentMethods.map((method) => method.label);
    const walletBalance = Number(user.customerProfile.walletBalanceCache) + ledgerTotals.amount;
    const milesRemaining = (latestSubscription?.remainingMiles ?? 0) + ledgerTotals.miles;
    const rideCreditsRemaining = (latestSubscription?.remainingRideCredits ?? 0) + ledgerTotals.rides;

    const customerProfile: CustomerProfile = {
      id: user.customerProfile.id,
      user: {
        id: user.id,
        name: user.fullName,
        email: user.email,
        role: user.role as CustomerProfile["user"]["role"],
        phone: user.phone ?? "",
      },
      firstName: user.customerProfile.firstName ?? user.firstName ?? undefined,
      lastName: user.customerProfile.lastName ?? user.lastName ?? undefined,
      profileImageUrl: user.profileImageUrl ?? undefined,
      membershipStatus:
        user.customerProfile.membershipTier === "BLACK"
          ? "BLACK"
          : user.customerProfile.membershipTier === "SIGNATURE"
            ? "SIGNATURE"
            : "STANDARD",
      blackCardHolder: user.customerProfile.isBlackCardHolder,
      savedAddresses: user.customerProfile.savedAddresses.map(toAddress),
      savedRoutes: user.customerProfile.savedRoutes.map(toSavedRoute),
      paymentMethods,
      paymentMethodSummaries: stripePaymentMethods,
      preferences: {
        temperature: preferences.temperature ?? "",
        music: preferences.music ?? "",
        beverage: preferences.beverage ?? "",
        notes: preferences.notes ?? "",
      },
      corporateAccountName: user.customerProfile.corporateAccount?.name ?? undefined,
      walletBalance,
      milesRemaining,
      rideCreditsRemaining,
      notes: user.customerProfile.notes ?? user.customerProfile.specialPickupNotes ?? undefined,
      stripeCustomerId: user.customerProfile.stripeCustomerId ?? undefined,
      createdAt: user.customerProfile.createdAt.toISOString(),
      updatedAt: user.customerProfile.updatedAt.toISOString(),
    };

    const membershipSubscription: MembershipSubscription = latestSubscription
      ? {
          id: latestSubscription.id,
          planId: latestSubscription.membershipPlan.id,
          planName: latestSubscription.membershipPlan.name,
          status: latestSubscription.status as MembershipSubscription["status"],
          monthlyPrice: Number(latestSubscription.membershipPlan.monthlyPrice),
          nextBillingDate: latestSubscription.currentPeriodEnd.toISOString(),
          remainingMiles: milesRemaining,
          remainingRideCredits: rideCreditsRemaining,
          rolloverMiles: latestSubscription.rolloverMiles,
          perks: Array.isArray(latestSubscription.membershipPlan.perksJson)
            ? latestSubscription.membershipPlan.perksJson.map(String)
            : [],
          preferredRateMultiplier: latestSubscription.membershipPlan.preferredRateFactor,
          autoRenew: latestSubscription.autoRenew,
          ledger: latestSubscription.ledgerEntries.map(toWalletEntry),
        }
      : emptyMembershipSubscription;

    const bookings = user.customerProfile.bookings.map(toBooking);

    return {
      customerProfile,
      bookings,
      membershipSubscription,
      mode: "database" as const,
    };
  } catch {
    return {
      customerProfile: createEmptyCustomerProfile(session.email),
      bookings: [],
      membershipSubscription: emptyMembershipSubscription,
      mode: "empty" as const,
    };
  }
}

export async function updateCurrentCustomerProfile(input: {
  name: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  profileImageUrl?: string | null;
  paymentMethods: string[];
  preferences: CustomerProfile["preferences"];
  savedAddresses: CustomerProfile["savedAddresses"];
  savedRoutes?: CustomerProfile["savedRoutes"];
  notes?: string;
}) {
  const session = await getServerSession();

  if (!session.userId || !process.env.DATABASE_URL) {
    throw new Error("Database profile updates are not configured.");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      customerProfile: true,
    },
  });

  if (!user?.customerProfile) {
    throw new Error("No customer profile found for the current session.");
  }

  const customerProfileId = user.customerProfile.id;
  const derivedFirstName = input.firstName?.trim() || input.name.trim().split(" ")[0] || "";
  const derivedLastName = input.lastName?.trim() || input.name.trim().split(" ").slice(1).join(" ");

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        fullName: input.name.trim(),
        firstName: derivedFirstName || null,
        lastName: derivedLastName || null,
        phone: input.phone.trim(),
        profileImageUrl: input.profileImageUrl?.trim() ? input.profileImageUrl : null,
      },
    });

    await tx.customerProfile.update({
      where: { id: user.customerProfile!.id },
      data: {
        firstName: derivedFirstName || null,
        lastName: derivedLastName || null,
        notes: input.notes?.trim() || null,
        specialPickupNotes: input.notes?.trim() || null,
        preferencesJson: {
          temperature: input.preferences.temperature,
          music: input.preferences.music,
          beverage: input.preferences.beverage,
          notes: input.preferences.notes,
        },
      },
    });

    await tx.savedAddress.deleteMany({
      where: { customerProfileId },
    });

    if (input.savedAddresses.length) {
      await tx.savedAddress.createMany({
        data: input.savedAddresses.map((address) => ({
          customerProfileId,
          label: address.label,
          kind: address.kind ?? "OTHER",
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          region: address.region,
          postalCode: address.postalCode,
          airportCode: address.airportCode,
        })),
      });
    }

    await tx.savedRoute.deleteMany({
      where: { customerProfileId },
    });

    if (input.savedRoutes?.length) {
      await tx.savedRoute.createMany({
        data: input.savedRoutes.map((route) => ({
          customerProfileId,
          label: route.label,
          pickupAddress: route.pickupAddress,
          dropoffAddress: route.dropoffAddress,
          kind: route.kind ?? "CUSTOM",
        })),
      });
    }
  });

  return getCurrentCustomerPortalData();
}
