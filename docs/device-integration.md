# GameHub device integration (Wi-Fi-only)

## Supported device behavior

| Device | Integration | Expiry behavior |
| --- | --- | --- |
| Windows gaming PC | Paired Windows agent over outbound HTTPS | Agent caches the latest deadline and locks the Windows workstation at expiry; no power cut |
| PlayStation 5 | GameHub timer only | Manager confirms expiry and safely shuts down using the console UI |
| Xbox Series X/S | GameHub timer only | Manager confirms expiry and safely shuts down using the console UI |

Console remote power control is not enabled. No undocumented console protocol, hard power cut, relay, or smart plug is used.

## Network topology

- All devices use the café Wi-Fi.
- Each Windows agent makes outbound HTTPS requests only; no inbound router port-forwarding is required.
- Prefer a dedicated staff/device Wi-Fi network or VLAN. Do not expose device-control services to guest Wi-Fi.
- The Windows agent needs internet access to receive commands. It caches the latest known expiry locally so a temporary internet outage does not extend an already-started session.
- If the manager extends a session while the PC is offline, the PC may still lock at the previous cached deadline. This is intentionally fail-safe; reconnect the agent and start/refresh the session before the old deadline.

## Pairing and authentication

1. An owner or manager selects a PC station in GameHub and requests a pairing code.
2. The server creates a random, single-use code valid for five minutes.
3. The Windows agent generates its own high-entropy credential and exchanges it for the one-time code.
4. Only a SHA-256 hash of the agent credential is stored in the server-only `device_agent_credentials` table.
5. Every subsequent agent request is scoped to that device. Re-pairing rotates its credential.
6. Pairing codes and agent credentials are never exposed through normal table reads.

The Edge Function validates staff JWTs for pairing creation. Device requests use a separate random bearer credential. Never embed a Supabase service-role/secret key in a browser bundle, agent, or gaming PC.

## Session expiry

- A new timed session stores `booked_minutes`, `expires_at`, and `expiry_action`.
- The Windows agent polls every five seconds and caches the most recent expiry locally.
- At five minutes and one minute remaining, the current early agent logs warnings; a visible customer-facing countdown overlay is not implemented yet.
- At expiry, the agent locks the Windows workstation and the server finalizes the session with a **pending** transaction for manager checkout. It does not mark payment as collected.
- A manager can add 15 minutes before expiry. The agent receives the revised deadline on its next heartbeat.
- Pausing clears the expiry deadline; resuming calculates a new deadline from the remaining purchased minutes.
- A manager can also queue a manual lock request from Device Control. Windows intentionally requires an authorized local sign-in to unlock a locked workstation; GameHub does not bypass Windows security.
- PS5 and Xbox sessions use the same timer fields but remain manager-confirmation only. Their expiry is visible in the station screen; GameHub does not send a shutdown command to the console.

## Windows agent

The early agent is in `agents/windows`. It must run in the interactive Windows customer account, not as a Windows service. See `agents/windows/README.md` for build and pairing steps.

For production use, create a dedicated standard Windows account, restrict local access, and consider Windows Assigned Access / kiosk configuration. The first agent uses Windows workstation locking; it is not a game launcher, anti-cheat integration, or a hardened kiosk shell.

## Delivery status

1. Database schema and command queue: prepared in the Supabase migration.
2. Device Control page and one-time pairing flow: implemented in the feature branch.
3. Edge Function: source implemented; deploy only after the migration is applied.
4. Windows agent: source implemented; it still needs a Windows build and a real test PC.
5. Console control: manual confirmation only.
6. Production rollout: pending migration review, deployment, and physical device testing.
