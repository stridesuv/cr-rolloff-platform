# StRide MVP Architecture

## Proposed architecture

- Frontend: Next.js App Router with server-first page composition and client islands for booking controls, live trip state, and admin filters.
- Backend: Next.js route handlers for booking, dispatch, membership, and pricing workflows. Business logic lives in `lib/services` so it can move into separate services later.
- Data: PostgreSQL with Prisma ORM. The schema is normalized around bookings, dispatch, memberships, payments, fleet, and support.
- Auth and RBAC: role-aware access model for `CUSTOMER`, `DRIVER`, `ADMIN`, and future `CONCIERGE`. The current scaffold includes mock session utilities and route guards, with clean hooks for NextAuth/Auth.js.
- Payments: Stripe-ready billing service layer for cards, membership subscriptions, one-off invoices, mileage packs, and post-trip tipping.
- Real time: booking timeline and live ride state model designed to move from polling to websockets or Pusher/Ably without changing domain models.
- Maps: provider abstraction for route estimates, airport transfer logic, ETA updates, and future geofencing.
- Mobile reuse: booking logic, role contracts, pricing, and seeded mock data are isolated in reusable `lib` modules so an Expo client can consume the same contracts later.
- iPhone app: an Expo Router app lives in `mobile/` so StRide can launch as both an online web product and a native iPhone experience.

## Route map

### Public

- `/`: premium brand landing page and role entry points
- `/auth/sign-in`: sign-in and demo role switching

### iPhone app

- `mobile/app/(tabs)/index.tsx`: mobile home and membership summary
- `mobile/app/(tabs)/book.tsx`: mobile booking entry and vehicle selection
- `mobile/app/(tabs)/trip.tsx`: live trip summary
- `mobile/app/(tabs)/profile.tsx`: profile and payment snapshot

### Customer

- `/customer/book`: booking flow, fare estimate, add-ons, vehicle selection
- `/customer/trips/[id]`: live ride tracking, driver card, trip progress, support
- `/customer/membership`: plan comparison, black card dashboard, balance view
- `/customer/profile`: saved addresses, payment methods, preferences, receipts

### Driver

- `/driver`: chauffeur dashboard, availability, jobs, earnings snapshot
- `/driver/jobs/[id]`: assignment detail, trip controls, rider notes, contact

### Admin

- `/admin`: overview metrics, active rides, revenue, dispatch alerts
- `/admin/bookings`: booking queue, assignment, status and pricing overrides
- `/admin/drivers`: chauffeur roster, documents, payouts, performance
- `/admin/fleet`: vehicle inventory, service schedule, assignment state
- `/admin/memberships`: plan catalog, subscribers, mile balances, overrides

### API

- `POST /api/estimates`
- `POST /api/bookings`
- `POST /api/bookings/[id]/assign`
- `POST /api/bookings/[id]/status`
- `GET /api/admin/overview`
- `GET /api/drivers`
- `GET /api/fleet`
- `GET /api/memberships`

## Data model summary

- `User`: identity, auth, role, contact, notification preferences.
- `CustomerProfile`: saved addresses, travel preferences, concierge flags, corporate linkage.
- `DriverProfile`: license, status, availability, payout settings, assigned vehicle.
- `Vehicle`: class, make/model, VIN, plate, active state, maintenance tracking.
- `Booking`: booking type, service level, itinerary, fare, membership application, dispatch state.
- `BookingStop`: ordered stops for multi-leg itineraries.
- `BookingAssignment`: dispatcher-to-driver assignment record and acceptance state.
- `TripStatusEvent`: immutable status timeline for requested to completed.
- `MembershipPlan`: subscription terms, monthly credits or miles, perks, pricing rules.
- `MembershipSubscription`: active subscriber state, rollover policy, Stripe link, renewals.
- `MileBalanceLedger`: auditable balance changes for included miles, overages, and pack purchases.
- `Payment`: authorization, capture, refunds, tips, provider references.
- `Invoice`: receipts, monthly corporate invoicing, PDF-ready metadata.
- `PromoCode`: promotional logic for discounts or mileage bonuses.
- `AddOn`: configurable upsells like meet-and-greet, concierge, security, or child seats.
- `Notification`: email, sms, push, and in-app delivery records.
- `CorporateAccount`: centralized billing, approval rules, rate cards.
- `CompanyEmployee`: rider membership under a corporate account.
- `SupportTicket`: lost item, incident, cancellation, or concierge request case.
- `Rating`: customer-to-driver and driver-to-rider reviews.
- `DriverDocument`: insurance, license, background check, expiry management.
- `VehicleMaintenanceRecord`: service history, reminders, inspection state.

## Feature breakdown by role

### Customer

- Auth, onboarding, saved addresses and payment methods
- Ride booking for one-way, round-trip, hourly, airport, and custom itinerary
- Add-ons, special requests, luggage, child seats, wait-and-return, multiple stops
- Membership dashboard, black card balance tracking, extra mile purchase hooks
- Live ride status, ETA, chat/call hooks, receipts, history, ratings

### Driver

- Shift availability and break mode
- Job acceptance and active assignment workflow
- Pickup notes, rider communication, trip state controls
- Vehicle assignment and document visibility
- Earnings, completed trip history, and rating summary

### Admin / Dispatcher

- Revenue and ride operations overview
- Booking queue, manual creation, pricing override, dispatching, status management
- Driver utilization, chauffeur records, document review, payouts
- Fleet inventory and maintenance reminders
- Membership plan management, subscriber adjustments, black card controls
- Support case handling, refunds, cancellation review, corporate account management

### Future Concierge

- Review premium service requests
- Coordinate errand and assistant tasks
- Manage VIP notes, approvals, and service escalations

## Phased implementation plan

### Phase 1: Core MVP

- Role-aware auth shell
- Customer booking flow with pricing estimates
- Admin dashboard with dispatch controls
- Driver dashboard with assignment and status progression
- Membership dashboard and black card balances
- Prisma schema, seed data, Stripe and maps provider interfaces
- Expo-based iPhone customer shell aligned to the web experience

### Phase 2: Operational depth

- Corporate approvals and centralized billing
- Receipts and invoice exports
- Document management workflows
- Notification delivery providers
- Concierge request approval loop

### Phase 3: Marketplace platform

- External chauffeur onboarding
- Partner fleet and white-label operator support
- Dynamic pricing and demand modifiers
- Airport geofencing and AI concierge automations
