/* eslint-disable @typescript-eslint/no-explicit-any -- Supabase rows are untyped until generated database types are added. */
import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from "react";
import posthog from "posthog-js";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { AppSettings, Customer, Expense, InventoryItem, Membership, Session, Transaction, GamingStation } from "@/types";

export type MemberRole = "owner" | "manager" | "staff" | null;

const emptySettings: AppSettings = {
  cafeName: "GameHub Manager", pcHourlyRate: 100, ps5HourlyRate: 150,
  ps5MultiplayerRate: 220, currency: "INR", taxPct: 0,
  membershipDiscountPct: 10, openingTime: "10:00", closingTime: "22:00",
  phone: "", address: "Kakkanad, Kochi, Kerala",
};
const nowIso = () => new Date().toISOString();

interface Store {
  user: User | null;
  authLoading: boolean;
  businessId: string | null;
  role: MemberRole;
  settings: AppSettings;
  setSettings: (s: AppSettings) => Promise<void>;
  stations: GamingStation[];
  sessions: Session[];
  transactions: Transaction[];
  customers: Customer[];
  memberships: Membership[];
  inventory: InventoryItem[];
  expenses: Expense[];
  signInWithGoogle: () => Promise<{error?: string}>;
  sendPhoneOtp: (phone: string, fullName: string) => Promise<{error?: string}>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<{error?: string}>;
  redeemStoreInvite: (code: string) => Promise<{error?: string}>;
  createStoreInvite: (inviteRole: "manager" | "staff") => Promise<{code?: string; error?: string}>;
  signOut: () => Promise<void>;
  createBusiness: (name: string) => Promise<{error?: string}>;
  refreshData: () => Promise<void>;
  startSession: (stationId: string, customerName: string, bookedMinutes?: number) => Promise<void>;
  extendSession: (sessionId: string, minutes: number) => Promise<void>;
  endSession: (sessionId: string) => Promise<Transaction | undefined>;
  pauseSession: (sessionId: string) => Promise<void>;
  resumeSession: (sessionId: string) => Promise<void>;
  setStationStatus: (stationId: string, status: GamingStation["status"]) => Promise<void>;
  addTransaction: (t: Omit<Transaction, "id" | "time" | "status"> & {status?: Transaction["status"]}) => Promise<void>;
  markTransactionPaid: (transactionId: string, method: Transaction["method"]) => Promise<void>;
  addExpense: (e: Omit<Expense, "id">) => Promise<void>;
  addInventoryItem: (i: Omit<InventoryItem, "id">) => Promise<void>;
  adjustStock: (id: string, delta: number) => Promise<void>;
  addCustomer: (c: Omit<Customer, "id" | "visits" | "totalSpent" | "lastVisit">) => Promise<void>;
  addMembership: (m: Omit<Membership, "id">) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [role, setRole] = useState<MemberRole>(null);
  const [settings, setSettingsState] = useState<AppSettings>(emptySettings);
  const [stations, setStations] = useState<GamingStation[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const identifiedUserId = useRef<string | null>(null);

  const loadWorkspace = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      if (identifiedUserId.current) {
        posthog.reset();
        identifiedUserId.current = null;
      }
      setBusinessId(null); setRole(null);
      setStations([]); setSessions([]); setTransactions([]); setCustomers([]);
      setMemberships([]); setInventory([]); setExpenses([]);
      setSettingsState(emptySettings);
      return;
    }

    const profileName = String(
      currentUser.user_metadata?.full_name ||
      currentUser.email?.split("@")[0] ||
      "User"
    );
    const {error: profileError} = await supabase.from("profiles").upsert(
      {id: currentUser.id, full_name: profileName},
      {onConflict: "id", ignoreDuplicates: true}
    );
    if (profileError) console.error("Profile creation failed:", profileError.message);

    const {data: memberRows, error: memberError} = await supabase
      .from("business_members").select("business_id,role")
      .eq("user_id", currentUser.id).limit(1);
    if (memberError) { console.error("Membership load failed:", memberError.message); return; }

    const member = memberRows?.[0];
    if (!member?.business_id) {
      setBusinessId(null); setRole(null);
      setStations([]); setSessions([]); setTransactions([]); setCustomers([]);
      setMemberships([]); setInventory([]); setExpenses([]);
      return;
    }

    const bizId = String(member.business_id);
    setBusinessId(bizId);
    setRole((member.role as MemberRole) || "manager");

    const results = await Promise.all([
      supabase.from("stations").select("*").eq("business_id", bizId).order("created_at"),
      supabase.from("sessions").select("*").eq("business_id", bizId).in("session_status", ["running","paused"]),
      supabase.from("transactions").select("*").eq("business_id", bizId).order("tx_time",{ascending:false}),
      supabase.from("customers").select("*").eq("business_id", bizId).order("created_at",{ascending:false}),
      supabase.from("memberships").select("*").eq("business_id", bizId).order("created_at",{ascending:false}),
      supabase.from("inventory_items").select("*").eq("business_id", bizId).order("created_at"),
      supabase.from("expenses").select("*").eq("business_id", bizId).order("expense_date",{ascending:false}),
      supabase.from("app_settings").select("*").eq("business_id", bizId).limit(1),
    ]);
    const [st,se,tx,cu,me,inv,ex,sett] = results;
    for (const r of results) if (r.error) console.error("Workspace load warning:", r.error.message);

    const sessionRows = se.data || [];
    setSessions(sessionRows.map((r:any) => ({
      id:String(r.id), stationId:String(r.station_id), stationName:String(r.station_name || ""),
      stationType:r.station_type === "ps5" ? "ps5" : r.station_type === "xbox" ? "xbox" : "pc",
      customerName:String(r.customer_name || "Guest"),
      startTime:String(r.start_time || r.started_at || nowIso()),
      minutesUsed:Number(r.minutes_used || 0), bookedMinutes:r.booked_minutes ? Number(r.booked_minutes) : undefined,
      expiresAt:r.expires_at ? String(r.expires_at) : null, ratePerHour:Number(r.rate_per_hour || 0),
      addOns:Array.isArray(r.add_ons) ? r.add_ons : [],
      status:r.session_status === "paused" || r.status === "paused" ? "paused" : "running",
    })));

    setStations((st.data || []).map((r:any) => {
      const active = sessionRows.find((s:any) => String(s.station_id) === String(r.id));
      const dbStatus = String(r.status || "available");
      return {
        id:String(r.id), name:String(r.name || ""),
        type:r.station_type === "ps5" ? "ps5" : r.station_type === "xbox" ? "xbox" : "pc",
        status:active ? "active" : dbStatus === "maintenance" ? "maintenance" :
          dbStatus === "available" ? "available" : dbStatus === "offline" ? "offline" : "available",
        specs:String(r.specs || r.hardware_spec || ""),
        hourlyRate:Number(r.hourly_rate || 0),
        sessionId:active ? String(active.id) : undefined,
      };
    }));

    setTransactions((tx.data || []).map((r:any) => ({
      id:String(r.id), time:String(r.tx_time || r.created_at || nowIso()),
      customerName:String(r.customer_name || "Walk-in"),
      stationName:String(r.station_name || "Counter"),
      type:["session","membership","snack","topup"].includes(r.tx_type) ? r.tx_type : "session",
      amount:Number(r.amount ?? r.total_amount ?? 0),
      method:["cash","upi","card"].includes(r.payment_method) ? r.payment_method : "cash",
      status:r.tx_status === "pending" ? "pending" : "paid",
    })));

    setCustomers((cu.data || []).map((r:any) => ({
      id:String(r.id), name:String(r.name || r.full_name || ""),
      phone:String(r.phone || ""), email:r.email || undefined,
      visits:Number(r.visits || 0), totalSpent:Number(r.total_spent || 0),
      lastVisit:String(r.last_visit || r.created_at || nowIso()),
      membershipTier:["none","bronze","silver","gold"].includes(r.membership_tier) ? r.membership_tier : "none",
      balance:Number(r.balance || 0),
    })));

    setMemberships((me.data || []).map((r:any) => ({
      id:String(r.id), tier:["bronze","silver","gold"].includes(r.tier) ? r.tier : "bronze",
      customerName:String(r.customer_name || ""), startDate:String(r.start_date || r.starts_at || nowIso()),
      endDate:String(r.end_date || r.expires_at || nowIso()), price:Number(r.price || 0),
      discountPct:Number(r.discount_pct ?? r.discount_percent ?? 0),
      status:["active","expired","cancelled"].includes(r.status) ? r.status : "active",
    })));

    setInventory((inv.data || []).map((r:any) => ({
      id:String(r.id), name:String(r.name || ""),
      category:["snack","beverage","accessory","peripheral"].includes(r.category) ? r.category : "beverage",
      stock:Number(r.stock ?? r.stock_quantity ?? 0), unitPrice:Number(r.unit_price || 0),
      reorderLevel:Number(r.reorder_level ?? 5),
    })));

    setExpenses((ex.data || []).map((r:any) => ({
      id:String(r.id), date:String(r.expense_date || r.created_at || nowIso()),
      category:["rent","electricity","salary","maintenance","supplies","other"].includes(r.category) ? r.category : "other",
      description:String(r.description || r.title || ""), amount:Number(r.amount || 0),
    })));

    const s = sett.data?.[0];
    if (s) setSettingsState({
      cafeName:String(s.cafe_name || "GameHub Manager"),
      pcHourlyRate:Number(s.pc_hourly_rate ?? 100), ps5HourlyRate:Number(s.ps5_hourly_rate ?? 150),
      ps5MultiplayerRate:Number(s.ps5_multiplayer_rate ?? 220),
      currency:String(s.currency || s.currency_code || "INR"), taxPct:Number(s.tax_pct || 0),
      membershipDiscountPct:Number(s.membership_discount_pct ?? 10),
      openingTime:String(s.opening_time || "10:00"), closingTime:String(s.closing_time || "22:00"),
      phone:String(s.phone || ""), address:String(s.address || "Kakkanad, Kochi, Kerala"),
    });
  }, []);

  useEffect(() => {
    let active = true;

    const applySession = (currentUser: User | null) => {
      if (!active) return;

      // Authentication should not wait for workspace/database requests.
      // This prevents a slow Supabase query from trapping the app on
      // the "Loading session..." screen after a successful OAuth login.
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser && identifiedUserId.current !== currentUser.id) {
        posthog.identify(currentUser.id);
        identifiedUserId.current = currentUser.id;
      } else if (!currentUser && identifiedUserId.current) {
        posthog.reset();
        identifiedUserId.current = null;
      }

      void loadWorkspace(currentUser).catch((error) => {
        console.error('Workspace loading failed:', error);
      });
    };

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setTimeout(() => applySession(currentUser), 0);
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        applySession(data.session?.user ?? null);
      })
      .catch((error) => {
        console.error('Authentication loading failed:', error);
        if (active) {
          setUser(null);
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadWorkspace]);

  const refreshData = useCallback(async () => {
    await loadWorkspace(user);
  }, [loadWorkspace, user]);

  const signInWithGoogle = useCallback(async () => {
    const {error} = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    return error ? {error: error.message} : {};
  }, []);

  const sendPhoneOtp = useCallback(async (phone: string, fullName: string) => {
    const normalizedPhone = `+91${phone.replace(/\\D/g, "").slice(-10)}`;
    const {error} = await supabase.auth.signInWithOtp({
      phone: normalizedPhone,
      options: {
        channel: "whatsapp",
        shouldCreateUser: true,
        data: { full_name: fullName.trim() || "GameHub User" },
      },
    });
    return error ? {error: error.message} : {};
  }, []);

  const verifyPhoneOtp = useCallback(async (phone: string, token: string) => {
    const normalizedPhone = `+91${phone.replace(/\\D/g, "").slice(-10)}`;
    const {error} = await supabase.auth.verifyOtp({ phone: normalizedPhone, token: token.trim(), type: "sms" });
    if (!error) posthog.capture("user_signed_in", {method: "phone_otp"});
    return error ? {error: error.message} : {};
  }, []);

  const redeemStoreInvite = useCallback(async (code: string) => {
    if (!user) return {error: "Please sign in first."};
    const {error} = await supabase.rpc("redeem_store_invite", { invite_code: code.trim() });
    if (error) return {error: error.message};
    await loadWorkspace(user);
    return {};
  }, [user, loadWorkspace]);

  const createStoreInvite = useCallback(async (inviteRole: "manager" | "staff") => {
    if (!businessId) return {error: "No store is connected."};
    const {data, error} = await supabase.rpc("create_store_invite", {
      target_business_id: businessId,
      invite_role: inviteRole,
      ttl_hours: 72,
    });
    if (error) return {error: error.message};
    return {code: String(data)};
  }, [businessId]);

  const signOut = useCallback(async () => {
    posthog.capture("user_signed_out");
    await supabase.auth.signOut();
  }, []);

  const createBusiness = useCallback(async (name: string) => {
    if (!user) return {error: "Please sign in first."};
    const businessName = name.trim() || "GameHub Manager";
    const {data, error} = await supabase.rpc("create_business_for_current_user", {
      business_name: businessName,
    });
    if (error) return {error: error.message};
    const newBusinessId = typeof data === "string" ? data : data?.id;
    if (newBusinessId) {
      const {data: existing} = await supabase.from("app_settings")
        .select("id").eq("business_id", newBusinessId).limit(1);
      if (!existing?.length) {
        await supabase.from("app_settings").insert({
          business_id: newBusinessId,
          cafe_name: businessName,
          address: "Kakkanad, Kochi, Kerala",
        });
      }
    }
    await loadWorkspace(user);
    return {};
  }, [user, loadWorkspace]);

  const setSettings = useCallback(async (s: AppSettings) => {
    if (businessId) {
      const values = {
        cafe_name: s.cafeName,
        pc_hourly_rate: s.pcHourlyRate,
        ps5_hourly_rate: s.ps5HourlyRate,
        ps5_multiplayer_rate: s.ps5MultiplayerRate,
        currency: s.currency,
        currency_code: s.currency,
        tax_pct: s.taxPct,
        membership_discount_pct: s.membershipDiscountPct,
        opening_time: s.openingTime,
        closing_time: s.closingTime,
        phone: s.phone,
        address: s.address,
        updated_at: nowIso(),
      };
      const { data: existing, error: lookupError } = await supabase.from("app_settings")
        .select("id").eq("business_id", businessId).limit(1);
      if (lookupError) throw lookupError;

      const { error: saveError } = existing?.[0]
        ? await supabase.from("app_settings").update(values).eq("id", existing[0].id)
        : await supabase.from("app_settings").insert({ ...values, business_id: businessId });
      if (saveError) throw saveError;
    }
    setSettingsState(s);
  }, [businessId]);

  const startSession = useCallback(async (stationId: string, customerName: string, bookedMinutes = 60) => {
    if (!businessId) return;
    const station = stations.find((s) => s.id === stationId);
    if (!station || station.status !== "available") return;
    const startTime = nowIso();
    const {data: inserted, error} = await supabase.from("sessions").insert({
      business_id: businessId,
      station_id: stationId,
      station_name: station.name,
      station_type: station.type,
      customer_name: customerName.trim() || "Guest",
      start_time: startTime,
      started_at: startTime,
      minutes_used: 0,
      booked_minutes: bookedMinutes > 0 ? bookedMinutes : null,
      expires_at: bookedMinutes > 0 ? new Date(Date.now() + bookedMinutes * 60_000).toISOString() : null,
      expiry_action: station.type === 'pc' ? 'lock_session' : 'manager_confirmation',
      rate_per_hour: station.hourlyRate,
      add_ons: [],
      session_status: "running",
      status: "active",
    }).select("id").single();
    if (error || !inserted) {
      console.error("Could not start session:", error?.message);
      return;
    }
    const {error: stationRuntimeError} = await supabase.rpc("update_station_runtime", {
      target_station_id: stationId, new_status: "occupied", target_session_id: String(inserted.id),
    });
    if (stationRuntimeError) console.error("Station runtime update failed:", stationRuntimeError.message);
    posthog.capture("session_started", {station_type: station.type, booked_minutes: bookedMinutes > 0 ? bookedMinutes : null});
    await loadWorkspace(user);
  }, [businessId, stations, loadWorkspace, user]);

  const pauseSession = useCallback(async (sessionId: string) => {
    if (!businessId) return;
    const session = sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== "running") return;
    const elapsedMinutes = Math.max(0, Math.floor(
      (Date.now() - new Date(session.startTime).getTime()) / 60_000
    ));
    const totalMinutes = session.minutesUsed + elapsedMinutes;
    const {error} = await supabase.from("sessions").update({
      status: "paused",
      session_status: "paused",
      minutes_used: totalMinutes,
      expires_at: null,
    }).eq("id", sessionId).eq("business_id", businessId);
    if (error) { console.error("Pause failed:", error.message); return; }
    if (session) {
      const {error: stationRuntimeError} = await supabase.rpc("update_station_runtime", {
        target_station_id: session.stationId, new_status: "paused", target_session_id: sessionId,
      });
      if (stationRuntimeError) console.error("Station pause state failed:", stationRuntimeError.message);
    }
    await loadWorkspace(user);
  }, [businessId, sessions, loadWorkspace, user]);

  const resumeSession = useCallback(async (sessionId: string) => {
    if (!businessId) return;
    const session = sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== "paused") return;
    const {error} = await supabase.from("sessions").update({
      status: "active",
      session_status: "running",
      start_time: nowIso(),
      expires_at: session.bookedMinutes ? new Date(Date.now() + Math.max(1, session.bookedMinutes - session.minutesUsed) * 60_000).toISOString() : null,
    }).eq("id", sessionId).eq("business_id", businessId);
    if (error) { console.error("Resume failed:", error.message); return; }
    if (session) {
      const {error: stationRuntimeError} = await supabase.rpc("update_station_runtime", {
        target_station_id: session.stationId, new_status: "occupied", target_session_id: sessionId,
      });
      if (stationRuntimeError) console.error("Station resume state failed:", stationRuntimeError.message);
    }
    await loadWorkspace(user);
  }, [businessId, sessions, loadWorkspace, user]);

  const extendSession = useCallback(async (sessionId: string, minutes: number) => {
    if (!businessId || !Number.isFinite(minutes) || minutes <= 0) return;
    const session = sessions.find((item) => item.id === sessionId);
    if (!session || !session.bookedMinutes) return;
    const currentExpiry = session.expiresAt ? new Date(session.expiresAt).getTime() : Date.now();
    const base = Math.max(Date.now(), currentExpiry);
    const { error } = await supabase.from("sessions").update({
      booked_minutes: session.bookedMinutes + minutes,
      expires_at: new Date(base + minutes * 60_000).toISOString(),
    }).eq("id", sessionId).eq("business_id", businessId);
    if (error) { console.error("Session extension failed:", error.message); return; }
    await loadWorkspace(user);
  }, [businessId, sessions, loadWorkspace, user]);

  const endSession = useCallback(async (sessionId: string): Promise<Transaction | undefined> => {
    if (!businessId) return undefined;
    const ended = sessions.find((session) => session.id === sessionId);
    if (!ended) return undefined;

    const elapsedMinutes = ended.status === "running"
      ? Math.max(0, Math.floor((Date.now() - new Date(ended.startTime).getTime()) / 60_000))
      : 0;
    const minutes = Math.max(1, ended.minutesUsed + elapsedMinutes);
    const amount = Math.round((ended.ratePerHour / 60) * minutes +
      (ended.addOns || []).reduce((sum, addon) => sum + addon.amount, 0));
    const paidAt = nowIso();

    // The unique session_id index is the final safeguard against double checkout.
    const { data: existing } = await supabase.from("transactions")
      .select("*").eq("business_id", businessId).eq("session_id", sessionId).maybeSingle();

    let savedTransaction = existing;
    if (!savedTransaction) {
      const { data, error } = await supabase.from("transactions").insert({
        business_id: businessId, session_id: sessionId,
        subtotal: amount, discount_amount: 0, total_amount: amount,
        payment_method: "cash", tx_time: paidAt,
        customer_name: ended.customerName, station_name: ended.stationName,
        tx_type: "session", amount, tx_status: "paid",
      }).select("*").single();

      if (error) {
        // A simultaneous checkout may have inserted the same session first.
        const { data: duplicate } = await supabase.from("transactions")
          .select("*").eq("business_id", businessId).eq("session_id", sessionId).maybeSingle();
        if (!duplicate) {
          console.error("Checkout could not be saved:", error.message);
          return undefined;
        }
        savedTransaction = duplicate;
      } else {
        savedTransaction = data;
      }
    }

    const { error: sessionError } = await supabase.from("sessions").update({
      status: "completed", session_status: "ended",
      minutes_used: minutes, calculated_amount: Number(savedTransaction.amount ?? amount),
      ended_at: paidAt,
    }).eq("id", sessionId).eq("business_id", businessId);
    if (sessionError) {
      console.error("Payment saved, but session status update failed:", sessionError.message);
    }

    const {error: stationRuntimeError} = await supabase.rpc("update_station_runtime", {
      target_station_id: ended.stationId, new_status: "available", target_session_id: null,
    });
    if (stationRuntimeError) console.error("Station release failed:", stationRuntimeError.message);

    const tx: Transaction = {
      id: String(savedTransaction.id), time: String(savedTransaction.tx_time || paidAt),
      customerName: String(savedTransaction.customer_name || ended.customerName),
      stationName: String(savedTransaction.station_name || ended.stationName),
      type: "session", amount: Number(savedTransaction.amount ?? amount),
      method: savedTransaction.payment_method === "upi" || savedTransaction.payment_method === "card"
        ? savedTransaction.payment_method : "cash",
      status: savedTransaction.tx_status === "pending" ? "pending" : "paid",
    };

    posthog.capture("session_ended", {station_type: ended.stationType, duration_minutes: minutes, amount: Number(savedTransaction.amount ?? amount)});
    setSessions((previous) => previous.filter((session) => session.id !== sessionId));
    setStations((previous) => previous.map((station) => station.id === ended.stationId
      ? { ...station, status: "available", sessionId: undefined } : station));
    await loadWorkspace(user);
    return tx;
  }, [sessions, businessId, loadWorkspace, user]);

  const setStationStatus = useCallback(async (
    stationId: string, status: GamingStation["status"]
  ) => {
    if (!businessId) return;
    const dbStatus = status === "active" ? "occupied" :
      status === "offline" ? "maintenance" : status;
    const {error} = await supabase.from("stations").update({
      status: dbStatus,
      ...(status === "available" ? {active_session_id: null} : {}),
    }).eq("id", stationId).eq("business_id", businessId);
    if (error) console.error("Station update failed:", error.message);
    await loadWorkspace(user);
  }, [businessId, loadWorkspace, user]);

  const addTransaction = useCallback(async (
    t: Omit<Transaction, "id" | "time" | "status"> & {status?: Transaction["status"]}
  ) => {
    if (!businessId) return;
    const time = nowIso();
    const {error} = await supabase.from("transactions").insert({
      business_id: businessId,
      subtotal: t.amount,
      discount_amount: 0,
      total_amount: t.amount,
      payment_method: t.method,
      tx_time: time,
      customer_name: t.customerName,
      station_name: t.stationName,
      tx_type: t.type,
      amount: t.amount,
      tx_status: t.status || "paid",
    });
    if (error) { console.error("Billing save failed:", error.message); return; }
    posthog.capture("payment_recorded", {payment_method: t.method, transaction_type: t.type, amount: t.amount});
    await loadWorkspace(user);
  }, [businessId, loadWorkspace, user]);

  const markTransactionPaid = useCallback(async (transactionId: string, method: Transaction["method"]) => {
    if (!businessId) return;
    const { error } = await supabase.from("transactions").update({
      tx_status: "paid",
      payment_method: method,
    }).eq("id", transactionId).eq("business_id", businessId).eq("tx_status", "pending");
    if (error) { console.error("Pending payment update failed:", error.message); return; }
    posthog.capture("pending_payment_collected", {payment_method: method});
    await loadWorkspace(user);
  }, [businessId, loadWorkspace, user]);

  const addExpense = useCallback(async (e: Omit<Expense, "id">) => {
    if (!businessId) return;
    const {error} = await supabase.from("expenses").insert({
      business_id: businessId,
      title: e.description,
      description: e.description,
      category: e.category,
      amount: e.amount,
      expense_date: e.date,
    });
    if (error) { console.error("Expense save failed:", error.message); return; }
    await loadWorkspace(user);
  }, [businessId, loadWorkspace, user]);

  const addInventoryItem = useCallback(async (i: Omit<InventoryItem, "id">) => {
    if (!businessId) return;
    const {error} = await supabase.from("inventory_items").insert({
      business_id: businessId,
      name: i.name,
      category: i.category,
      stock: i.stock,
      stock_quantity: i.stock,
      unit_price: i.unitPrice,
      reorder_level: i.reorderLevel,
    });
    if (error) { console.error("Inventory save failed:", error.message); return; }
    await loadWorkspace(user);
  }, [businessId, loadWorkspace, user]);

  const adjustStock = useCallback(async (id: string, delta: number) => {
    if (!businessId) return;
    const item = inventory.find(i => i.id === id);
    if (!item) return;
    const stock = Math.max(0, item.stock + delta);
    const {error} = await supabase.from("inventory_items").update({
      stock,
      stock_quantity: stock,
    }).eq("id", id).eq("business_id", businessId);
    if (error) { console.error("Stock update failed:", error.message); return; }
    await loadWorkspace(user);
  }, [businessId, inventory, loadWorkspace, user]);

  const addCustomer = useCallback(async (
    c: Omit<Customer, "id" | "visits" | "totalSpent" | "lastVisit">
  ) => {
    if (!businessId) return;
    const {error} = await supabase.from("customers").insert({
      business_id: businessId,
      // Staff-entered contacts are not authenticated customer accounts.
      // Link a customer only through a dedicated account-claim flow.
      user_id: null,
      full_name: c.name,
      name: c.name,
      phone: c.phone,
      email: c.email || null,
      membership_tier: c.membershipTier,
      balance: c.balance,
      visits: 0,
      total_spent: 0,
    });
    if (error) {
      console.error("Customer save failed:", error.message);
      return;
    }
    posthog.capture("customer_created");
    await loadWorkspace(user);
  }, [businessId, loadWorkspace, user]);

  const addMembership = useCallback(async (m: Omit<Membership, "id">) => {
    if (!businessId) return;
    const customer = customers.find(c => c.name === m.customerName);
    if (!customer) {
      console.error("Membership failed: customer not found.");
      return;
    }
    const {error} = await supabase.from("memberships").insert({
      business_id: businessId,
      customer_id: customer.id,
      customer_name: m.customerName,
      plan_name: m.tier,
      tier: m.tier,
      discount_percent: m.discountPct,
      discount_pct: m.discountPct,
      starts_at: m.startDate,
      start_date: m.startDate,
      expires_at: m.endDate,
      end_date: m.endDate,
      price: m.price,
      status: m.status,
    });
    if (error) {
      console.error("Membership save failed:", error.message);
      return;
    }
    await loadWorkspace(user);
  }, [businessId, customers, loadWorkspace, user]);

  const value: Store = {
    user,
    authLoading,
    businessId,
    role,
    settings,
    setSettings,
    stations,
    sessions,
    transactions,
    customers,
    memberships,
    inventory,
    expenses,
    signInWithGoogle,
    sendPhoneOtp,
    verifyPhoneOtp,
    redeemStoreInvite,
    createStoreInvite,
    signOut,
    createBusiness,
    refreshData,
    startSession,
    extendSession,
    endSession,
    pauseSession,
    resumeSession,
    setStationStatus,
    addTransaction,
    markTransactionPaid,
    addExpense,
    addInventoryItem,
    adjustStock,
    addCustomer,
    addMembership,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return context;
}
