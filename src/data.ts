import type {
  Customer,
  Expense,
  InventoryItem,
  Membership,
  Session,
  Transaction,
  GamingStation,
  AppSettings,
} from '@/types';

export const defaultSettings: AppSettings = {
  cafeName: 'GameHub',
  pcHourlyRate: 100,
  ps5HourlyRate: 150,
  ps5MultiplayerRate: 220,
  currency: 'INR',
  taxPct: 0,
  membershipDiscountPct: 10,
  openingTime: '09:00',
  closingTime: '02:00',
  phone: '+91 98765 43210',
  address: '12 Cyber Plaza, MG Road, Bengaluru',
};

export const initialStations: GamingStation[] = [
  { id: 'PC-01', name: 'Rig Alpha', type: 'pc', status: 'active', specs: 'RTX 4070 · i7-13700K · 32GB', hourlyRate: 100, sessionId: 's1' },
  { id: 'PC-02', name: 'Rig Bravo', type: 'pc', status: 'active', specs: 'RTX 4060 · i5-13600K · 16GB', hourlyRate: 100, sessionId: 's2' },
  { id: 'PC-03', name: 'Rig Charlie', type: 'pc', status: 'available', specs: 'RTX 4070 Ti · i7-13700K · 32GB', hourlyRate: 100 },
  { id: 'PC-04', name: 'Rig Delta', type: 'pc', status: 'maintenance', specs: 'RTX 3060 · i5-12400F · 16GB', hourlyRate: 100 },
  { id: 'PS5-01', name: 'Console One', type: 'ps5', status: 'active', specs: 'PS5 · 4K TV · DualSense', hourlyRate: 150, sessionId: 's3' },
  { id: 'PS5-02', name: 'Console Two', type: 'ps5', status: 'available', specs: 'PS5 · 4K TV · DualSense ×2', hourlyRate: 150 },
];

const now = new Date();
const isoMinutesAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

export const initialSessions: Session[] = [
  {
    id: 's1',
    stationId: 'PC-01',
    stationName: 'Rig Alpha',
    stationType: 'pc',
    customerName: 'Aarav Mehta',
    startTime: isoMinutesAgo(72),
    minutesUsed: 72,
    ratePerHour: 100,
    addOns: [{ label: 'Energy Drink', amount: 60 }],
    status: 'running',
  },
  {
    id: 's2',
    stationId: 'PC-02',
    stationName: 'Rig Bravo',
    stationType: 'pc',
    customerName: 'Ishaan Gupta',
    startTime: isoMinutesAgo(35),
    minutesUsed: 35,
    ratePerHour: 100,
    status: 'running',
  },
  {
    id: 's3',
    stationId: 'PS5-01',
    stationName: 'Console One',
    stationType: 'ps5',
    customerName: 'Riya Sharma',
    startTime: isoMinutesAgo(48),
    minutesUsed: 48,
    ratePerHour: 150,
    addOns: [{ label: 'Nachos', amount: 90 }],
    status: 'running',
  },
];

export const initialTransactions: Transaction[] = [
  { id: 't1', time: isoMinutesAgo(8), customerName: 'Karan Patel', stationName: 'PC-03', type: 'session', amount: 250, method: 'upi', status: 'paid' },
  { id: 't2', time: isoMinutesAgo(52), customerName: 'Riya Sharma', stationName: 'PS5-01', type: 'snack', amount: 90, method: 'cash', status: 'paid' },
  { id: 't3', time: isoMinutesAgo(95), customerName: 'Aarav Mehta', stationName: 'PC-01', type: 'snack', amount: 60, method: 'upi', status: 'paid' },
  { id: 't4', time: isoMinutesAgo(140), customerName: 'Sneha Rao', stationName: 'PS5-02', type: 'session', amount: 300, method: 'card', status: 'paid' },
  { id: 't5', time: isoMinutesAgo(180), customerName: 'Vikram Nair', stationName: 'PC-02', type: 'membership', amount: 999, method: 'upi', status: 'paid' },
  { id: 't6', time: isoMinutesAgo(240), customerName: 'Ananya Iyer', stationName: 'PC-01', type: 'session', amount: 150, method: 'cash', status: 'paid' },
  { id: 't7', time: isoMinutesAgo(320), customerName: 'Rohit Das', stationName: 'PC-03', type: 'session', amount: 400, method: 'upi', status: 'paid' },
  { id: 't8', time: isoMinutesAgo(420), customerName: 'Megha Kapoor', stationName: 'PS5-01', type: 'session', amount: 450, method: 'card', status: 'paid' },
  { id: 't9', time: isoMinutesAgo(500), customerName: 'Aditya Joshi', stationName: 'PC-04', type: 'session', amount: 200, method: 'cash', status: 'pending' },
];

export const initialCustomers: Customer[] = [
  { id: 'c1', name: 'Aarav Mehta', phone: '+91 90000 11111', email: 'aarav@mail.com', visits: 42, totalSpent: 12450, lastVisit: isoMinutesAgo(72), membershipTier: 'gold', balance: 0 },
  { id: 'c2', name: 'Ishaan Gupta', phone: '+91 90000 22222', visits: 28, totalSpent: 6800, lastVisit: isoMinutesAgo(35), membershipTier: 'silver', balance: 200 },
  { id: 'c3', name: 'Riya Sharma', phone: '+91 90000 33333', visits: 19, totalSpent: 4200, lastVisit: isoMinutesAgo(48), membershipTier: 'bronze', balance: 0 },
  { id: 'c4', name: 'Karan Patel', phone: '+91 90000 44444', visits: 33, totalSpent: 9100, lastVisit: isoMinutesAgo(8), membershipTier: 'silver', balance: 0 },
  { id: 'c5', name: 'Sneha Rao', phone: '+91 90000 55555', visits: 12, totalSpent: 2600, lastVisit: isoMinutesAgo(95), membershipTier: 'none', balance: 0 },
  { id: 'c6', name: 'Vikram Nair', phone: '+91 90000 66666', visits: 51, totalSpent: 15800, lastVisit: isoMinutesAgo(180), membershipTier: 'gold', balance: 500 },
  { id: 'c7', name: 'Ananya Iyer', phone: '+91 90000 77777', visits: 8, totalSpent: 1400, lastVisit: isoMinutesAgo(240), membershipTier: 'none', balance: 0 },
  { id: 'c8', name: 'Rohit Das', phone: '+91 90000 88888', visits: 22, totalSpent: 5300, lastVisit: isoMinutesAgo(320), membershipTier: 'bronze', balance: 0 },
];

export const initialMemberships: Membership[] = [
  { id: 'm1', tier: 'gold', customerName: 'Aarav Mehta', startDate: '2026-06-01', endDate: '2026-12-01', price: 1999, discountPct: 20, status: 'active' },
  { id: 'm2', tier: 'silver', customerName: 'Ishaan Gupta', startDate: '2026-08-15', endDate: '2027-02-15', price: 999, discountPct: 12, status: 'active' },
  { id: 'm3', tier: 'gold', customerName: 'Vikram Nair', startDate: '2026-05-10', endDate: '2026-11-10', price: 1999, discountPct: 20, status: 'active' },
  { id: 'm4', tier: 'bronze', customerName: 'Riya Sharma', startDate: '2026-09-01', endDate: '2027-03-01', price: 499, discountPct: 6, status: 'active' },
  { id: 'm5', tier: 'silver', customerName: 'Karan Patel', startDate: '2026-07-20', endDate: '2027-01-20', price: 999, discountPct: 12, status: 'active' },
  { id: 'm6', tier: 'bronze', customerName: 'Rohit Das', startDate: '2026-03-01', endDate: '2026-09-01', price: 499, discountPct: 6, status: 'expired' },
];

export const initialInventory: InventoryItem[] = [
  { id: 'i1', name: 'Energy Drink 250ml', category: 'beverage', stock: 38, unitPrice: 60, reorderLevel: 15 },
  { id: 'i2', name: 'Cold Coffee 300ml', category: 'beverage', stock: 12, unitPrice: 80, reorderLevel: 10 },
  { id: 'i3', name: 'Nachos', category: 'snack', stock: 24, unitPrice: 90, reorderLevel: 12 },
  { id: 'i4', name: 'Instant Noodles', category: 'snack', stock: 6, unitPrice: 70, reorderLevel: 10 },
  { id: 'i5', name: 'DualSense Controller', category: 'peripheral', stock: 3, unitPrice: 6500, reorderLevel: 2 },
  { id: 'i6', name: 'Gaming Mouse', category: 'peripheral', stock: 7, unitPrice: 1200, reorderLevel: 3 },
  { id: 'i7', name: 'HDMI Cable 2m', category: 'accessory', stock: 14, unitPrice: 350, reorderLevel: 5 },
  { id: 'i8', name: 'Headset with Mic', category: 'accessory', stock: 2, unitPrice: 2200, reorderLevel: 3 },
];

export const initialExpenses: Expense[] = [
  { id: 'e1', date: '2026-11-01', category: 'rent', description: 'Shop rent — November', amount: 45000 },
  { id: 'e2', date: '2026-11-05', category: 'electricity', description: 'Electricity bill', amount: 8200 },
  { id: 'e3', date: '2026-11-10', category: 'salary', description: 'Staff salary — 2 employees', amount: 30000 },
  { id: 'e4', date: '2026-11-14', category: 'maintenance', description: 'PC-04 GPU repair', amount: 4500 },
  { id: 'e5', date: '2026-11-20', category: 'supplies', description: 'Snacks & beverages restock', amount: 6800 },
  { id: 'e6', date: '2026-11-25', category: 'other', description: 'Internet upgrade (500Mbps)', amount: 3200 },
];

/** 30-day revenue trend for the chart (in INR). */
export const monthlyRevenueTrend: { label: string; value: number }[] = [
  { label: 'Nov 1', value: 4200 },
  { label: 'Nov 4', value: 5100 },
  { label: 'Nov 7', value: 3800 },
  { label: 'Nov 10', value: 6400 },
  { label: 'Nov 13', value: 7100 },
  { label: 'Nov 16', value: 5200 },
  { label: 'Nov 19', value: 8400 },
  { label: 'Nov 22', value: 7600 },
  { label: 'Nov 25', value: 9100 },
  { label: 'Nov 28', value: 6850 },
];

/** Daily breakdown for last 7 days (reports). */
export const weeklyRevenue: { day: string; pc: number; ps5: number; snack: number }[] = [
  { day: 'Mon', pc: 1800, ps5: 1200, snack: 400 },
  { day: 'Tue', pc: 2400, ps5: 900, snack: 350 },
  { day: 'Wed', pc: 1500, ps5: 1500, snack: 500 },
  { day: 'Thu', pc: 2700, ps5: 2100, snack: 620 },
  { day: 'Fri', pc: 3400, ps5: 3000, snack: 850 },
  { day: 'Sat', pc: 4200, ps5: 3600, snack: 1100 },
  { day: 'Sun', pc: 3100, ps5: 2400, snack: 720 },
];
