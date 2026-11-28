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

## Release 0.3
Automated tests: exact example 300000-50000+35000=285000 agorot; delta 15000; other offer's voucher check cannot confer eligibility; expired offers/assets excluded; stronger ordinary baseline wins; shipping included. Live SQL rollback test: authenticated owner inserts quote and check, another claim cannot select either or insert a check; rolled back without test rows. Check both production build and real browser journey before marking complete. Actual live evidence count: 16 across two completed jobs. Browser reload, verified voucher flow, E2E auth/reset and install remain unverified.

## 0.5
Unit tests for no double-spend voucher portfolio, optimal allocation, expired/over-budget/unchecked/changed-condition exclusion, target gap, trusted push host validation. SQL rollback integration test verified eligible target delivery claimed once, second claim returns zero; client lacks key/read/claim privileges. This is not physical-device push testing. Check actual mobile install and permission, send test, then real qualifying watch event before declaring push verified.

## 0.8
Simulated optimizer: two 3000 ILS goals, one 500 ILS voucher with 350 ILS economic cost, shared budget 5850 ILS. Ordinary-only plan can fund one; optimized plan can fund two. At 5800 ILS, exact next threshold is 5850. Reject spent, unapproved, stale and changed-condition routes. SQL rollback integration: confirm transaction, derive 150 ILS delta, mark voucher consumed, block reuse, isolate receipt. No live purchase or cash saved verified.

## 0.9
SQL rollback integration: 2 goals with confirmed 3000+2000 ILS baseline, hidden 4500 target, synthetic 4400 quote. Public payload excludes owner, goals, target and baseline; owner can read quote, another identity cannot; duplicate URL rejected; changed requirement revokes link and subsequent quote. Local Node four tests pass for quote comparison, expiry, target hints and input/link validation. No live supplier response or deployed E2E test.

## 0.10
Four passing local core tests: Israeli deadline/time zone, six eligible historical tax-year windows as of review, source freshness, user-reported allocation, invalid amounts. Rollback integration: owner progress, cross-owner read/update isolation and invalid monetary states. Physical device, full build and actual official filing/recovery not tested.
