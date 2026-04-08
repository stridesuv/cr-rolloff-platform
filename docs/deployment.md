# StRide Deployment Guide

This guide is the practical path for turning the current StRide workspace into a live website and app backend.

If you are using the recommended stack, follow the Vercel + Neon specific guide here:
- [docs/vercel-neon.md](/Users/shotbyp/Documents/New project/docs/vercel-neon.md)

## 1. Push The Repo To GitHub

From the project root:

```bash
git init
git add .
git commit -m "Initial StRide platform"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

## 2. Create A Production Database

Recommended:
- Neon
- Supabase

Create a PostgreSQL database and copy the connection string.

You will use it as:

```bash
DATABASE_URL="postgresql://..."
```

## 3. Deploy The Web App To Vercel

1. Go to [https://vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Select the root project folder
4. Framework preset: `Next.js`
5. Add environment variables before first production build

## 4. Add Production Environment Variables

Minimum recommended production set:

```bash
DATABASE_URL=
NEXT_PUBLIC_APP_URL=
NEXTAUTH_URL=
NEXTAUTH_SECRET=
GOOGLE_MAPS_SERVER_API_KEY=
NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
OPENAI_API_KEY=
```

### Suggested production values

- `NEXT_PUBLIC_APP_URL=https://yourdomain.com`
- `NEXTAUTH_URL=https://yourdomain.com`

## 5. Run Prisma In Production

After env vars are set:

```bash
npm install
npm run prisma:generate
npx prisma migrate deploy
```

If you want seed data in a staging environment:

```bash
npm run prisma:seed
```

Do not seed fake demo data into production unless you want visible demo records.

## 6. Connect Your Domain

Example:
- `ridestride.com`
- `www.ridestride.com`

In Vercel:
1. Open project settings
2. Add your domain
3. Follow the DNS instructions

Typical DNS:
- `A` record or `ALIAS` for apex/root
- `CNAME` for `www`

## 7. Replace Demo Systems

The repo is ready structurally, but these still need a production pass:

### Auth

Current:
- demo session routing

Replace with:
- Auth.js
- Clerk
- or enterprise SSO if needed

### Persistence

Current:
- many screens still read demo arrays in `lib/data/demo.ts`

Replace with:
- Prisma queries and mutations

Priority areas:
- bookings
- account applications
- driver directory
- membership balances
- leads / contact requests

### Payments

Current:
- Stripe-ready placeholder structure

Replace with:
- live Stripe PaymentIntent creation
- Checkout Session creation where appropriate
- webhook handling for payment state sync

### Maps

Current:
- Google-ready estimate + autocomplete architecture

Production setup:
- enable Places API
- enable Geocoding API
- enable Directions API
- restrict API keys by environment and domain

### Notifications

Add:
- email confirmations
- SMS updates
- admin assignment alerts
- membership renewal and low-balance notifications

## 8. Recommended Infrastructure Pairing

### Best simple stack

- Frontend: Vercel
- Database: Neon
- Auth: Auth.js
- Payments: Stripe
- Maps: Google Maps
- Email: Resend
- SMS: Twilio
- File uploads: UploadThing or S3
- Monitoring: Sentry

## 9. Launch Checklist

Before launch, verify:

- homepage loads on production domain
- booking page loads without console errors
- Google address suggestions work
- fare estimate works from real addresses
- booking submission writes to production DB
- admin can see and assign bookings
- driver can change trip status
- contact/quote form stores requests
- Stripe test flow works
- auth protects non-public routes
- custom domain and SSL are active

## 10. Staging Before Production

Recommended:

- `staging.yourdomain.com`
- separate staging database
- test Stripe keys
- test Google keys

Use staging to validate:
- admin approval flows
- booking and dispatch
- payment lifecycle
- role-based login behavior

## 11. Immediate Next Engineering Tasks

To move from preview into real production, the next engineering pass should do this:

1. replace demo data reads with Prisma data access
2. add real auth provider and protected sessions
3. implement live Stripe payment creation and webhook sync
4. persist lead/contact requests to the database
5. add production notification delivery
6. add file upload storage for driver/security approval documents

## 12. Suggested Ownership Order

If you are doing this in sequence, the safest order is:

1. deployment and domain
2. database and migrations
3. auth
4. booking persistence
5. payments
6. notifications
7. iPhone app backend hookup
