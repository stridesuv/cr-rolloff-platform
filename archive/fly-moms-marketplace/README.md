# Fly Moms Marketplace Archive

This folder contains the separated legacy marketplace/forum project that previously lived inside the StRide workspace.

It is archived here so:

- StRide remains the only live Next.js app in the root project
- the old marketplace cannot accidentally become the homepage again
- the legacy files are still preserved for later extraction into their own repository

## Archive preview

Run:

```bash
npm run preview:marketplace
```

Then open:

- [http://127.0.0.1:3002](http://127.0.0.1:3002)

This preview serves the archived root-static prototype files only.

## Archived code paths

- `app/`
- `components/`
- `lib/`
- `types/`
- `data/`
- `public/brand/`
- `root-static/`

If you want to revive this project later, the cleanest move is to copy this folder into its own standalone repository and give it its own package, env vars, and deployment target.
