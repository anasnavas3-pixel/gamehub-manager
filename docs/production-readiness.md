# Production readiness and launch checklist

## Verified in the cloud

- Production Vercel deployment is READY and aliased to https://gamehub-manager-ten.vercel.app.
- Supabase production project is ACTIVE_HEALTHY.
- Device-control and pending-payment migrations are applied.
- Authorization helper functions were moved out of the exposed `public` schema into `private`; RLS policies now call the private helpers.
- Membership SELECT policies were consolidated to avoid overlapping permissive policies.
- Workspace and foreign-key indexes were added.
- Supabase health advisor returned no health findings.
- The remaining security advisor findings are documented below.

## Product capabilities

| Area | Current state |
|---|---|
| Owner workspace | Available |
| Manager operations | Available; enforced by RLS |
| Owner-only settings | Available |
| Stations and timed sessions | Available |
| Billing and pending collection | Available |
| Customers and memberships | Staff-facing directory and records |
| Inventory and expenses | Available |
| Revenue dashboard and reports | Available |
| Windows PC pairing and lock agent | Implemented; physical test still required |
| PS5 / Xbox timed session handling | Timer and manager-confirmation workflow |
| Customer self-service portal | Not implemented |
| Customer account claim / booking / loyalty / receipt portal | Not implemented |
| Owner invite/manage-staff UI | Not implemented |
| Full clean-room database bootstrap | Not yet tracked |

## Required before a real café launch

1. Sign in with the actual owner account and verify the correct business workspace.
2. Configure the café name, contact details, opening hours, currency, tax and hourly rates.
3. Create and verify the real PC, PS5 and Xbox stations. The app should not be assumed to contain the café's physical station inventory.
4. Add a manager account through a controlled owner/admin process. Do not share the owner's login.
5. Verify the manager can operate sessions and billing but cannot change owner-only settings.
6. Test cash, UPI and card payment recording with small test transactions.
7. Pair one Windows PC first. Verify pairing, heartbeat, command delivery, session expiry, workstation lock and authorized Windows unlock before enabling more PCs.
8. Test PS5/Xbox expiry with a manager present. Console shutdown is intentionally manual.
9. Configure Supabase Auth leaked-password protection in the Supabase Dashboard. It is currently reported as disabled by the security advisor.
10. Export and commit the complete core database bootstrap schema before attempting a fresh project deployment.

## Security advisor notes

- `device_pairing_codes` and `device_agent_credentials` intentionally have RLS enabled and no client policies. Their access is server-only through the authenticated Edge Function; anon/authenticated table grants are revoked.
- `create_business_for_current_user` remains an authenticated SECURITY DEFINER RPC by design. It creates a business only for the caller and assigns that caller as owner. It is the one remaining SECURITY DEFINER warning in the public schema.
- Supabase Auth leaked-password protection remains a dashboard-level setting and has not been enabled by this code change.
- Performance advisor may list newly added indexes as unused until real workloads exercise them. The previous unindexed foreign-key warnings were reduced; remaining advisor output should be reviewed again after live usage.

## Hardware and customer-facing limitations

- The Windows agent is built, but it has not been paired with a physical Windows PC in this environment.
- No physical PS5 or Xbox control has been tested. The app deliberately avoids unsafe hard power cuts and undocumented console commands.
- Customer records are not customer accounts. Staff-entered contacts remain unlinked until a dedicated, verified account-claim flow exists.
- Do not advertise customer self-service booking or customer login as available yet.
- There is no in-app manager invitation screen yet; manager membership provisioning needs a controlled owner/admin workflow.

## Final status

**The staff operations application is deployed and the production database is hardened.** It is suitable for controlled owner/manager walkthroughs and staged testing. It is not yet a fully validated, customer-facing commercial launch: physical hardware testing, Auth leaked-password configuration, staff invitation UI, customer portal and clean-room database bootstrap remain outstanding.
