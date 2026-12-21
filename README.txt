GEOVEX Survey & Engineering — Starter Website
================================================

CONTENTS
- index.html: responsive business website and Student Portal preview
- supabase_schema.sql: starter database schema with RLS policies
- DEPLOYMENT_BN.txt: Bangla deployment instructions

IMPORTANT
The Student Login in this starter is intentionally a preview, not a live authentication system.
Do not collect student passwords or payment information until Supabase Auth, database policies,
email verification, admin role protection and server-side validation are configured.

DEPLOYMENT
1. Create a GitHub repository named geovex-survey-engineering.
2. Upload index.html and the other project files to the repository root.
3. In Cloudflare dashboard, open Workers & Pages and create a Pages project.
4. Connect the GitHub repository.
5. Build command: exit 0
6. Build output directory: /
7. Deploy. Cloudflare provides a *.pages.dev address.

Supabase free tier has limits and inactive projects can pause. Check current plan limits before
using this for real student records or business-critical data.
GEOVEX Admin deployment update
