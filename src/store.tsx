import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type {
  AppSettings,
  Customer,
  Expense,
  InventoryItem,
  Membership,
  Session,
  Transaction,
  GamingStation,
} from '@/types';
import {
  defaultSettings,
  initialStations,
  initialSessions,
  initialTransactions,
  initialCustomers,
  initialMemberships,
  initialInventory,
  initialExpenses,
} from '@/data';

interface Store {
  settings: AppSettings;
  setSettings: (s: AppSettings) => void;
  stations: GamingStation[];
  sessions: Session[];
  transactions: Transaction[];
  customers: Customer[];
  memberships: Membership[];
  inventory: InventoryItem[];
  expenses: Expense[];
  startSession: (stationId: string, customerName: string) => void;
  endSession: (sessionId: string) => Transaction | undefined;
  pauseSession: (sessionId: string) => void;
  resumeSession: (sessionId: string) => void;
  setStationStatus: (stationId: string, status: GamingStation['status']) => void;
  addTransaction: (t: Omit<Transaction, 'id' | 'time' | 'status'> & { status?: Transaction['status'] }) => void;
  addExpense: (e: Omit<Expense, 'id'>) => void;
  addInventoryItem: (i: Omit<InventoryItem, 'id'>) => void;
  adjustStock: (id: string, delta: number) => void;
  addCustomer: (c: Omit<Customer, 'id' | 'visits' | 'totalSpent' | 'lastVisit'>) => void;
  addMembership: (m: Omit<Membership, 'id'>) => void;
}

const StoreContext = createContext<Store | null>(null);

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;
const nowIso = () => new Date().toISOString();

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [stations, setStations] = useState<GamingStation[]>(initialStations);
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [memberships, setMemberships] = useState<Membership[]>(initialMemberships);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);

  const startSession = useCallback((stationId: string, customerName: string) => {
    const station = stations.find((s) => s.id === stationId);
    if (!station || station.status !== 'available') return;
    const id = uid('s');
    const session: Session = {
      id,
      stationId,
      stationName: station.name,
      stationType: station.type,
      customerName: customerName.trim() || 'Guest',
      startTime: nowIso(),
      minutesUsed: 0,
      ratePerHour: station.hourlyRate,
      status: 'running',
    };
    setSessions((prev) => [...prev, session]);
    setStations((prev) =>
      prev.map((s) => (s.id === stationId ? { ...s, status: 'active', sessionId: id } : s)),
    );
  }, [stations]);

  const endSession = useCallback((sessionId: string): Transaction | undefined => {
    let ended: Session | undefined;
    setSessions((prev) => {
      ended = prev.find((s) => s.id === sessionId);
      return prev.filter((s) => s.id !== sessionId);
    });
    if (!ended) return undefined;
    const minutes = ended.minutesUsed || 1;
    const base = (ended.ratePerHour / 60) * minutes;
    const addOnTotal = (ended.addOns || []).reduce((sum, a) => sum + a.amount, 0);
    const amount = Math.round(base + addOnTotal);
    setStations((prev) =>
      prev.map((s) =>
        s.id === ended!.stationId ? { ...s, status: 'available', sessionId: undefined } : s,
      ),
    );
    const tx: Transaction = {
      id: uid('t'),
      time: nowIso(),
      customerName: ended.customerName,
      stationName: ended.stationName,
      type: 'session',
      amount,
      method: 'cash',
      status: 'paid',
    };
    setTransactions((prev) => [tx, ...prev]);
    setCustomers((prev) =>
      prev.map((c) =>
        c.name === ended!.customerName
          ? { ...c, visits: c.visits + 1, totalSpent: c.totalSpent + amount, lastVisit: nowIso() }
          : c,
      ),
    );
    return tx;
  }, []);

  const pauseSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, status: 'paused' } : s)));
  }, []);

  const resumeSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, status: 'running' } : s)));
  }, []);

  const setStationStatus = useCallback((stationId: string, status: GamingStation['status']) => {
    setStations((prev) =>
      prev.map((s) =>
        s.id === stationId
          ? { ...s, status, sessionId: status === 'available' ? undefined : s.sessionId }
          : s,
      ),
    );
  }, []);

  const addTransaction = useCallback(
    (t: Omit<Transaction, 'id' | 'time' | 'status'> & { status?: Transaction['status'] }) => {
      const tx: Transaction = {
        ...t,
        id: uid('t'),
        time: nowIso(),
        status: t.status ?? 'paid',
      };
      setTransactions((prev) => [tx, ...prev]);
    },
    [],
  );

  const addExpense = useCallback((e: Omit<Expense, 'id'>) => {
    setExpenses((prev) => [{ ...e, id: uid('e') }, ...prev]);
  }, []);

  const addInventoryItem = useCallback((i: Omit<InventoryItem, 'id'>) => {
    setInventory((prev) => [{ ...i, id: uid('i') }, ...prev]);
  }, []);

  const adjustStock = useCallback((id: string, delta: number) => {
    setInventory((prev) =>
      prev.map((it) => (it.id === id ? { ...it, stock: Math.max(0, it.stock + delta) } : it)),
    );
  }, []);

  const addCustomer = useCallback((c: Omit<Customer, 'id' | 'visits' | 'totalSpent' | 'lastVisit'>) => {
    setCustomers((prev) => [
      { ...c, id: uid('c'), visits: 0, totalSpent: 0, lastVisit: nowIso() },
      ...prev,
    ]);
  }, []);

  const addMembership = useCallback((m: Omit<Membership, 'id'>) => {
    setMemberships((prev) => [{ ...m, id: uid('m') }, ...prev]);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        settings,
        setSettings,
        stations,
        sessions,
        transactions,
        customers,
        memberships,
        inventory,
        expenses,
        startSession,
        endSession,
        pauseSession,
        resumeSession,
        setStationStatus,
        addTransaction,
        addExpense,
        addInventoryItem,
        adjustStock,
        addCustomer,
        addMembership,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
