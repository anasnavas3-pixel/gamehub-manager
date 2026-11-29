export type StationType = 'pc' | 'ps5' | 'xbox';

export type StationStatus = 'available' | 'active' | 'maintenance' | 'offline';

export interface GamingStation {
  id: string;
  name: string;
  type: StationType;
  status: StationStatus;
  specs: string;
  hourlyRate: number;
  /** Active session, if any */
  sessionId?: string;
}

export interface Session {
  id: string;
  stationId: string;
  stationName: string;
  stationType: StationType;
  customerName: string;
  startTime: string; // ISO
  minutesUsed: number;
  bookedMinutes?: number;
  expiresAt?: string | null;
  ratePerHour: number;
  addOns?: { label: string; amount: number }[];
  status: 'running' | 'paused';
}

export interface Transaction {
  id: string;
  time: string; // ISO
  customerName: string;
  stationName: string;
  type: 'session' | 'membership' | 'snack' | 'topup';
  amount: number;
  method: 'cash' | 'upi' | 'card';
  status: 'paid' | 'pending';
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  visits: number;
  totalSpent: number;
  lastVisit: string; // ISO
  membershipTier: 'none' | 'bronze' | 'silver' | 'gold';
  balance: number;
}

export interface Membership {
  id: string;
  tier: 'bronze' | 'silver' | 'gold';
  customerName: string;
  startDate: string;
  endDate: string;
  price: number;
  discountPct: number;
  status: 'active' | 'expired' | 'cancelled';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'snack' | 'beverage' | 'accessory' | 'peripheral';
  stock: number;
  unitPrice: number;
  reorderLevel: number;
}

export interface Expense {
  id: string;
  date: string; // ISO
  category: 'rent' | 'electricity' | 'salary' | 'maintenance' | 'supplies' | 'other';
  description: string;
  amount: number;
}

export interface AppSettings {
  cafeName: string;
  pcHourlyRate: number;
  ps5HourlyRate: number;
  ps5MultiplayerRate: number;
  currency: string;
  taxPct: number;
  membershipDiscountPct: number;
  openingTime: string;
  closingTime: string;
  phone: string;
  address: string;
}

export type PageKey =
  | 'dashboard'
  | 'pc'
  | 'ps5'
  | 'xbox'
  | 'billing'
  | 'customers'
  | 'memberships'
  | 'inventory'
  | 'expenses'
  | 'reports'
  | 'settings'
  | 'profile'
  | 'devices'
  | 'team';
