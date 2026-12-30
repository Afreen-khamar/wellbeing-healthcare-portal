import { useMemo } from 'react';
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  HeartPulse,
  Plus,
  ReceiptText,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import { formatBannerDate, formatCurrency } from '../utils/format';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage() {
  const {
    employees,
    clients,
    attendance,
    payrollRecords,
    notifications,
    referenceDate,
    settings,
  } = usePreviewStore();

  const currentMonth = referenceDate.slice(0, 7);

  const metrics = useMemo(() => {
    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((e) => e.status === 'active').length;

    const totalClients = clients.length;
    const activeClients = clients.filter((c) => c.status === 'active').length;
    const completedClients = clients.filter((c) => c.status === 'completed').length;

    const todayAtt = attendance.filter((a) => a.date === referenceDate);
    const presentToday = todayAtt.filter((a) => a.status === 'present').length;
    const halfDayToday = todayAtt.filter((a) => a.status === 'half_day').length;
    const absentToday = todayAtt.filter((a) => a.status === 'absent').length;
    const offToday = todayAtt.filter(
      (a) => a.status === 'weekly_off' || a.status === 'holiday',
    ).length;

    const monthPayroll = payrollRecords.filter(
      (p) => p.salaryMonth === currentMonth,
    );
    const payrollNet = monthPayroll.reduce((s, p) => s + p.netPayable, 0);
    const payrollPaid = monthPayroll.reduce((s, p) => s + p.amountPaid, 0);
    const payrollRemaining = monthPayroll.reduce(
      (s, p) => s + p.remainingBalance,
      0,
    );

    return {
      totalEmployees,
      activeEmployees,
      totalClients,
      activeClients,
      completedClients,
      todayMarked: todayAtt.length,
      presentToday,
      halfDayToday,
      absentToday,
      offToday,
      payrollNet,
      payrollPaid,
      payrollRemaining,
      payrollCount: monthPayroll.length,
    };
  }, [attendance, clients, currentMonth, employees, payrollRecords, referenceDate]);

  const recentActivities = notifications.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Greeting Banner — Official Blue & Green gradient */}
      <section className="hero-gradient rounded-[20px] p-6 text-white lg:flex lg:items-center lg:justify-between lg:p-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/85">
            {formatBannerDate(referenceDate)}
          </p>
          <h1 className="mt-2.5 text-[26px] font-extrabold tracking-tight lg:text-[32px]">
            Welcome, {settings.ownerDisplayName}
          </h1>
          <p className="mt-1 text-sm text-white/90 lg:text-base">
            {settings.appDisplayName} ·{' '}
            <span className="italic">{settings.tagline}</span>
          </p>
        </div>

        <div className="mt-4 inline-flex items-center gap-3 rounded-[16px] bg-white/95 p-2 shadow-sm lg:mt-0">
          <img
            src={settings.logoUrl}
            alt={settings.appDisplayName}
            className="h-12 w-auto object-contain"
          />
        </div>
      </section>

      {/* Quick actions */}
      <section className="space-y-3">
        <h2 className="text-[18px] font-bold tracking-tight text-ink">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            to="/employees?action=add"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-lavender px-3 text-sm font-semibold text-brand transition-colors hover:bg-lavender-hover"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span className="truncate">Add employee</span>
          </Link>

          <Link
            to="/clients?action=add"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-accent-green px-3 text-sm font-semibold text-white transition-colors hover:bg-accent-green-hover"
          >
            <HeartPulse className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="truncate">Add client</span>
          </Link>

          <Link
            to="/attendance?action=mark"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-brand px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <CalendarCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="truncate">Mark attendance</span>
          </Link>

          <Link
            to="/salary"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-lavender px-3 text-sm font-semibold text-brand transition-colors hover:bg-lavender-hover"
          >
            <Wallet className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="truncate">Salary &amp; payslips</span>
          </Link>
        </div>
      </section>

      {/* Required Overview KPIs (NO outstanding advance balance!) */}
      <section className="space-y-3">
        <h2 className="text-[18px] font-bold tracking-tight text-ink">
          At a glance
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard
            value={metrics.totalEmployees}
            label="Total employees"
            icon={<Users className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/employees"
            compact
          />
          <StatCard
            value={metrics.activeEmployees}
            label="Active employees"
            icon={<UserCheck className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/employees?status=active"
            compact
          />
          <StatCard
            value={metrics.totalClients}
            label="Total clients"
            icon={<HeartPulse className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/clients"
            compact
          />
          <StatCard
            value={metrics.activeClients}
            label="Active clients"
            icon={<HeartPulse className="h-[18px] w-[18px] text-accent-green" strokeWidth={1.9} />}
            to="/clients?tab=active"
            compact
          />
          <StatCard
            value={metrics.completedClients}
            label="Completed clients"
            icon={<CheckCircle2 className="h-[18px] w-[18px] text-accent-green" strokeWidth={1.9} />}
            to="/clients?tab=completed"
            compact
          />
        </div>
      </section>

      {/* Today's Attendance & Monthly Payroll Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">Today&apos;s attendance</h2>
              <p className="text-xs text-ink-muted">
                {metrics.todayMarked} active staff marked today
              </p>
            </div>
            <Link
              to="/attendance"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Open attendance
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-[12px] bg-success-bg p-3 text-center">
              <p className="text-xl font-extrabold text-success-text tabular-nums">
                {metrics.presentToday}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-success-text">
                Present
              </p>
            </div>
            <div className="rounded-[12px] bg-warning-bg p-3 text-center">
              <p className="text-xl font-extrabold text-warning-text tabular-nums">
                {metrics.halfDayToday}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-warning-text">
                Half-day
              </p>
            </div>
            <div className="rounded-[12px] bg-danger-bg p-3 text-center">
              <p className="text-xl font-extrabold text-danger-text tabular-nums">
                {metrics.absentToday}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-danger-text">
                Absent
              </p>
            </div>
            <div className="rounded-[12px] bg-neutral-bg p-3 text-center">
              <p className="text-xl font-extrabold text-neutral-text tabular-nums">
                {metrics.offToday}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-neutral-text">
                Off / Holiday
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">
                Monthly payroll summary
              </h2>
              <p className="text-xs text-ink-muted">
                {currentMonth} · {metrics.payrollCount} prepared records
              </p>
            </div>
            <Link
              to="/payroll"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Payroll history
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-[12px] bg-lavender p-3">
              <p className="text-[11px] font-semibold text-lavender-text">
                Net payable
              </p>
              <p className="mt-1 text-base font-extrabold text-brand tabular-nums">
                {formatCurrency(metrics.payrollNet)}
              </p>
            </div>
            <div className="rounded-[12px] bg-success-bg p-3">
              <p className="text-[11px] font-semibold text-success-text">
                Paid
              </p>
              <p className="mt-1 text-base font-extrabold text-success-text tabular-nums">
                {formatCurrency(metrics.payrollPaid)}
              </p>
            </div>
            <div className="rounded-[12px] bg-warning-bg p-3">
              <p className="text-[11px] font-semibold text-warning-text">
                Remaining
              </p>
              <p className="mt-1 text-base font-extrabold text-warning-text tabular-nums">
                {formatCurrency(metrics.payrollRemaining)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Recent Activities */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold tracking-tight text-ink">
            Recent activities
          </h2>
          <Link
            to="/notifications"
            className="text-xs font-semibold text-brand hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {recentActivities.map((item) => (
            <Link
              key={item.id}
              to={item.targetPath ?? '/notifications'}
              className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4 transition-colors hover:border-border-strong hover:bg-surface-subtle"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand">
                  {item.category === 'salary' ? (
                    <ReceiptText className="h-5 w-5" strokeWidth={1.9} />
                  ) : item.category === 'client' || item.category === 'assignment' ? (
                    <HeartPulse className="h-5 w-5 text-accent-green" strokeWidth={1.9} />
                  ) : (
                    <Bell className="h-5 w-5" strokeWidth={1.9} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-ink">
                    {item.title}
                  </p>
                  <p className="truncate text-sm text-ink-secondary">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.unread && <StatusBadge label="New" tone="warning" />}
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
