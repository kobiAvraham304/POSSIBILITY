# Decision log
- New site name `possibility-app`; new database required, existing projects untouched.
- Hebrew RTL, mobile-first warm paper/deep green, no generic dashboard. System dark mode, reduced motion, three tabs, plain semantic forms. Motion transitions and delta reveal; CAPTURE/CONNECTION/UNLOCK bespoke animations pending.
- Only ILS purchase goals and one voucher per combination; no stacking or credit-card rewards yet. Conservatively reject excess face value and unknown eligibility.
- Brave adapter selected because documented HTTP search API supports ranked results; no key or paid plan provisioned. Search summaries are leads rather than proof. AI enrichment deferred until an approved key/cost and an evidence-grounded design exist.
- User approves the external product query and watch separately; no automatic sharing of personal assets with search provider. Query immutable after creation to avoid mixing evidence; recreate to change model. Budget, watch and consent can be edited via schema (budget editing UI pending).
- Netlify scheduled function is the single scheduler. No existing scheduled task changed.
- No fake data; all test fixtures use example.test and are not shipped into UI.

## Release 0.3 decisions
Reuse the isolated infrastructure created for this brief; no duplicate projects, no unrelated system changes. Replace the purple interface with warm editorial paper/ink/cobalt. Favor verified, persistent offers over unverified snippet-price predictions. Eligibility is per transaction rather than per voucher globally. User-attested evidence is distinct from independently verified retailer terms. AI API and paid tools remain disabled pending approval and credentials.

## 0.10
Use a small source-reviewed Israeli catalog and explicit user choices rather than another free-form chatbot. No tax eligibility decision, automated filing or banking connection. Keep source branch until full build can run; Netlify account credits exhausted. No spending authorization inferred.
