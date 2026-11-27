# Acceptance matrix
## Executed locally (Node 22)
`npm test`: 12 passing; no live API usage. `tsc` strict check of core/value.ts and core/search.ts passed. Results in TEST_RESULTS.txt.
- ₪3000 product / ₪500 voucher costing ₪350 => ₪2850 / ₪150 delta.
- Excluded, unknown eligibility, expiry, oversized/expensive voucher rejected; correct baseline and shipping; wrong model/unconfirmed offer rejected.
- URL safety, snippet extraction, evidence normalization/deduplication, mock HTTP provider request and provider errors.

## Implemented in source, NOT verified on real infrastructure
- Sign up/login/password reset; persistence after refresh; save goal, edit consent/watch, pause/delete; external request admission and disabled state; source retrieval/display; daily watcher after browser close; provider failure/no results; notices; personal voucher capture; manual offer comparison; user-reported outcome; responsive RTL, dark mode, reduced motion, manifest, network-only SW.
- Run schema in new Supabase project, run advisors, verify RLS with two non-admin users, test all direct API operations including ownership changes and service-only RPC, verify abuse limits (including intent deletion), test all user flows in real browsers.
- With approved live key: search a concrete product, confirm actual checkout costs and terms, run worker after closing browser, compare saved evidence and notice deduplication, test expired and paused goals. Confirm provider terms for retained evidence before enabling.

## Not implemented or not run
Full dependency install/lockfile and React build (registry DNS unavailable); real deployment, UI screenshots, Playwright/visual/mobile/install tests; live search and costs; page-level autonomous verification, AI API, semantic discovery, multiple compatible vouchers, automatic opportunity persistence and comparison, bounded retry/backoff, private file uploads, admin monitoring UI, English localization, push notifications. No production-ready claim.
