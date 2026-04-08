# Supabase + Vercel Deployment Guide

This app is now structured for:

- Vercel-hosted Next.js frontend
- Supabase Postgres for Prisma-backed data
- Supabase Auth for customer and ops login
- Supabase Storage for profile photos, booking photos, and document uploads

## 1. Current app audit

### Already backend dependent

- Booking creation
  - `app/api/waste/bookings/route.ts`
  - Persists customer, jobsite, order, line items, invoice, activity logs through `lib/waste-db.ts`
- Ops dashboards and dispatch
  - `/ops/dashboard`
  - `/ops/orders`
  - `/ops/dispatch`
  - `/ops/driver-mobile`
  - Read live Prisma-backed order, assignment, invoice, and activity data
- Payment state
  - Stripe checkout route and webhook sync write to Prisma-backed `Invoice` and `Payment`
- Customer profile
  - Profile edits persist through `app/api/waste/profile/route.ts`

### Previously frontend/local-demo dependent, now upgraded

- Ops login
  - Uses Supabase Auth when Supabase env vars are configured
- Customer portal login
  - Supports Supabase sign-in and customer self-activation from a real order number
- Profile photo upload
  - Uses Supabase Storage when configured
- Site photo upload
  - Uses Supabase Storage when configured
- Document upload
  - New route: `app/api/waste/documents/route.ts`

### Still intentionally transitional

- JSON fallback remains available only when `ALLOW_JSON_FALLBACK=true`
- Legacy non-waste transport routes are still present in the repo but are not the production target
- Staff invite/reset UX is not fully rebuilt around Supabase Auth yet; first deployment should provision ops users in Supabase Auth and match them by email to Prisma `User` records

## 2. Auth model

The app now uses this production auth pattern:

- Supabase Auth is the identity layer
- Prisma remains the application data layer
- Prisma `User.authUserId` links staff auth users to app users
- Prisma `Customer.authUserId` links customer auth users to customer records

### Role behavior

- Customers
  - Sign in through `/portal-access`
  - First-time customers can create a portal login from an existing order number
- Admin / Dispatcher / Office Staff / Driver
  - Sign in through `/ops/login`
  - First successful Supabase login links by email to the matching Prisma `User`

## 3. Database setup

### Use Supabase connection strings

Set these in Vercel and local `.env.local`:

- `DATABASE_URL`
  - Supabase pooled connection string
- `DIRECT_URL`
  - Supabase direct connection string

### Run Prisma migrations

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

### Required schema additions included in this repo

- `User.authUserId`
- `Customer.authUserId`

Migration file:

- `prisma/migrations/20260406190000_supabase_auth_links/migration.sql`

## 4. Supabase project setup

### Auth

In Supabase:

1. Create a new project
2. Enable Email auth
3. Set your site URL to your Vercel deployment URL
4. Add redirect URLs for:
   - local: `http://localhost:3000`
   - production: your Vercel app URL

### Storage

Create two buckets:

- `profile-photos`
- `waste-uploads`

Recommended first launch setup:

- mark both buckets public
- keep upload operations server-side only

That matches the current implementation, which stores public URLs in Prisma.

## 5. Environment variables

Add these to Vercel project settings and `.env.local`:

```bash
NEXT_PUBLIC_APP_URL=
DATABASE_URL=
DIRECT_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET_PROFILE_PHOTOS=profile-photos
SUPABASE_STORAGE_BUCKET_WASTE_UPLOADS=waste-uploads
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
ALLOW_JSON_FALLBACK=false
```

## 6. Vercel deployment steps

1. Push this repo to GitHub
2. Import the project into Vercel
3. Add all environment variables above
4. Set build command to:

```bash
npm run build
```

5. Set install command to:

```bash
npm install
```

6. Set output to the default Next.js output
7. Deploy

## 7. Staff account setup

### Prisma seed

Seeded app records create staff users and roles in Prisma.

### Supabase Auth

Create matching auth users in Supabase Auth for:

- admin
- dispatcher
- driver
- office staff

The email address must match the Prisma `User.email`.

On first login, the app links the Supabase auth user to the Prisma user through `authUserId`.

## 8. Customer account setup

Customers do not need to be pre-created in Supabase Auth.

Flow:

1. Customer books a dumpster
2. Booking creates the Prisma `Customer` + `Order`
3. Customer goes to `/portal-access`
4. Customer creates a portal login using booking email + order number + password
5. App links the Supabase auth user to `Customer.authUserId`

## 9. Upload support

### Implemented now

- Profile photo upload
- Booking site photo upload
- General document upload

Routes:

- `app/api/waste/profile/route.ts`
- `app/api/waste/bookings/route.ts`
- `app/api/waste/documents/route.ts`

## 10. Protected app surfaces

### Public/customer

- `/`
- `/book`
- `/portal-access`
- `/t/[tenant]/portal`

### Internal ops

- `/ops/login`
- `/ops/dashboard`
- `/ops/orders`
- `/ops/dispatch`
- `/ops/driver-mobile`
- `/ops/invoices`

## 11. Deployment checklist

### Must be complete before launch

- Create Supabase project
- Set all env vars in Vercel
- Run Prisma migrations against Supabase
- Seed company, roles, staff, sizes, assets, and sample ops data
- Create matching Supabase auth users for ops staff
- Create storage buckets
- Register Stripe webhook for:
  - `/api/waste/payments/webhook`
- Set `ALLOW_JSON_FALLBACK=false`
- Verify login on:
  - `/ops/login`
  - `/portal-access`
- Verify booking creation appears in:
  - `/ops/orders`
  - `/ops/dispatch`
- Verify driver assignment appears in:
  - `/ops/driver-mobile`
- Verify payment webhook updates invoice and order state
- Verify uploads succeed for:
  - profile photos
  - booking site photos
  - order/customer documents

### Strongly recommended next

- Replace public storage buckets with private buckets plus signed URL helpers
- Add Supabase password recovery UI for customer and ops users
- Add email sending for portal activation and ops password recovery
- Remove remaining legacy transport routes from production build
- Add Playwright tests for booking -> dispatch -> driver -> payment flows
