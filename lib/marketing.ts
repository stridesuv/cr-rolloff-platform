export interface MarketingService {
  slug: string;
  label: string;
  title: string;
  summary: string;
  hero: string;
  highlights: string[];
  scenarios: string[];
  seoTitle: string;
  seoDescription: string;
}

export interface CityLandingPage {
  slug: string;
  city: string;
  neighborhoodLabel: string;
  title: string;
  summary: string;
  hero: string;
  idealFor: string[];
  faq: Array<{ question: string; answer: string }>;
  seoTitle: string;
  seoDescription: string;
}

export const marketingServices: MarketingService[] = [
  {
    slug: "airport-transfers",
    label: "Airport transfers",
    title: "Airport transfers that feel private, timed, and executive.",
    summary:
      "JFK, LaGuardia, Newark, and private aviation pickups are managed with terminal detail, real-time awareness, and discreet meet-and-greet execution.",
    hero:
      "Built for luggage-heavy airport days, early departures, delayed arrivals, and clients who need curbside precision without rideshare uncertainty.",
    highlights: [
      "Terminal-specific pickup planning and meet-and-greet support",
      "Flight-aware operational notes for assistants and dispatch",
      "Luxury SUV capacity for airport clients, families, and executives",
      "Optional concierge coordination for schedule changes and arrivals",
    ],
    scenarios: ["JFK executive arrival", "LGA day-trip airport run", "Private aviation transfer", "Family airport pickup"],
    seoTitle: "Airport Black Car Service | StRide",
    seoDescription:
      "Luxury airport transfer service for JFK, LaGuardia, Newark, and private aviation with executive SUVs, chauffeur dispatch, and concierge support.",
  },
  {
    slug: "corporate-travel",
    label: "Corporate travel",
    title: "Corporate travel for executives, assistants, and recurring routes.",
    summary:
      "StRide supports executive assistants, family offices, company profiles, and recurring schedules with centralized billing and dispatcher oversight.",
    hero:
      "This is the company-facing side of StRide: recurring executive pickup plans, airport routing, event transport, and polished logistics for teams that cannot miss.",
    highlights: [
      "Centralized billing and corporate profile support",
      "Recurring executive scheduling with admin dispatch visibility",
      "Driver preference and premium travel standards for repeat riders",
      "Manual approval workflows for assistants and support teams",
    ],
    scenarios: ["Roadshow day", "Board meeting transport", "Assistant-managed airport week", "Corporate hospitality"],
    seoTitle: "Executive Corporate Car Service | StRide",
    seoDescription:
      "Corporate chauffeur service for executives, assistants, family offices, and recurring business travel with centralized billing and dispatch oversight.",
  },
  {
    slug: "hourly-chauffeur",
    label: "Hourly chauffeur",
    title: "Hourly chauffeur service for open-ended premium itineraries.",
    summary:
      "Reserve StRide by the hour for roadshows, dinners, family schedules, shopping, multi-stop meetings, and flexible city movement.",
    hero:
      "When the day is not point-to-point, StRide shifts into a true chauffeur model: wait-and-return, itinerary support, and premium continuity across every stop.",
    highlights: [
      "Wait-and-return and multi-stop itinerary support",
      "Luxury SUVs suited for business days and family schedules",
      "Admin-managed dispatch with premium service standards",
      "Concierge notes and special handling attached to the reservation",
    ],
    scenarios: ["Executive roadshow", "Dinner itinerary", "Family movement", "Shopping and appointments"],
    seoTitle: "Hourly Chauffeur Service | StRide",
    seoDescription:
      "Hourly luxury chauffeur service for executive itineraries, roadshows, multi-stop days, and flexible premium city transportation.",
  },
  {
    slug: "security-transport",
    label: "Security transport",
    title: "Protected transport for high-profile and security-sensitive clients.",
    summary:
      "Optional security personnel and privacy-first handling are available for high-profile travel, celebrity transport, families, and sensitive corporate movement.",
    hero:
      "StRide is designed to feel calm, discreet, and controlled. For clients who need another layer, security support can be attached to the ride and reviewed by operations.",
    highlights: [
      "Optional security personnel add-on attached to a booking",
      "Admin-reviewed premium requests for high-profile transport",
      "Privacy-first routing and pickup note handling",
      "Driver and security approval flow managed by admin",
    ],
    scenarios: ["Celebrity movement", "Family office travel", "Sensitive event arrival", "Protected airport transfer"],
    seoTitle: "Protected Chauffeur Service | StRide",
    seoDescription:
      "Luxury chauffeur service with optional security support for high-profile clients, discreet travel, and premium protected transportation.",
  },
];

export const cityLandingPages: CityLandingPage[] = [
  {
    slug: "luxury-airport-car-service",
    city: "New York",
    neighborhoodLabel: "Lower Manhattan to all airports",
    title: "Luxury airport car service in New York for clients who move on precision.",
    summary:
      "StRide provides airport-focused black SUV transportation across Manhattan, Brooklyn, Queens, and the surrounding executive travel corridor.",
    hero:
      "For New York airport days, reliability matters more than novelty. StRide is built for terminal timing, luggage handling, and clean executive arrivals.",
    idealFor: ["JFK and LGA airport transfers", "Recurring executive airport routes", "Assistant-managed travel", "Premium family airport bookings"],
    faq: [
      {
        question: "Which airports does StRide cover in New York?",
        answer: "JFK, LaGuardia, Newark, and private aviation transfers are all part of the StRide airport service model.",
      },
      {
        question: "Can clients add meet-and-greet service?",
        answer: "Yes. Meet-and-greet is supported in the booking flow and can be paired with concierge notes for arriving passengers.",
      },
    ],
    seoTitle: "New York Luxury Airport Car Service | StRide",
    seoDescription:
      "Premium New York airport car service with luxury SUVs, chauffeur dispatch, meet-and-greet support, and executive travel reliability.",
  },
  {
    slug: "executive-car-service",
    city: "New York",
    neighborhoodLabel: "Midtown, Tribeca, Upper East Side, and beyond",
    title: "Executive car service in New York for recurring business movement.",
    summary:
      "StRide is tailored for executives, assistants, and premium recurring riders who need polished city movement without sacrificing privacy or timing.",
    hero:
      "From Midtown offices to downtown residences, StRide combines clean booking, admin dispatch, preferred chauffeur handling, and premium SUVs that fit executive travel.",
    idealFor: ["Corporate riders", "Executive assistants", "Roadshows and meetings", "Recurring membership travel"],
    faq: [
      {
        question: "Does StRide support recurring executive travel?",
        answer: "Yes. The operations platform supports recurring bookings, preferred chauffeurs, corporate billing, and dispatcher assignment workflows.",
      },
      {
        question: "Can assistants manage rides for executives?",
        answer: "Yes. The product direction includes company profiles, ride approvals, and assistant-style coordination for business accounts.",
      },
    ],
    seoTitle: "New York Executive Car Service | StRide",
    seoDescription:
      "Executive car service in New York with luxury SUVs, admin dispatch, recurring scheduling, and premium transportation for business travelers.",
  },
  {
    slug: "hourly-suv-chauffeur",
    city: "New York",
    neighborhoodLabel: "Hourly luxury SUV coverage",
    title: "Hourly SUV chauffeur service in New York for flexible premium itineraries.",
    summary:
      "Use StRide by the hour for shopping, dinners, family schedules, multiple meetings, events, and open-ended city days.",
    hero:
      "Some days are not a simple pickup and dropoff. StRide's hourly model gives premium riders a polished vehicle and chauffeur presence across the full itinerary.",
    idealFor: ["Evening roadshows", "Family movement", "Event transport", "Multi-stop business days"],
    faq: [
      {
        question: "Can StRide handle multiple stops?",
        answer: "Yes. The booking flow supports multiple stops, wait-and-return, and custom itinerary style reservations.",
      },
      {
        question: "What vehicle classes are best for hourly bookings?",
        answer: "The executive and luxury SUV classes are the core fit, especially for recurring members and luggage-ready city travel.",
      },
    ],
    seoTitle: "New York Hourly SUV Chauffeur Service | StRide",
    seoDescription:
      "Hourly SUV chauffeur service in New York for executive itineraries, multi-stop days, events, and premium flexible transportation.",
  },
];

export function getMarketingService(slug: string) {
  return marketingServices.find((service) => service.slug === slug);
}

export function getCityLandingPage(slug: string) {
  return cityLandingPages.find((page) => page.slug === slug);
}
