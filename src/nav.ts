import type { PageKey } from '@/types';
import {
  LayoutDashboard,
  Monitor,
  Gamepad2,
  Gamepad,
  Receipt,
  Users,
  Crown,
  Boxes,
  Wallet,
  BarChart3,
  Settings,
  UserCircle,
  MonitorCog,
  Users2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
  group: 'main' | 'manage';
}

export const navItems: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'main' },
  { key: 'pc', label: 'PC Gaming', icon: Monitor, group: 'main' },
  { key: 'ps5', label: 'PS5 Gaming', icon: Gamepad2, group: 'main' },
  { key: 'xbox', label: 'Xbox Gaming', icon: Gamepad, group: 'main' },
  { key: 'billing', label: 'Billing', icon: Receipt, group: 'main' },
  { key: 'customers', label: 'Customers', icon: Users, group: 'manage' },
  { key: 'memberships', label: 'Memberships', icon: Crown, group: 'manage' },
  { key: 'inventory', label: 'Inventory', icon: Boxes, group: 'manage' },
  { key: 'expenses', label: 'Expenses', icon: Wallet, group: 'manage' },
  { key: 'reports', label: 'Reports', icon: BarChart3, group: 'manage' },
  { key: 'settings', label: 'Settings', icon: Settings, group: 'manage' },
  { key: 'profile', label: 'My Profile', icon: UserCircle, group: 'manage' },
  { key: 'devices', label: 'Device Control', icon: MonitorCog, group: 'manage' },
  { key: 'team', label: 'Team Access', icon: Users2, group: 'manage' },
];
