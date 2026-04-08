# StRide On Vercel + Neon

This is the recommended deployment path for StRide.

It gives you:
- fast Next.js hosting on Vercel
- managed PostgreSQL on Neon
- easy custom domain connection
- a clean path to add Stripe, Google Maps, and auth

## Architecture

### Web app

- Vercel hosts the Next.js app

### Database

- Neon hosts PostgreSQL

### ORM

- Prisma connects the app to Neon through `DATABASE_URL`

### External services

- Stripe for payments
- Google Maps for autocomplete, geocoding, and directions
- OpenAI for concierge AI

## Step 1: Create The Neon Database

1. Go to [https://neon.tech](https://neon.tech)
2. Create a new project
3. Create a production database
4. Copy the pooled connection string

It should look like:

```bash
postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
```

Use that as:

```bash
DATABASE_URL="postgresql://..."
```

## Step 2: Push StRide To GitHub

```bash
git init
git add .
git commit -m "Prepare StRide for Vercel + Neon"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

## Step 3: Import Into Vercel

1. Go to [https://vercel.com](https://vercel.com)
2. Import the GitHub repository
3. Framework preset: `Next.js`
4. Root directory: project root
5. Keep install command as:

```bash
npm install
```

6. Keep build command as:

```bash
npm run build
```

## Step 4: Add Vercel Environment Variables

Add these in Vercel project settings:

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

### Example production values

```bash
NEXT_PUBLIC_APP_URL=https://ridestride.com
NEXTAUTH_URL=https://ridestride.com
```

### Important

Use a long random value for:

```bash
NEXTAUTH_SECRET
```

## Step 5: Prisma On Vercel + Neon

The repo now includes a `postinstall` script so Prisma Client is generated during install.

Useful scripts:

```bash
npm run prisma:generate
npm run prisma:deploy
```

For Neon production:

```bash
npm run prisma:deploy
```

If you want seed data in staging only:

```bash
npm run prisma:seed
```

Do not seed demo data into production unless you intentionally want demo content visible.

## Step 6: Connect The Domain

Example:
- `ridestride.com`
- `www.ridestride.com`

In Vercel:
1. Open your project
2. Go to `Settings > Domains`
3. Add your domain
4. Follow the DNS instructions

## Step 7: Recommended First Production Test

After the first deployment:

1. Open the production homepage
2. Open `/customer/book`
3. Type a real address
4. Verify autocomplete works
5. Verify fare estimate works
6. Submit a booking
7. Confirm the admin page can see the booking
8. Confirm the contact form stores a request

## Step 8: What Still Needs Production Wiring

This repo is close, but these areas still need a final production pass:

### Auth

Current:
- demo session entry

Next:
- Auth.js or Clerk

### Persistence

Current:
- some UI still reads demo arrays

Next:
- move booking, driver, membership, and approval reads/writes into Prisma

### Payments

Current:
- Stripe-ready placeholder behavior

Next:
- live PaymentIntent / Checkout Session creation
- Stripe webhooks for payment state sync

### Notifications

Next:
- email booking confirmations
- SMS ride updates
- admin assignment alerts

## Step 9: Best Immediate Engineering Order

1. Vercel deploy
2. Neon production database
3. Prisma migrate deploy
4. Auth integration
5. Persist bookings and approvals
6. Stripe live checkout
7. Notifications

## Step 10: If You Want The Cleanest Production Launch

I recommend doing:

1. staging first on `staging.ridestride.com`
2. separate Neon staging database
3. test Stripe keys
4. production only after booking, admin dispatch, and support flows are stable
