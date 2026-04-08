# Roll-Off Platform Blueprint

This repository now includes a production-direction blueprint for a modern dumpster rental platform centered on:

- customer booking and payments
- dispatch and scheduling
- driver mobile workflow
- asset tracking
- customer self-service
- billing and reporting

## Core routes

- `/` marketing homepage
- `/book` instant quote and booking flow
- `/portal` customer portal
- `/dispatch` dispatcher board
- `/driver-mobile` driver route workflow
- `/assets` asset tracking
- `/crm` CRM and quotes
- `/billing` invoicing and payments
- `/reports` reporting dashboard
- `/settings` pricing, service zones, and controls
- `/contractors` multi-site contractor workspace
- `/platform-blueprint` architecture and launch planning

## Deliverables included

1. Full app architecture:
   - see `/platform-blueprint`
   - data source in `lib/rolloff-suite.ts`
2. Database schema:
   - see `prisma/schema.prisma`
3. User flows:
   - see `/platform-blueprint`
4. Wireframe-level page planning:
   - see `/platform-blueprint`
5. Production-ready UI components:
   - see `components/waste/operations-suite.tsx`
6. Seed data examples:
   - see `lib/rolloff-suite.ts`
7. Suggested API routes:
   - see `/platform-blueprint`
8. Role permissions matrix:
   - see `/platform-blueprint`
9. Suggested folder structure:
   - see `/platform-blueprint`
10. MVP launch checklist:
   - see `/platform-blueprint`

## Product direction

Phase 1 is focused on the parts that reduce manual dispatch work the fastest:

- instant quote and booking
- pricing engine
- dispatch board
- driver workflow
- customer portal
- payments
- core asset tracking

Phase 2 expands into:

- reporting
- contractor multi-site accounts
- permit prompts
- abandoned cart recovery
- live tracking
- dynamic pricing enhancements

Phase 3 adds:

- predictive suggestions
- AI support helper
- deeper automation and optimization

## Operational principles

- Keep booking under 3 minutes.
- Make dispatch changes possible in seconds.
- Push customers to self-service before they need to call.
- Keep site photos and placement notes visible across customer, dispatch, and driver views.
- Treat every pricing override, refund, and reassignment as an auditable action.
