# Israeli compliance readiness — 27.11.2026
This is an engineering checklist, not a legal opinion or a claim of compliance. Service is in testing.
## Implemented
- Hebrew privacy disclosure and terms in account entry and profile; explicit external search consent, named processors, optional Push opt-in, no personal content in notifications.
- Common URL/email/mobile-number minimization before sending queries; not a comprehensive PII filter.
- Owner RLS, server-only secrets, authenticated quota API, private rights requests, accessible account-data export (available application tables; not a complete statutory response).
- Accessible form labels, keyboard focus, skip link, responsive RTL, OS reduced motion, truthful progress; preliminary accessibility statement, not certified AA.
## Launch blockers / operational actions
- Confirm and publish actual data controller's legal name and public contact; assign responsible operator to support_requests and handle access/correction/deletion requests under applicable deadlines. Provide accessible non-login contact. No fabricated contact.
- Determine data classification/security level, retention schedule and deletion procedures including processors/backups, vendor contracts and permitted international transfers, incident response, access reviews, documentation, training, registration/notification/DPO applicability. Supabase leaked-password warning remains; rotate exposed search key.
- Conduct real keyboard, screen reader, zoom, contrast and mobile assessment against current Israeli standard 5568 and applicable service accessibility regulations; remediate and update statement. Determine any exemption based on real circumstances; do not assume one.
- If introducing payments, marketing, affiliate commissions or consumer transactions, review applicable Consumer Protection and communications law, cancellation and disclosure obligations. Push currently service notifications only.
## Official resources
https://www.gov.il/he/pages/duty_to_notify
https://www.gov.il/he/pages/manager_duties
https://www.gov.il/he/pages/sguide_tikon13_professional_new
https://www.gov.il/he/pages/data_security_guide
https://www.gov.il/he/pages/data_security_guide?chapterIndex=17
https://main.knesset.gov.il/APPS/legislation/main/laws/2000234
https://www.gov.il/he/pages/website_accessibility
https://www.gov.il/he/pages/declaration_website_accessibility

## CREATE addition
Owner explicitly approves public brief for bearer-link recipients; no user identity or reservation price disclosed by API. Quotes are retained for owner until deletion; recipients can submit without account, seller identity unverified. Need external support/contact, retention policy, moderation, abuse controls and legal review before expanding beyond invited test users.
