# GameHub Windows Agent (early access)

## What it does

- Pairs one Windows gaming PC with a five-minute, single-use code from GameHub.
- Makes outbound HTTPS requests to Supabase; it does not open inbound ports.
- Sends device heartbeats and receives queued manager commands.
- Caches the latest session expiry on the PC and locks the Windows workstation at expiry, including when Wi-Fi/internet is temporarily unavailable.
- Runs as the signed-in interactive Windows user. It must not run as a Windows service because Windows services cannot reliably lock the active desktop session from Session 0.

## Requirements

- Windows 10/11, .NET 8 SDK/runtime.
- A dedicated standard Windows account for customer sessions is strongly recommended.
- Keep administrator credentials private. Do not let customers use an administrator account.
- Do not store Supabase service-role/secret keys on the PC. The publishable/anon key is designed to be public.

## Build

Open PowerShell in this folder and run:

```powershell
dotnet publish .\GameHubAgent.csproj -c Release -r win-x64 --self-contained true
```

The executable is created under `bin\Release\net8.0-windows\win-x64\publish\`.

## Pair one PC

1. In GameHub, create a PC station and open **Device Control**.
2. Choose **Pair PC** for that station. The code is valid for five minutes and can be used once.
3. Run `GameHubAgent.exe` on that exact PC.
4. Enter the Supabase project URL, the project's public publishable/anon key, and the pairing code.
5. Keep the agent running in the signed-in Windows customer account.

The agent stores its credential under `%LOCALAPPDATA%\GameHubAgent\device.json`. Restrict access to that Windows account. Re-pairing rotates the device credential.

## Session expiry behavior and limitations

- GameHub must create a fixed-duration session with an `expires_at` value. Open-ended sessions are not automatically locked.
- At five minutes and one minute remaining, the agent logs warnings. A visible customer countdown overlay is a later enhancement.
- At expiry, Windows LockWorkStation locks the Windows account. A manager must unlock it locally using the authorized Windows credentials. Windows intentionally does not permit a normal app to silently unlock a workstation.
- If a manager extends a session while the PC is offline, the cached old expiry may still lock the PC early. This is fail-safe; reconnect and start/refresh the session lease.
- If the agent is closed or the PC is powered off, no software can enforce a deadline until the agent runs again. Configure the agent to start at Windows sign-in and test restart recovery.
- This early agent does not shut down PCs, terminate games, control PS5/Xbox, or cut electrical power.

## Security

- The agent credential is generated locally and only its SHA-256 hash is stored server-side.
- Pairing codes are short-lived and single-use.
- The agent sends its credential only over HTTPS in the Authorization header.
- Never put a service-role key in the agent, a browser, or a public repository.
