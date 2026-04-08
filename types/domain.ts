export type UserRole = "CUSTOMER" | "DRIVER" | "ADMIN" | "CONCIERGE" | "SECURITY";
export type BookingType = "ONE_WAY" | "ROUND_TRIP" | "HOURLY" | "AIRPORT" | "CUSTOM_ITINERARY";
export type VehicleClass = "EXECUTIVE_SEDAN" | "LUXURY_SUV" | "EXECUTIVE_SUV" | "SPRINTER";
export type BookingStatus =
  | "REQUESTED"
  | "CONFIRMED"
  | "ASSIGNED"
  | "CHAUFFEUR_EN_ROUTE"
  | "ARRIVED"
  | "IN_PROGRESS"
  | "TRIP_IN_PROGRESS"
  | "COMPLETED"
  | "CANCELED";
export type ScheduleMode = "ASAP" | "SCHEDULED";
export type BillingMode = "MEMBERSHIP" | "ONE_OFF_RIDE" | "ONE_OFF_EVENT";
export type PaymentMethodType = "MEMBERSHIP_CARD" | "CARD_ON_FILE" | "STRIPE_PAYMENT_LINK";
export type PaymentStatus = "NOT_REQUIRED" | "PENDING" | "AUTHORIZED" | "PAID";

export interface NavItem {
  href: string;
  label: string;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
}

export interface Address {
  id: string;
  label: string;
  kind?: "HOME" | "WORK" | "AIRPORT" | "FAVORITE" | "OTHER";
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
  airportCode?: string;
}

export interface SavedRoute {
  id: string;
  label: string;
  pickupAddress: string;
  dropoffAddress: string;
  kind?: string;
}

export interface RidePreference {
  temperature: string;
  music: string;
  beverage: string;
  notes?: string;
}

export interface PaymentMethodSummary {
  id: string;
  label: string;
  brand?: string;
  last4?: string;
  expMonth?: number;
  expYear?: number;
  isDefault?: boolean;
}

export interface WalletLedgerEntry {
  id: string;
  entryType: string;
  description: string;
  amountDelta: number;
  milesDelta: number;
  rideCreditsDelta: number;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  user: UserSummary;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  membershipStatus: "STANDARD" | "SIGNATURE" | "BLACK";
  blackCardHolder: boolean;
  savedAddresses: Address[];
  savedRoutes: SavedRoute[];
  paymentMethods: string[];
  paymentMethodSummaries?: PaymentMethodSummary[];
  preferences: RidePreference;
  corporateAccountName?: string;
  walletBalance?: number;
  milesRemaining?: number;
  rideCreditsRemaining?: number;
  notes?: string;
  stripeCustomerId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DriverProfile {
  id: string;
  user: UserSummary;
  rating: number;
  completedTrips: number;
  vehicleId: string;
  availability: "ONLINE" | "OFFLINE" | "BREAK";
  currentLocation: string;
  documentsPending: number;
  photoUrl?: string;
  bio?: string;
  languages?: string[];
  specialties?: string[];
}

export interface Vehicle {
  id: string;
  class: VehicleClass;
  label: string;
  make: string;
  model: string;
  seats: number;
  luggage: number;
  plate: string;
  status: "ACTIVE" | "MAINTENANCE" | "INACTIVE";
  imageUrl?: string;
  summary?: string;
  features?: string[];
  specs?: Array<{ label: string; value: string }>;
}

export interface AddOnSelection {
  concierge: boolean;
  security: boolean;
  childSeat: boolean;
  meetAndGreet: boolean;
  waitAndReturn: boolean;
}

export interface BookingStop {
  id: string;
  label: string;
  address: string;
  durationMinutes: number;
}

export interface Booking {
  id: string;
  trackingCode?: string;
  customerId: string;
  type: BookingType;
  status: BookingStatus;
  pickup: string;
  dropoff: string;
  scheduledAt: string;
  passengers: number;
  luggage: number;
  vehicleClass: VehicleClass;
  estimatedFare: number;
  finalFare?: number;
  addOns: AddOnSelection;
  notes?: string;
  specialRequests?: string;
  airline?: string;
  flightNumber?: string;
  airportServiceDirection?: "ARRIVAL" | "DEPARTURE";
  stops: BookingStop[];
  driverId?: string;
  driverName?: string;
  preferredDriverId?: string;
  preferredDriverName?: string;
  vehicleLabel?: string;
  durationMinutes: number;
  distanceMiles: number;
  promoCode?: string;
  membershipApplied?: boolean;
  scheduleMode?: ScheduleMode;
  billingMode?: BillingMode;
  paymentMethodType?: PaymentMethodType;
  paymentStatus?: PaymentStatus;
  membershipPlanName?: string;
  occasionLabel?: string;
  dispatcherNotes?: string;
  stripeQuote?: StripeQuote;
}

export interface DriverLocationSummary {
  latitude: number;
  longitude: number;
  heading?: number;
  speedMph?: number;
  accuracyMeters?: number;
  label?: string;
  capturedAt: string;
}

export interface StripeQuote {
  amountDue: number;
  currency: string;
  mode: "setup" | "payment";
  status: "ready" | "not_configured";
  clientSecret?: string;
  paymentIntentId?: string;
  checkoutSessionId?: string;
  publishableKey?: string;
  note: string;
}

export interface DriverRecommendation {
  driverId: string;
  driverName: string;
  vehicleLabel?: string;
  score: number;
  reason: string;
}

export interface DispatchQueueItem {
  booking: Booking;
  recommendations: DriverRecommendation[];
}

export interface MembershipPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  includedMiles: number;
  includedRideCredits: number;
  perks: string[];
  preferredRateMultiplier: number;
  rolloverEnabled: boolean;
  badge: string;
}

export interface MembershipSubscription {
  id: string;
  planId: string;
  planName: string;
  status: "ACTIVE" | "PAUSED" | "CANCELED";
  monthlyPrice?: number;
  nextBillingDate: string;
  remainingMiles: number;
  remainingRideCredits: number;
  rolloverMiles: number;
  perks?: string[];
  preferredRateMultiplier?: number;
  autoRenew?: boolean;
  ledger?: WalletLedgerEntry[];
}

export interface TripEvent {
  status: BookingStatus;
  label: string;
  timestamp: string;
  notes?: string;
}

export interface NotificationSummary {
  id: string;
  channel: string;
  title: string;
  body: string;
  sentAt?: string;
  readAt?: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  delta?: string;
}

export interface DispatchAlert {
  id: string;
  title: string;
  detail: string;
  severity: "high" | "medium" | "low";
}

export interface MapEstimate {
  provider: "google" | "demo";
  distanceMiles: number;
  durationMinutes: number;
  routeLabel: string;
}

export type ApprovalStatus = "ACTIVE" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

export interface AccountApplication {
  id: string;
  role: "CUSTOMER" | "DRIVER" | "SECURITY";
  fullName: string;
  email: string;
  phone: string;
  city: string;
  status: ApprovalStatus;
  submittedAt: string;
  notes?: string;
  experienceSummary?: string;
  vehiclePreference?: string;
  licenseClass?: string;
  securityLicense?: string;
  backgroundCheckConsent?: boolean;
  approvedByAdmin?: string;
}
