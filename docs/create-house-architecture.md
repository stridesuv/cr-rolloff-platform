# Create House Architecture

## Core concept

Create House is not just a booking app. It is the digital companion for a real-world creative hub where members:

- manage membership
- book studios, rooms, and event space
- discover and RSVP to events
- connect with other creatives
- hire in-house talent
- check in and navigate the space
- pay for bookings, add-ons, memberships, and services

## Brand and product feel

- luxury but modern
- dark or neutral UI
- sleek, minimal, social, and creative
- curated, exclusive, membership-based
- think Soho House for creators with startup-grade usability

## User types

1. Members
2. Guests and day-pass users
3. In-house team and admins
4. Creative service providers such as photographers, videographers, editors, engineers, designers, and stylists

## Recommended stack

- Web app: `Next.js` + `TypeScript` + App Router
- Shared component system: app-level design system with reusable primitives
- Database: `PostgreSQL`
- ORM: `Prisma`
- Auth: `Auth.js` or `Clerk`
- Payments: `Stripe`
- Storage: `S3` or `Supabase Storage`
- Realtime messaging: `Pusher`, `Ably`, or `Supabase Realtime`
- Search/discovery: PostgreSQL full-text for MVP, `Meilisearch` later
- Background jobs: `BullMQ` + `Redis`
- Analytics: `PostHog`
- Mobile expansion: `Expo` app later, sharing types and contracts from the web monorepo

## MVP feature map

### Membership

- Sign up, login, forgot password
- Membership application
- Membership approval status
- Membership tiers: Day Pass, Creator, Agency, Premium
- Profile onboarding
- Digital member card with QR
- Billing and membership management

### Home dashboard

- Welcome state
- Upcoming bookings
- Recommended events
- Suggested members to connect with
- Announcements
- Quick actions

### Booking

- Podcast room
- Cyclorama wall
- Photo studio
- Editing suite
- Meeting room
- Event space
- Availability calendar
- Time slot selection
- Add-ons and services
- Member and guest pricing
- Cancel and reschedule flows

### Community

- Member profiles
- Discovery
- Connection requests
- Direct messaging
- Ice-breaker prompts
- Privacy settings
- Members-only feed

### Events

- Event discovery
- RSVP and waitlist
- Attendee visibility controls
- Admin event publishing

### Marketplace

- Service listings
- Portfolio previews
- Quote request or fixed-price request
- Admin assignment workflow

### Admin

- Approvals
- Member management
- Booking management
- Event management
- Provider management
- Feed moderation
- Announcements
- Analytics

## Core user flows

### Membership application

1. User selects a tier
2. User creates an account
3. User completes profile and application details
4. Admin reviews and updates status
5. Approved user completes payment and onboarding

### Booking flow

1. User browses available spaces
2. User selects date, slot, and add-ons
3. User reviews member or guest pricing
4. User checks out
5. System confirms booking and sends notifications

### Event RSVP

1. User opens event details
2. User reviews capacity and attendance controls
3. User RSVPs or joins waitlist
4. User receives reminders

### Discovery and DM

1. User completes profile and tags
2. Discovery surface suggests creatives and providers
3. User connects or starts a conversation
4. Users move into project or booking collaboration

## Database schema direction

### users

- id
- email
- password_hash
- role
- status
- created_at
- updated_at

### profiles

- id
- user_id
- full_name
- headline
- bio
- city
- avatar_url
- portfolio_url
- social_links_json
- discoverable
- profile_completion

### membership_tiers

- id
- name
- slug
- monthly_price
- perks_json
- booking_discount_percent

### memberships

- id
- user_id
- tier_id
- application_status
- subscription_status
- approved_at
- renewal_at
- stripe_customer_id
- stripe_subscription_id

### spaces

- id
- name
- slug
- type
- description
- capacity
- member_rate
- guest_rate
- active

### space_add_ons

- id
- space_id
- name
- price
- provider_user_id

### bookings

- id
- user_id
- space_id
- start_at
- end_at
- status
- total_amount
- stripe_payment_intent_id
- check_in_code

### events

- id
- title
- slug
- type
- description
- starts_at
- ends_at
- location
- capacity
- ticket_price
- visibility
- created_by

### event_rsvps

- id
- event_id
- user_id
- status
- guest_count
- payment_status

### posts

- id
- author_user_id
- post_type
- body
- media_json
- visibility
- highlighted

### connections

- id
- requester_user_id
- receiver_user_id
- status

### conversations

- id
- type

### messages

- id
- conversation_id
- sender_user_id
- body
- sent_at
- read_at

### service_listings

- id
- provider_user_id
- title
- category
- description
- pricing_type
- starting_price
- active

### service_requests

- id
- requester_user_id
- service_listing_id
- booking_id
- status
- quote_amount
- deposit_amount
- assigned_to_user_id

### notifications

- id
- user_id
- type
- title
- body
- read_at
- action_url

## API route direction

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/membership/applications`
- `GET /api/membership/status`
- `GET /api/spaces`
- `GET /api/spaces/:id/availability`
- `POST /api/bookings`
- `PATCH /api/bookings/:id`
- `POST /api/bookings/:id/cancel`
- `GET /api/events`
- `GET /api/events/:slug`
- `POST /api/events/:id/rsvp`
- `GET /api/members/discover`
- `GET /api/members/:id`
- `POST /api/connections`
- `GET /api/conversations`
- `POST /api/conversations/:id/messages`
- `GET /api/services`
- `POST /api/service-requests`
- `POST /api/payments/create-membership-checkout`
- `POST /api/payments/create-booking-checkout`
- `POST /api/payments/create-event-checkout`
- `POST /api/payments/create-service-deposit`
- `GET /api/admin/metrics`
- `PATCH /api/admin/applications/:id`
- `PATCH /api/admin/bookings/:id`
- `POST /api/admin/events`
- `POST /api/admin/announcements`

## Frontend page structure

- `/`
- `/apply`
- `/login`
- `/signup`
- `/onboarding`
- `/home`
- `/book`
- `/book/:spaceSlug`
- `/bookings/:id`
- `/connect`
- `/feed`
- `/messages`
- `/events`
- `/events/:slug`
- `/services`
- `/services/:id`
- `/checkout/:type/:id`
- `/notifications`
- `/account`
- `/settings`
- `/admin`

## MVP vs phase 2

### MVP

- Auth and memberships
- Booking
- Events and RSVP
- Profiles and discovery
- Direct messaging
- Admin dashboard
- Stripe payments

### Phase 2

- Apple Wallet and Google Wallet pass issuance
- NFC tap access
- Digital house tab / credits
- Rich media feed and channel hubs
- Provider auto-matching
- Native push and mobile app
- Advanced analytics and recommendations

## What is built now in this repo

The homepage has been replaced with a creative-membership direction and an interactive product preview. The underlying codebase still contains older transport-oriented services and schemas, so the next development phase should migrate shared domain models and route handlers into the Create House entities above.
