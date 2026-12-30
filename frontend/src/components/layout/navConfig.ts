import {
  CalendarCheck,
  HandCoins,
  HeartPulse,
  Home,
  MoreHorizontal,
  ReceiptText,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

/**
 * Exact 8-item desktop navigation matching WellBeing Healthcare Service requirements.
 * Reports section intentionally removed.
 */
export const DESKTOP_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: Home, exact: true },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/clients', label: 'Clients', icon: HeartPulse },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/salary', label: 'Salary & Payslips', icon: Wallet },
  { to: '/advances', label: 'Advances', icon: HandCoins },
  { to: '/payroll', label: 'Payroll History', icon: ReceiptText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const MOBILE_BOTTOM_NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: Home, exact: true },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/clients', label: 'Clients', icon: HeartPulse },
  { to: '/salary', label: 'Salary', icon: Wallet },
  { to: '/more', label: 'More', icon: MoreHorizontal },
];

export const MORE_ROUTE_PREFIXES = [
  '/more',
  '/attendance',
  '/advances',
  '/payroll',
  '/settings',
  '/notifications',
];
