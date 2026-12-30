import { appConfig } from '../config/appConfig';
import type {
  AttendanceStatus,
  PaymentMethod,
  PayrollStatus,
} from '../types';

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(appConfig.currencyLocale, {
    style: 'currency',
    currency: appConfig.currencyCode,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatOptionalCurrency(amount?: number): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return '';
  }
  return formatCurrency(amount);
}

export function formatShortDate(isoDate?: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatLongDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatBannerDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date
    .toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    .toUpperCase();
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatTime12h(time24?: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatPaymentMethod(method?: PaymentMethod): string {
  switch (method) {
    case 'bank_transfer':
      return 'Bank transfer';
    case 'upi':
      return 'UPI';
    case 'cheque':
      return 'Cheque';
    case 'cash':
      return 'Cash';
    default:
      return '—';
  }
}

export function formatAttendanceStatus(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'Present';
    case 'absent':
      return 'Absent';
    case 'half_day':
      return 'Half-day';
    case 'weekly_off':
      return 'Weekly Off';
    case 'holiday':
      return 'Holiday';
  }
}

export function attendanceBadgeTone(status: AttendanceStatus) {
  switch (status) {
    case 'present':
      return 'success' as const;
    case 'absent':
      return 'danger' as const;
    case 'half_day':
      return 'warning' as const;
    case 'weekly_off':
      return 'neutral' as const;
    case 'holiday':
      return 'brand' as const;
  }
}

export function formatPayrollStatus(status: PayrollStatus): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'partially_paid':
      return 'Partially Paid';
    case 'unpaid':
    default:
      return 'Unpaid';
  }
}

export function payrollBadgeTone(status: PayrollStatus) {
  switch (status) {
    case 'paid':
      return 'success' as const;
    case 'partially_paid':
      return 'warning' as const;
    case 'unpaid':
    default:
      return 'danger' as const;
  }
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'EM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthKey(): string {
  return todayIsoDate().slice(0, 7);
}
