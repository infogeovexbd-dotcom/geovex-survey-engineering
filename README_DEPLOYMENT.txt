GEOVEX SURVEY & ENGINEERING — PHASE 1 PACKAGE
Scope: Public website for Survey + Soil Testing. Training is intentionally deferred from the public website.

FILES
- index.html, styles.css, app.js: public website
- admin.html, admin.js: existing Supabase admin dashboard retained
- config.js: existing Supabase project URL and publishable browser key
- wrangler.toml: Cloudflare Workers static assets configuration

IMPORTANT BEFORE DEPLOYMENT
1. This package is prepared for review; do not overwrite the live production site until tested.
2. The Admin Panel depends on the existing Supabase Auth, profiles.role='admin', and the existing services, projects, courses, inquiries tables.
3. Do NOT run either SQL schema file blindly. Existing project schemas may conflict.
4. The public site uses the existing services/projects/inquiries tables. Soil investigation copy describes coordination with qualified providers where required; it does not claim GEOVEX owns a laboratory.
5. Keep config.js private to this project. Its publishable key is intended for browser use, but Supabase Row Level Security must remain correctly configured. Never put a service_role key in frontend files.
6. Test public inquiry submission, admin sign-in, service/project CRUD, and inquiry viewing before production deployment.

DEPLOYMENT
Upload the contents of this folder (not the enclosing folder) to a separate test deployment first. Verify both / and /admin.html. Only then promote to production.
