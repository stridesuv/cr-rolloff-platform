# Create House App

This is a standalone Create House app, separated from the older StRide codebase.

## Run

From the repo root:

```bash
npm run dev --prefix create-house-app
```

The app runs at:

- [http://127.0.0.1:3004](http://127.0.0.1:3004)

## Notes

- This folder does not import the old `app/`, `components/`, or `lib/` code from StRide.
- For convenience right now, its scripts call the parent repo’s installed Next.js binary.
- If you want full physical separation next, I can also split this into its own repo with its own `node_modules`, Prisma schema, and API routes.
