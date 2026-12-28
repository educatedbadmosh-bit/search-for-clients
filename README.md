# Search for Clients

A responsive React + Vite website with Supabase authentication, a member dashboard, paid client listings, admin publishing, scam reports, and manual subscription verification.

## Included

- Landing page inspired by a dark, minimal SaaS aesthetic with soft violet/blue gradients.
- Login and sign-up with email/password and Terms & Conditions checkbox.
- Free dashboard with the "Clients for Today" empty state.
- Starter plan UI: ₹49 / 30 days, manually verified by admin.
- Paid member page with paid client opportunities and "Contact with our Agent".
- Admin-only panel for `educatedbadmosh@gmail.com`.
- Admin can publish free/paid leads and delete posts.
- Scam reports require a written description and at least two image files.
- Admin can accept/reject scam reports; accepting removes the associated lead.
- Supabase Row Level Security policies and private evidence buckets.

## 1. Create/configure Supabase

1. Create a Supabase project.
2. Open **SQL Editor**, create a new query, paste all of `supabase/schema.sql`, and run it.
3. In **Authentication → Providers → Email**, enable email/password sign-in.
4. If you want sign-up to continue directly without email confirmation, turn off **Confirm email** in Supabase Auth settings. This is a project setting and cannot be changed by frontend code.
5. Create/sign in to the admin account using exactly `educatedbadmosh@gmail.com`.
6. Do not add a service-role key to this project. Only the publishable/anon key belongs in the browser.

## 2. Configure the frontend

Copy `.env.example` to `.env` and fill in:

- `VITE_SUPABASE_URL`: Project URL from Supabase → Project Settings → API.
- `VITE_SUPABASE_ANON_KEY`: publishable key (or legacy anon key) from the same page.

Never use a `service_role` or secret key in a `VITE_` variable.

## 3. Run locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

The production site is generated in `dist/`.

## 4. Deploy to Cloudflare Pages

1. Upload this folder to a new GitHub repository (do not use the VOID ESPORTS repository).
2. In Cloudflare Pages, connect the new repository.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Add the two environment variables from `.env` under Pages → Settings → Environment variables.
6. Redeploy.

## Important configuration notes

- The UPI ID is intentionally not hard-coded because it was not provided in the current project brief. Add the official payment UPI ID and payment instructions to the subscription page before accepting real payments.
- The frontend currently asks members to submit a payment reference and screenshot. Admin verification activates a 30-day subscription.
- Email confirmation is controlled in Supabase Auth settings. If enabled, Supabase may require confirmation before a session is created.
- The Terms & Conditions checkbox is a consent gate, not a substitute for a complete legal policy. Replace the short on-screen summary with your final terms before launch.
- Admin access is checked in database RLS using the signed-in email claim, not merely by hiding a menu item. Keep the admin email account secure and enable MFA in Supabase where available.
- The admin can review reports and payment requests. Evidence is stored in private buckets; this starter build does not yet include an admin image-preview screen or secure signed-URL viewer.
- This starter build is a deployable foundation. Test signup, login, RLS, payment approval, report submission, and lead deletion in a separate test account before going live.
