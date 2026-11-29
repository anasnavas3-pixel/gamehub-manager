import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(bytes = 32): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...data)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function randomPairCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const data = crypto.getRandomValues(new Uint8Array(12));
  return [...data].map((v) => alphabet[v % alphabet.length]).join("");
}

async function requireStaff(req: Request) {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || !anonKey) throw new Error("Sign in again to continue.");
  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error("Your sign-in has expired.");
  return data.user;
}

async function requireAgent(token: string) {
  if (token.length < 32) throw new Error("Invalid device credential.");
  const tokenHash = await sha256(token);
  const { data, error } = await admin
    .from("device_agent_credentials")
    .select("device_id,token_last4")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();
  if (error || !data) throw new Error("Device is not paired or its credential was revoked.");
  return data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST required." }, 405);
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Device service is not configured." }, 503);

  try {
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "create_pairing") {
      const user = await requireStaff(req);
      const businessId = String(body.business_id ?? "");
      const stationId = String(body.station_id ?? "");
      if (!businessId || !stationId) return json({ error: "Business and station are required." }, 400);

      const { data: member, error: memberError } = await admin
        .from("business_members")
        .select("role")
        .eq("business_id", businessId)
        .eq("user_id", user.id)
        .in("role", ["owner", "manager"])
        .maybeSingle();
      if (memberError || !member) return json({ error: "You do not have permission to pair devices." }, 403);

      const { data: station, error: stationError } = await admin
        .from("stations")
        .select("id,station_type,name,business_id")
        .eq("id", stationId)
        .eq("business_id", businessId)
        .maybeSingle();
      if (stationError || !station) return json({ error: "Station was not found in this business." }, 404);

      const family = station.station_type === "ps5" ? "ps5" : station.station_type === "xbox" ? "xbox" : "pc";
      const { data: existing } = await admin.from("gaming_devices")
        .select("id").eq("station_id", stationId).maybeSingle();

      let deviceId = existing?.id as string | undefined;
      if (deviceId) {
        const { error } = await admin.from("gaming_devices").update({
          business_id: businessId,
          device_family: family,
          connection_mode: "wifi",
          control_mode: family === "pc" ? "automatic" : "manual",
          connection_status: "unknown",
          device_label: station.name,
          updated_at: new Date().toISOString(),
        }).eq("id", deviceId);
        if (error) throw error;
      } else {
        const { data: device, error } = await admin.from("gaming_devices").insert({
          business_id: businessId,
          station_id: stationId,
          device_family: family,
          connection_mode: "wifi",
          control_mode: family === "pc" ? "automatic" : "manual",
          connection_status: "unknown",
          device_label: station.name,
        }).select("id").single();
        if (error || !device) throw error ?? new Error("Could not register device.");
        deviceId = device.id;
      }

      await admin.from("device_pairing_codes").update({ consumed_at: new Date().toISOString() })
        .eq("device_id", deviceId).is("consumed_at", null);

      const code = randomPairCode();
      const { data: pairing, error: pairingError } = await admin.from("device_pairing_codes").insert({
        device_id: deviceId,
        code_hash: await sha256(code),
        created_by: user.id,
        expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
      }).select("expires_at").single();
      if (pairingError || !pairing) throw pairingError ?? new Error("Could not create pairing code.");
      return json({ pairing_code: code, expires_at: pairing.expires_at, device_id: deviceId, family });
    }

    if (action === "pair") {
      const code = String(body.pairing_code ?? "").trim().toUpperCase();
      const agentToken = String(body.agent_token ?? "");
      if (!/^[A-HJ-NP-Z2-9]{12}$/.test(code) || agentToken.length < 32) {
        return json({ error: "Invalid pairing details." }, 400);
      }
      const { data: pairing } = await admin.from("device_pairing_codes")
        .select("id,device_id,expires_at")
        .eq("code_hash", await sha256(code))
        .is("consumed_at", null)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();
      if (!pairing) return json({ error: "Pairing code is invalid or expired." }, 400);

      const { data: consumed, error: consumeError } = await admin.from("device_pairing_codes")
        .update({ consumed_at: new Date().toISOString() })
        .eq("id", pairing.id).is("consumed_at", null)
        .gt("expires_at", new Date().toISOString())
        .select("device_id").maybeSingle();
      if (consumeError || !consumed) return json({ error: "Pairing code has already been used." }, 409);

      const tokenHash = await sha256(agentToken);
      const { error: credentialError } = await admin.from("device_agent_credentials").upsert({
        device_id: consumed.device_id,
        token_hash: tokenHash,
        token_last4: agentToken.slice(-4),
        created_at: new Date().toISOString(),
        revoked_at: null,
      }, { onConflict: "device_id" });
      if (credentialError) throw credentialError;
      await admin.from("gaming_devices").update({
        connection_status: "online",
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("id", consumed.device_id);
      const { data: device } = await admin.from("gaming_devices")
        .select("id,station_id,device_family,device_label")
        .eq("id", consumed.device_id).single();
      return json({ paired: true, device });
    }

    const auth = req.headers.get("Authorization") ?? "";
    const agentToken = auth.startsWith("Bearer ") ? auth.slice(7) : String(body.agent_token ?? "");
    const device = await requireAgent(agentToken);

    if (action === "heartbeat") {
      const now = new Date().toISOString();
      await admin.from("gaming_devices").update({
        connection_status: "online", last_seen_at: now, updated_at: now,
      }).eq("id", device.device_id);

      const { data: deviceRow, error: deviceError } = await admin.from("gaming_devices")
        .select("station_id,business_id,device_family")
        .eq("id", device.device_id).single();
      if (deviceError || !deviceRow) throw deviceError ?? new Error("Device registration not found.");

      const { data: sessionRow, error: sessionError } = await admin.from("sessions")
        .select("id,station_id,session_status,status,expires_at,expiry_action,start_time,started_at,minutes_used,rate_per_hour,add_ons,customer_name,station_name,business_id")
        .eq("station_id", deviceRow.station_id)
        .in("session_status", ["running", "paused"])
        .limit(1).maybeSingle();
      if (sessionError) throw sessionError;

      let currentSession = sessionRow;
      if (sessionRow && deviceRow.device_family === "pc" &&
          sessionRow.session_status === "running" && sessionRow.expires_at &&
          new Date(sessionRow.expires_at).getTime() <= Date.now()) {
        const startedAt = sessionRow.start_time ?? sessionRow.started_at ?? now;
        const elapsed = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 60_000));
        const minutes = Math.max(1, Number(sessionRow.minutes_used ?? 0) + elapsed);
        const addOns = Array.isArray(sessionRow.add_ons) ? sessionRow.add_ons : [];
        const addOnTotal = addOns.reduce((sum: number, item: { amount?: number }) => sum + Number(item.amount ?? 0), 0);
        const amount = Math.round((Number(sessionRow.rate_per_hour ?? 0) / 60) * minutes + addOnTotal);
        const { data: existingTx } = await admin.from("transactions")
          .select("id").eq("business_id", deviceRow.business_id)
          .eq("session_id", sessionRow.id).maybeSingle();
        if (!existingTx) {
          const { error: txError } = await admin.from("transactions").insert({
            business_id: deviceRow.business_id,
            session_id: sessionRow.id,
            subtotal: amount,
            discount_amount: 0,
            total_amount: amount,
            payment_method: "cash",
            tx_time: now,
            customer_name: sessionRow.customer_name ?? "Guest",
            station_name: sessionRow.station_name ?? "Gaming station",
            tx_type: "session",
            amount,
            tx_status: "pending",
          });
          if (txError && !String(txError.message).toLowerCase().includes("duplicate")) throw txError;
        }
        const { error: endError } = await admin.from("sessions").update({
          status: "completed", session_status: "ended", minutes_used: minutes,
          calculated_amount: amount, ended_at: now,
        }).eq("id", sessionRow.id).eq("business_id", deviceRow.business_id);
        if (endError) throw endError;
        await admin.from("stations").update({ status: "available", active_session_id: null })
          .eq("id", deviceRow.station_id).eq("business_id", deviceRow.business_id);
        await admin.from("device_commands").upsert({
          business_id: deviceRow.business_id,
          device_id: device.device_id,
          session_id: sessionRow.id,
          command_type: "lock_session",
          command_status: "queued",
          requested_by: null,
          expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
          idempotency_key: `session-expiry-${sessionRow.id}`,
        }, { onConflict: "idempotency_key", ignoreDuplicates: true });
        currentSession = null;
      }

      const { data: queued, error: commandError } = await admin.from("device_commands")
        .select("id,command_type,session_id,requested_at,expires_at")
        .eq("device_id", device.device_id)
        .eq("command_status", "queued")
        .gt("expires_at", now)
        .order("requested_at", { ascending: true })
        .limit(20);
      if (commandError) throw commandError;

      const claimed = [];
      for (const command of queued ?? []) {
        const { data: row } = await admin.from("device_commands")
          .update({ command_status: "claimed" })
          .eq("id", command.id).eq("command_status", "queued")
          .select("id,command_type,session_id,requested_at,expires_at").maybeSingle();
        if (row) claimed.push(row);
      }
      return json({ ok: true, server_time: now, session: currentSession, commands: claimed });
    }

    if (action === "acknowledge") {
      const commandId = String(body.command_id ?? "");
      const status = body.status === "failed" ? "failed" : "completed";
      const { data, error } = await admin.from("device_commands")
        .update({
          command_status: status,
          completed_at: new Date().toISOString(),
          result: typeof body.result === "object" && body.result ? body.result : {},
        })
        .eq("id", commandId)
        .eq("device_id", device.device_id)
        .eq("command_status", "claimed")
        .select("id,command_status").maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "Command was not found or was already processed." }, 404);
      return json({ ok: true, command: data });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected device service error.";
    const status = message.includes("sign in") || message.includes("permission") ? 401 : 400;
    return json({ error: message }, status);
  }
});
