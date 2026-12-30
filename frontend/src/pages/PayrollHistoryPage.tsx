import { useMemo, useState } from 'react';
import { Download, FileText, ReceiptText } from 'lucide-react';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { Employee, PayrollRecord, PayrollStatus } from '../types';
import { buildCsv, triggerTextDownload } from '../utils/salaryCycle';
import {
  formatCurrency,
  formatMonthLabel,
  formatOptionalCurrency,
  formatPayrollStatus,
  formatShortDate,
  payrollBadgeTone,
} from '../utils/format';
import { PayslipModal } from '../components/payroll/PayslipModal';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Field';
import { FilterPills } from '../components/ui/FilterPills';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

type StatusFilter = 'all' | PayrollStatus;

export function PayrollHistoryPage() {
  const { employees, payrollRecords, showToast } = usePreviewStore();
  const [monthFilter, setMonthFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [payslipTarget, setPayslipTarget] = useState<{
    employee: Employee;
    record: PayrollRecord;
  } | null>(null);

  const filtered = useMemo(() => {
    return payrollRecords
      .filter((r) => {
        if (monthFilter && r.salaryMonth !== monthFilter) return false;
        if (employeeFilter && r.employeeId !== employeeFilter) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.salaryMonth.localeCompare(a.salaryMonth));
  }, [employeeFilter, monthFilter, payrollRecords, statusFilter]);

  const totals = useMemo(
    () => ({
      salary: filtered.reduce((s, r) => s + r.baseSalary, 0),
      deductions: filtered.reduce((s, r) => s + r.totalDeductions, 0),
      net: filtered.reduce((s, r) => s + r.netPayable, 0),
      paid: filtered.reduce((s, r) => s + r.amountPaid, 0),
      remaining: filtered.reduce((s, r) => s + r.remainingBalance, 0),
    }),
    [filtered],
  );

  const handleExportCsv = () => {
    const csv = buildCsv(
      [
        'Employee Code',
        'Employee Name',
        'Salary Month',
        'Fixed Salary',
        'Advance Deduction',
        'Food Deduction',
        'Accommodation Deduction',
        'Transport Deduction',
        'Penalty Deduction',
        'Leave Deduction',
        'Total Deductions',
        'Net Payable',
        'Amount Paid',
        'Remaining Balance',
        'Payment Date',
        'Status',
      ],
      filtered.map((r) => {
        const emp = employees.find((e) => e.id === r.employeeId);
        return [
          emp?.employeeCode ?? '',
          emp?.fullName ?? '',
          r.salaryMonth,
          r.baseSalary,
          r.deductions.advance ?? '',
          r.deductions.food ?? '',
          r.deductions.accommodation ?? '',
          r.deductions.transport ?? '',
          r.deductions.penalty ?? '',
          r.deductions.leave ?? '',
          r.totalDeductions,
          r.netPayable,
          r.amountPaid,
          r.remainingBalance,
          r.paymentDate ?? '',
          formatPayrollStatus(r.status),
        ];
      }),
    );
    triggerTextDownload(
      `wellbeing-payroll-history-${monthFilter || 'all'}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    showToast('Exported payroll history CSV');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Payroll History
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Employee-wise monthly salary records, deductions, and printable A4
            payslips.
          </p>
        </div>

        <Button variant="lavender" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total deductions" value={formatCurrency(totals.deductions)} />
        <StatCard label="Net payable" value={formatCurrency(totals.net)} />
        <StatCard label="Amount paid" value={formatCurrency(totals.paid)} />
        <StatCard label="Remaining balance" value={formatCurrency(totals.remaining)} />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="month"
            aria-label="Filter by month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="h-11 sm:w-44"
          />
          <Select
            aria-label="Filter by employee"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="sm:w-56"
          >
            <option value="">All employees</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.fullName} ({emp.employeeCode})
              </option>
            ))}
          </Select>
          {(monthFilter || employeeFilter || statusFilter !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMonthFilter('');
                setEmployeeFilter('');
                setStatusFilter('all');
              }}
            >
              Reset
            </Button>
          )}
        </div>

        <FilterPills<StatusFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'unpaid', label: 'Unpaid' },
            { value: 'partially_paid', label: 'Partially Paid' },
            { value: 'paid', label: 'Paid' },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title="No payroll records found"
          description="Try clearing filters or save a salary record in Salary & Payslips."
        />
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3.5">Employee</th>
                  <th className="px-3 py-3.5">Month</th>
                  <th className="px-3 py-3.5 text-right">Salary</th>
                  <th className="px-3 py-3.5">Individual Deductions</th>
                  <th className="px-3 py-3.5 text-right">Total Ded.</th>
                  <th className="px-3 py-3.5 text-right">Net</th>
                  <th className="px-3 py-3.5 text-right">Paid</th>
                  <th className="px-3 py-3.5 text-right">Balance</th>
                  <th className="px-3 py-3.5">Paid Date</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((r) => {
                  const emp = employees.find((e) => e.id === r.employeeId);
                  const dedParts = [
                    r.deductions.advance
                      ? `Adv: ${formatOptionalCurrency(r.deductions.advance)}`
                      : null,
                    r.deductions.food
                      ? `Food: ${formatOptionalCurrency(r.deductions.food)}`
                      : null,
                    r.deductions.accommodation
                      ? `Acc: ${formatOptionalCurrency(r.deductions.accommodation)}`
                      : null,
                    r.deductions.transport
                      ? `Trans: ${formatOptionalCurrency(r.deductions.transport)}`
                      : null,
                    r.deductions.penalty
                      ? `Pen: ${formatOptionalCurrency(r.deductions.penalty)}`
                      : null,
                    r.deductions.leave
                      ? `Leave: ${formatOptionalCurrency(r.deductions.leave)}`
                      : null,
                  ].filter(Boolean);

                  return (
                    <tr key={r.id} className="hover:bg-surface-subtle/60">
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-bold text-ink">
                          {emp?.fullName ?? 'Employee'}
                        </p>
                        <p className="text-xs font-semibold text-brand tabular-nums">
                          {emp?.employeeCode ?? '—'}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-ink-secondary">
                        {formatMonthLabel(r.salaryMonth)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums">
                        {formatCurrency(r.baseSalary)}
                      </td>
                      <td className="min-w-[160px] px-3 py-3.5 text-xs text-ink-secondary">
                        {dedParts.length > 0 ? dedParts.join(' · ') : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-danger-text tabular-nums">
                        {r.totalDeductions > 0
                          ? formatCurrency(r.totalDeductions)
                          : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-extrabold text-brand tabular-nums">
                        {formatCurrency(r.netPayable)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-bold text-success-text tabular-nums">
                        {formatCurrency(r.amountPaid)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-bold text-warning-text tabular-nums">
                        {formatCurrency(r.remainingBalance)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-ink-secondary tabular-nums">
                        {r.paymentDate ? formatShortDate(r.paymentDate) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <StatusBadge
                          label={formatPayrollStatus(r.status)}
                          tone={payrollBadgeTone(r.status)}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Button
                          variant="lavender"
                          size="sm"
                          onClick={() => {
                            if (emp) setPayslipTarget({ employee: emp, record: r });
                          }}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Open</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PayslipModal
        open={Boolean(payslipTarget)}
        onClose={() => setPayslipTarget(null)}
        employee={payslipTarget?.employee ?? null}
        record={payslipTarget?.record ?? null}
      />
    </div>
  );
}
