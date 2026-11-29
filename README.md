# GameHub Manager

A mobile-friendly gaming café operations dashboard built with React, TypeScript, Vite, Tailwind CSS and Supabase.

**Production:** https://gamehub-manager-ten.vercel.app  
**Source:** https://github.com/anasnavas3-pixel/gamehub-manager

## What is included

- Owner and manager staff workspaces with database-enforced business separation.
- PC, PlayStation and Xbox station management.
- Timed gaming sessions, pause/resume, session extension and checkout.
- Paid and pending transaction tracking, payment collection and printable billing flows.
- Customer directory, membership plans, inventory and expenses.
- Revenue dashboard, reports and operational status views.
- Windows PC agent pairing over outbound HTTPS, heartbeat and queued lock commands.
- Device pairing codes are short-lived and single-use; agent credentials are stored as hashes.
- Console sessions use timers and manager confirmation. The app does not cut console power or issue undocumented shutdown commands.

## Roles and customer access

- **Owner:** full business workspace access and owner-only business settings.
- **Manager:** day-to-day stations, sessions, billing, customer directory, memberships, inventory, expenses, reports and device controls.
- **Customer records:** staff-managed contact records. New staff-entered records are deliberately not linked to a staff login.
- **Customer self-service portal:** not included yet. There is currently no customer booking, account-claim, loyalty or receipt portal.
- **Staff invitation screen:** not included yet. Manager authorization is enforced in database policies, but an owner-facing invite/manage-staff workflow still needs to be built.

Do not create customer accounts through the staff sign-up flow. Sign-up currently creates an owner workspace account.

## Local development

Requirements: Node.js 22 and npm.

```bash
npm ci
npm run typecheck
npm run lint
npm run build
npm run dev
```

Configure these Vite environment variables in a local `.env` file:

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Only the public anon/publishable key belongs in the browser app. **Never put a Supabase service-role key in Vite variables, source code, GitHub, or the Windows agent.**

## Database and deployment

- Production Supabase project is configured separately from the app source.
- The tracked SQL migrations under `supabase/migrations/` cover device control, pending payment collection, RLS/performance hardening and private authorization helpers.
- The original core application schema predates the current tracked migration set. A complete clean-room database bootstrap migration/export is still required before claiming that a brand-new Supabase project can be provisioned from this repository alone.
- Vercel deploys the `main` branch to the production URL above.
- GitHub Actions checks TypeScript, ESLint, production build and publishes a self-contained Windows agent artifact.

## Windows PC agent

The Windows agent is built by GitHub Actions from `agents/windows/GameHubAgent.csproj`. It runs in the signed-in interactive Windows user session and locks the workstation when an authorized timed session expires. It is not a Windows service, kiosk shell, game launcher or anti-cheat integration.

Hardware pairing and real lock/unlock behavior must be tested on the actual café PC before enabling automatic operation. See [device integration](docs/device-integration.md).

## Current launch boundary

The production web deployment and Supabase schema are live. The software has passed cloud build/deployment checks, but physical PC/PS5/Xbox testing has not been performed. See [production readiness](docs/production-readiness.md) for the exact launch checklist and remaining work.
