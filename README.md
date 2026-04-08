# C&R Roll-Off Platform

Production-ready roll-off booking and operations app for C&R Container Services, built to deploy on Vercel with Supabase Postgres, Supabase Auth, Supabase Storage, Prisma, and Stripe.

## Main product routes

- `/` marketing homepage
- `/book` instant quote and booking flow
- `/portal` customer portal
- `/admin-portal` office/admin portal
- `/dispatch` dispatch board
- `/driver-mobile` driver workflow
- `/assets` asset tracking
- `/crm` CRM and quote management
- `/billing` invoicing and payments
- `/reports` reporting dashboard
- `/settings` pricing rules, service zones, and permissions
- `/contractors` contractor multi-site dashboard
- `/platform-blueprint` architecture, flows, schema direction, API planning, permissions, and launch checklist

## Current implementation direction

This repo supports two connected layers:

1. Public customer experience:
   - customer booking
   - instant quote
   - customer portal access
   - payments
   - profile photo and document upload support

2. Internal operations workspace:
   - dashboard
   - dispatch
   - driver mobile
   - orders
   - customers
   - billing / invoices
   - fleet / assets
   - reporting
   - settings

## Production stack

- Frontend: Next.js App Router on Vercel
- Database: Supabase Postgres via Prisma
- Auth: Supabase Auth
- Uploads: Supabase Storage
- Payments: Stripe Checkout + webhook sync

## Data and schema

- Live application schema:
  - `prisma/schema.prisma`
- Supabase auth linkage migration:
  - `prisma/migrations/20260406190000_supabase_auth_links/migration.sql`
- Supabase/Vercel deployment guide:
  - `docs/supabase-vercel-deployment.md`

## Runtime behavior

- When Supabase + Postgres env vars are configured, the live waste flows use Prisma-backed data and Supabase auth/storage
- JSON fallback remains available only when `ALLOW_JSON_FALLBACK=true`
- For production deployments, set `ALLOW_JSON_FALLBACK=false`

## Architecture and deployment docs

- Product blueprint:
  - `docs/rolloff-platform-blueprint.md`
- Production deployment:
  - `docs/supabase-vercel-deployment.md`
- In-app blueprint route:
  - `/platform-blueprint`

## Local development

```bash
npm install
npm run dev
```

Preview:

```bash
npm run build
npx next start --hostname 127.0.0.1 --port 3003
```

## Launch checklist summary

- configure Supabase project and storage buckets
- set Vercel environment variables
- run Prisma migrations against Supabase
- seed the initial company, roles, and staff data
- create matching Supabase Auth users for ops staff
- set `ALLOW_JSON_FALLBACK=false`
- register Stripe webhook
- verify booking -> dispatch -> driver -> invoice flow

Read the full checklist in:

- `docs/supabase-vercel-deployment.md`
