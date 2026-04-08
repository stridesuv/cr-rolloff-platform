import { AddOnSelection, BookingType, MembershipPlan, VehicleClass } from "@/types/domain";

const baseByClass: Record<VehicleClass, number> = {
  EXECUTIVE_SEDAN: 98,
  LUXURY_SUV: 168,
  EXECUTIVE_SUV: 142,
  SPRINTER: 248,
};

const perMileByClass: Record<VehicleClass, number> = {
  EXECUTIVE_SEDAN: 4.6,
  LUXURY_SUV: 7.8,
  EXECUTIVE_SUV: 6.5,
  SPRINTER: 10.2,
};

const addOnPricing = {
  concierge: 45,
  security: 180,
  childSeat: 25,
  meetAndGreet: 35,
  waitAndReturn: 60,
};

export interface EstimateInput {
  bookingType: BookingType;
  vehicleClass: VehicleClass;
  distanceMiles: number;
  durationMinutes: number;
  addOns: AddOnSelection;
  membershipPlan?: MembershipPlan;
}

export function calculateEstimate(input: EstimateInput) {
  const base = baseByClass[input.vehicleClass];
  const distanceComponent = input.distanceMiles * perMileByClass[input.vehicleClass];
  const durationComponent =
    input.bookingType === "HOURLY"
      ? Math.max(3, Math.ceil(input.durationMinutes / 60)) * 120
      : input.durationMinutes * 1.4;

  const addOnsTotal = Object.entries(input.addOns).reduce((sum, [key, enabled]) => {
    if (!enabled) return sum;
    return sum + addOnPricing[key as keyof typeof addOnPricing];
  }, 0);

  const subtotal = base + distanceComponent + durationComponent + addOnsTotal;
  const membershipMultiplier = input.membershipPlan?.preferredRateMultiplier ?? 1;
  const roundedSubtotal = Number(subtotal.toFixed(2));
  const roundedTotal = Number((subtotal * membershipMultiplier).toFixed(0));

  return {
    subtotal: roundedSubtotal,
    total: roundedTotal,
    membershipSavings: Number((roundedSubtotal - roundedTotal).toFixed(2)),
  };
}
