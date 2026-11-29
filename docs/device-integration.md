# GameHub device integration (Wi-Fi-only)

## Supported devices and safe control policy

| Device | First release | Expiry behavior |
| --- | --- | --- |
| Windows gaming PC | Paired Windows agent | Lock the customer session at expiry; never cut mains power |
| PlayStation 5 | Timer and status tracking | Notify the manager; manager confirms console shutdown |
| Xbox Series X/S | Timer and status tracking | Notify the manager; manager confirms console shutdown |

Console support remains manual until a supported, officially documented control interface is verified. GameHub must not use undocumented console protocols or smart plugs to interrupt a running console.

## Network topology

- All devices join the café Wi-Fi network.
- Each Windows PC agent makes outbound HTTPS/WSS connections only; no inbound router port-forwarding is required.
- Use a dedicated staff/device Wi-Fi network or VLAN where the router supports it. Do not expose device-control endpoints to guest Wi-Fi.
- Give each gaming device a DHCP reservation so its identity and diagnostics remain stable.
- The cloud app stores sessions and command intent. The local Windows agent enforces PC lock locally when its signed session lease expires, even during a temporary internet outage.

## Pairing and authentication requirements

1. An owner or manager registers a station in GameHub.
2. The server creates a short-lived, one-time pairing challenge.
3. The Windows agent exchanges that challenge with a server-side Edge Function.
4. The server stores only a hash of the agent credential. The agent stores its credential in Windows Credential Manager.
5. Every agent request is scoped to one device and business. Commands are validated, expire quickly, and are idempotent.
6. Revoke a device credential from GameHub if a PC is replaced or compromised.

Never embed a Supabase service-role or secret key in a browser bundle, PowerShell script, Windows agent, or gaming device.

## Session expiry rules

- A booked session stores booked duration, expiry timestamp, and expiry action.
- The PC agent receives a time-limited signed lease and enforces the deadline locally.
- At five minutes and one minute remaining, the agent displays warnings.
- At expiry, automatic PC mode locks the customer session and leaves Windows running. A manager can extend time or unlock after payment.
- PS5 and Xbox stay in manager-confirmation mode. No hard power-off, relay cut, or smart-plug cut is allowed.
- Manual manager/owner end remains available and must use the existing billing/session-end workflow.

## Delivery stages

1. Database and station model foundation (this change).
2. Device registry and owner/manager UI.
3. Server-side one-time pairing and device-scoped Edge Functions.
4. Windows agent, local lease enforcement, warning overlay and lock/unlock commands.
5. Console status/expiry notifications and tested manager-confirmation flow.
6. Hardware lab tests, offline/reconnect tests, security review and production rollout.

The database foundation does not itself control physical devices. Real control starts only after the server-side pairing service and Windows agent have been installed and tested on a dedicated test PC.
