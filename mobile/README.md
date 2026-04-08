# StRide iPhone App

Expo-ready iOS companion app for the StRide platform.

## Current scope

- Tab-based iPhone customer shell
- Home, booking, trip, and profile screens
- Shared luxury design direction matching the web app
- Clear place to plug in shared API contracts, auth, payments, and maps

## Run locally

After Node is installed:

```bash
cd mobile
npm install
npm run dev
```

Press `i` in the Expo terminal to open the iOS simulator, or use Expo Go for device testing.

## Recommended product architecture

- Keep the web app in the repo root using Next.js.
- Keep the iPhone app in `mobile/` using Expo Router.
- Move shared types, validation, pricing logic, API client utilities, and design tokens into a future shared package when you are ready to convert this repo into a monorepo.
- Point both apps to the same backend and PostgreSQL database so bookings, memberships, trip statuses, and notifications stay unified.

## Next mobile steps

1. Add real auth with Auth.js or Clerk plus mobile token handling.
2. Replace demo data with API client calls to the Next backend.
3. Add Apple Pay, push notifications, and native maps.
4. Add live trip updates with websockets or a pub/sub service.
