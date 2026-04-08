import { membershipPlans, vehicles } from "@/lib/data/demo";
import { calculateEstimate } from "@/lib/services/pricing";

type ConciergeMessage = {
  role: "assistant" | "user";
  content: string;
};

function parseNumberBeforeKeyword(message: string, keywords: string[]) {
  const pattern = new RegExp(`(\\d+)\\s*(?:${keywords.join("|")})`, "i");
  const match = message.match(pattern);
  return match ? Number(match[1]) : null;
}

function parsePassengers(message: string) {
  const partyMatch = /party of (\d+)/i.exec(message);
  return partyMatch ? Number(partyMatch[1]) : parseNumberBeforeKeyword(message, ["passengers?", "people", "riders?", "guests?"]);
}

function parseLuggage(message: string) {
  return parseNumberBeforeKeyword(message, ["bags?", "luggage", "suitcases?"]);
}

function parseTripType(message: string) {
  const lower = message.toLowerCase();

  if (lower.includes("airport") || lower.includes("jfk") || lower.includes("lga") || lower.includes("newark")) {
    return "AIRPORT" as const;
  }

  if (lower.includes("hourly") || lower.includes("roadshow") || lower.includes("multi-stop")) {
    return "HOURLY" as const;
  }

  return "ONE_WAY" as const;
}

function getVehicleRecommendation(message: string) {
  const passengers = parsePassengers(message) ?? 2;
  const luggage = parseLuggage(message) ?? 2;
  const tripType = parseTripType(message);

  const ranked = [...vehicles]
    .filter((vehicle) => vehicle.seats >= passengers && vehicle.luggage >= luggage)
    .sort((a, b) => {
      const score = (vehicleId: string) => {
        const vehicle = vehicles.find((entry) => entry.id === vehicleId)!;
        if (passengers >= 7 && vehicle.class === "SPRINTER") return 5;
        if (tripType === "AIRPORT" && vehicle.class === "LUXURY_SUV") return 4;
        if (tripType === "HOURLY" && vehicle.class === "EXECUTIVE_SUV") return 4;
        if (vehicle.class === "LUXURY_SUV") return 3;
        if (vehicle.class === "EXECUTIVE_SUV") return 2;
        return 1;
      };

      return score(b.id) - score(a.id);
    });

  const selected = ranked[0] ?? vehicles[0];
  const estimate = calculateEstimate({
    bookingType: tripType,
    vehicleClass: selected.class,
    distanceMiles: tripType === "AIRPORT" ? 18 : 12,
    durationMinutes: tripType === "HOURLY" ? 180 : 45,
    addOns: {
      concierge: false,
      security: false,
      childSeat: false,
      meetAndGreet: tripType === "AIRPORT",
      waitAndReturn: false,
    },
  });

  return {
    context: [
      `Vehicle fit: ${selected.label}.`,
      `Capacity: ${selected.seats} seats and ${selected.luggage} bags.`,
      `Use case: ${selected.specs?.find((item) => item.label === "Best for")?.value ?? selected.summary ?? "Premium executive travel"}.`,
      `Reference estimate: about $${estimate.total} for a typical ${tripType.toLowerCase().replace("_", " ")} before route-specific changes and optional add-ons.`,
    ].join(" "),
    suggestions: [
      `Compare ${selected.make} with another option`,
      "Should I add meet-and-greet?",
      "Explain hourly booking options",
    ],
  };
}

function getMembershipContext() {
  const lines = membershipPlans.map((plan) => {
    const savings = Math.round((1 - plan.preferredRateMultiplier) * 100);
    return `${plan.name}: $${plan.monthlyPrice}/month, ${plan.includedMiles} miles, ${plan.includedRideCredits} ride credits, around ${savings}% preferred-rate savings, perks include ${plan.perks.join(", ")}.`;
  });

  return {
    context: `Membership plans: ${lines.join(" ")} Guest one-off riders stay on standard pricing until they create an account and join a plan.`,
    suggestions: [
      "Which membership fits frequent airport rides?",
      "Explain Black Card benefits",
      "Can I book as a guest first?",
    ],
  };
}

function getAirportContext(message: string) {
  const lower = message.toLowerCase();
  const airport =
    lower.includes("jfk") ? "JFK" : lower.includes("lga") ? "LaGuardia" : lower.includes("newark") ? "Newark" : "the airport";

  return {
    context: `Airport guidance for ${airport}: recommend terminal-specific pickup details, luggage count confirmation, and meet-and-greet if the rider wants a more precise arrivals experience. Flight timing notes should be added for smoother dispatch handling.`,
    suggestions: [
      "Do I need meet-and-greet?",
      "Which SUV is best for airport luggage?",
      "Can I schedule an arrival pickup in advance?",
    ],
  };
}

function getBookingContext() {
  return {
    context:
      "Booking guidance: signed-out riders can browse the site and reserve one-off guest rides at standard pricing. Creating an account unlocks profile management, memberships, saved preferences, and customer trip access. Riders choose pickup, dropoff, schedule, vehicle, add-ons, and payment before confirmation.",
    suggestions: [
      "How does guest booking work?",
      "What happens after I create an account?",
      "Can I schedule a ride for later?",
    ],
  };
}

export function buildConciergeToolContext(message: string, messages: ConciergeMessage[] = []) {
  const lower = `${messages.map((entry) => entry.content).join(" ")} ${message}`.toLowerCase();
  const contexts: string[] = [];
  const suggestionSet = new Set<string>();

  if (/(vehicle|suv|bags|luggage|passenger|sprinter|yukon|escalade)/i.test(lower)) {
    const vehicleContext = getVehicleRecommendation(message);
    contexts.push(vehicleContext.context);
    vehicleContext.suggestions.forEach((item) => suggestionSet.add(item));
  }

  if (/(membership|black card|signature|miles|credits)/i.test(lower)) {
    const membershipContext = getMembershipContext();
    contexts.push(membershipContext.context);
    membershipContext.suggestions.forEach((item) => suggestionSet.add(item));
  }

  if (/(airport|jfk|lga|newark|terminal|meet-and-greet|meet and greet)/i.test(lower)) {
    const airportContext = getAirportContext(message);
    contexts.push(airportContext.context);
    airportContext.suggestions.forEach((item) => suggestionSet.add(item));
  }

  if (/(book|guest|sign up|account|schedule|profile|wallet|payment)/i.test(lower)) {
    const bookingContext = getBookingContext();
    contexts.push(bookingContext.context);
    bookingContext.suggestions.forEach((item) => suggestionSet.add(item));
  }

  return {
    context: contexts.join("\n\n"),
    suggestions: Array.from(suggestionSet).slice(0, 4),
  };
}
