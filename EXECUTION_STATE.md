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
