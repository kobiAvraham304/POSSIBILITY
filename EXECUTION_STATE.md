# Execution state — 2026-11-27

- Initial source v0.1.1. Dedicated Supabase schema and RLS deployed; three migrations applied and database queue/isolation regression tests passed.
- Dedicated Netlify site created and nonsecret environment configuration saved. Research remains disabled pending server credentials and approved live search provider.
- Full Vite/TypeScript build, browser auth tests, real search and scheduled execution remain unverified. Local environment cannot install npm dependencies. Generate lockfile using network-enabled environment.
- Next: link this repository to the existing Netlify site; run build, resolve errors, test signup and data persistence, configure Auth redirect URL and server-only secrets, verify provider and quotas before enabling research.
- Operational account identifiers and detailed private logs intentionally omitted from this public repository. Never commit secrets.

## Production and provider update
- Netlify initial production build published with three functions and worker schedule every five minutes. External browser and runtime health not yet verified.
- Tavily basic search selected; 1,000 monthly credits on free plan, no automatic depth upgrade. Existing system/user daily caps remain. Store short snippets and extracted candidates subject to publisher rights. Brave adapter retained but inactive.
- Research disabled pending server-only credentials and approved provider account. No live searches or paid services activated.

## Release 0.3 audit
- Dedicated Netlify site and Supabase project retained; unrelated systems untouched. Repository remains public due to connector limitation and earlier user permission; private conversion pending. No credentials in GitHub.
- Live database inspection: 2 completed research jobs, 2 recorded requests, 16 persisted evidence rows. This proves live research and persistence, not browser E2E, provider invoice or realized savings.
- Applied transaction_specific_verification and voucher_checks_fk_index migrations. RLS/grant assertions and rollback owner/cross-owner insertion/read test passed. Security advisor: research_budget intentionally server-only; leaked-password protection disabled (pending). Performance FK index added.
- New persisted comparison journey, per-offer voucher checks, restrained editorial design; release test gate configured. Latest deploy status must be checked independently.
- Outstanding: provider secret rotation, private repository, independent AI API (cost approval/key), deeper source verification, admin authorization and screen, mobile visual/E2E, storage/private uploads, confirmed proactive watch after browser closure, user feedback measurement, lockfile, cost invoices. Do not declare product complete.

## 0.5 Radar and Web Push
- Personal radar and target-price monitoring, real target-gap visualization; portfolio allocation uses attested offers and transaction-specific voucher checks, bounded to 12 active goals and 8 vouchers, each voucher used once.
- Two concurrent basic Tavily searches (general plus public retailer-domain scoped); dedup and partial-provider success. Limit 15 jobs/24h system, 3/user/24h, 450/31 days, at most two basic requests each. No extra paid service.
- Web Push uses per-device opt-in, private VAPID key generated server-side on first request, private subscriptions, trusted provider host validation, at-most-once delivery claim, generic payload, one-minute test throttle. Server keys never returned to client. DB permission and transactional claim/idempotency checks passed; physical-device push delivery still unverified. No private content in SW cache. iOS Home Screen required. New brand SVG and PNG icons generated at build, apple-touch-icon, maskable manifest.
- Deployment/build gate and new live search still require verification. Existing 2 live jobs and 16 persisted results predate source-inspection release. No claims of new live match, actual push receipt, or proven competitive advantage.

## 0.6 Clarity and personal route
- Inspected live records: three completed jobs, four provider requests, seven page inspections with zero matches. Last query was in travel domain, unsupported by retail verification; now separate travel source routing with honest no-live-inventory label. No new live search due personal quota (3/3). Existing search results are not verified deals.
- Two push GETs failed 503, no keys/subscriptions existed. Changed key creation to native P-256 and default CJS import, prepare key before device gesture, status checks, scheduled key initialization, safe error codes. Still requires actual device enrollment and receipt test.
- Owner-scoped real quota endpoint; private rights request table, export UI, policy notice, initial accessibility measures; see COMPLIANCE_IL.md for blockers. No claim of legal conformity.
- UI includes true persisted-state timeline, checked price comparison, shortlist, and resource-aware search: public shop-domain focus and derived break-even threshold, not a quote. Additional unit tests. No paid resources. Check latest Netlify deploy and live device; do not claim verified deals or proven market differentiation.

## 0.7 Mission control
- Mission-first decision engine preserves checked above-budget offers only as conditional unlock candidates; hard constraints never relaxed. Compares against best checked ordinary offer, considers voucher opportunity cost, freshness, target and budget. Does not claim confirmed eligibility without transaction-specific confirmation.
- Reworked home, in-progress, discovery and navigation; animated decision cards, clear next step and realized self-report separated from modeled benefit. Fixed refresh overlap and offer details state. Background worker computes and records deduplicated conditional unlock signals, plus in-app notice; SQL rollback test passed after ambiguous-variable migration. Conditional Push delivery is not enabled by this migration; existing direct-match Push remains separate.
- Live pre-release audit: 3 goals, 1 asset, 0 confirmed offers, 0 realized outcomes, 0 verified search matches; 1 Push key, 1 device subscription, 1 recorded test attempt. Not proof of delivery or realized value. New live research unavailable during exhausted personal quota. Five new simulated mission tests; production build and browser/phone validation remain gates.
- No extra paid services or other projects modified. Design inspirations: Linear visual hierarchy, Monarch goal/resource model, Apple motion/reduced-motion guidance. No claim of market differentiation proven.

## 0.8 Possibility Plan
- Build a shared economic budget across up to 12 chosen active goals and eight unspent vouchers; exact bounded DP optimizes count then cost, compares ordinary-only plan and next attainable-goal threshold. Confirmed quotes and specific eligibility checks only, not live invented prices.
- Added owner-only portfolio settings and atomic complete_mission RPC, value_receipts with signed server-calculated delta, consumed voucher marker and invalidation of changed asset approvals. Prevent completed goal reactivation. SQL rollback test passed for 15000 agorot delta, one-time voucher use, cross-owner receipt isolation. New unit tests for frontier and search extraction. Existing manually reported outcomes remain separate from calculated receipts.
- Home, discovery, goal capture and value ledger UI improved; actionable source-to-quote flow; adaptive focused Tavily query from previous inspection reason, bounded to existing two requests. More flexible explicit multi-line retailer fields, same strict requirements. No new paid services.
- Pre-release production audit still had zero matched live sources, zero confirmed offers, zero realized outcomes; personal quota exhausted. No claim of realized value, market uniqueness, mobile verification, or new live research success. Verify latest deployment before release.

## 0.9 CREATE — private demand packets
- Introduced buyer-initiated private requests for one to four active goals, with manually approved public brief and optional private target derived from goal limits. Baseline from recent user-confirmed quotes, historical and conditional on matching terms. Supplier responds through unlisted seven-day bearer link; no supplier identity verification, merchant network, automatic solicitation, order or payment. A single-item response can enter manual quote confirmation; bundle responses remain separate until itemized.
- Server-only SHA-256 link hash, owner-only rows, explicit consent, three concurrent requests/five per day and ten responses per request; owner can close/delete. Stale/changed goals close or invalidate access. SQL rollback integration passed for private field exclusion, quote persistence, duplicate rejection, owner isolation and stale conditions. Four new local Node tests passed against matching core/create.ts blob, not a complete frontend build. No production supplier quotes or realized value.
- Netlify still blocked by exhausted account credits; 0.7 remains the last verified ready deployment. 0.8 and 0.9 source changes are unverified by a full production build. No paid resource authorized. Before external sharing, resolve public contact/controller identity, supplier moderation, endpoint abuse limits and compliance review.
