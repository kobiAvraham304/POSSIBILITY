# POSSIBILITY
Independent purchase-opportunity product, initial source implementation. **Not deployed or production-ready.** No example data in the app. See EXECUTION_STATE.md and ACCEPTANCE_TESTS.md.

## Local setup
Requires Node 22+, npm network access, a new Supabase project, and an authenticated Netlify CLI. Never use an existing system's database. Run `npm install` (generates package-lock.json), `npm test`, `npm run build`. Copy `.env.example` to `.env` for local development only. Use only publishable key for VITE_*; never expose service role or Search API keys to build/client. `.netlify` and all secrets are ignored. Apply migration in new Supabase SQL editor after reviewing; check advisors and run two-user isolation tests. Set Supabase Auth site URL/allowed redirects to actual local/preview/production URLs, configure email confirmation and password reset delivery. Start `netlify dev` to exercise Functions; `npm run dev` alone runs UI only.

## Deploy
Authenticate CLI interactively; link the newly created `possibility-app` site (ID in EXECUTION_STATE) using `netlify link --id <site-id>`. Use `netlify deploy --build` for draft; verify visitor access. Do not publish without authorization. Run `netlify deploy --build --prod` only after tests and approval. Prefer private Git repo and Netlify Git integration for automatic previews once available. Configure environments separately; server secrets scoped Functions, public build variables scoped Builds; redeploy after env changes. `RESEARCH_ENABLED=false` until provider billing and retention terms approved. Actual provider endpoint: https://api.search.brave.com/res/v1/web/search. Search evidence retention must comply with provider agreement. Scheduled worker only on production deploy; use Netlify dashboard Run now in test environment as supported. Check `/ .netlify/functions/health` (remove space), queue and logs for status; it reports config presence, not live connectivity.

## Operational limits
1 search call per job, 12-second provider timeout, max 3/user and 20/global per rolling 24h. Scheduled worker every 5 minutes, one job per tick. Automatic daily watches expire after 30 days; failure is visible. No spending or purchases automated. No local private-data cache; auth session in sessionStorage. No AI API or independent discovery yet. Do not interpret test fixtures as external results.

## Docs
PRODUCT_SPEC.md, ARCHITECTURE.md, DECISIONS.md, ACCEPTANCE_TESTS.md, EXECUTION_STATE.md, TEST_RESULTS.txt.

## Verified purchase journey
After applying migrations in timestamp order, use npm test and npm run build (Netlify build gate runs both). Search results are hints; open source, confirm exact product/terms/price/shipping, save offer, then confirm a voucher only for that offer. Reopening the goal restores stored quotes/checks. Quotes expire after 24 hours for calculation. Research remains subject to existing per-user/system caps. Do not commit environment secrets. Production is independently deployed by Netlify from main; inspect Deploys before claiming a new release is live.
