import { useEffect } from 'react';
import { FileDown, Printer, X } from 'lucide-react';
import { usePreviewStore } from '../../context/PreviewStoreContext';
import type { Employee, PayrollRecord } from '../../types';
import {
  formatCurrency,
  formatMonthLabel,
  formatOptionalCurrency,
  formatPayrollStatus,
  formatShortDate,
} from '../../utils/format';
import { Button } from '../ui/Button';

interface PayslipModalProps {
  open: boolean;
  onClose: () => void;
  employee: Employee | null;
  record: PayrollRecord | null;
}

export function PayslipModal({
  open,
  onClose,
  employee,
  record,
}: PayslipModalProps) {
  const { settings } = usePreviewStore();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !employee || !record) return null;

  const triggerPrint = () => {
    document.body.classList.add('printing-payslip');
    const cleanup = () => {
      document.body.classList.remove('printing-payslip');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      // Fallback cleanup for browsers that skip afterprint
      window.setTimeout(cleanup, 1000);
    }, 80);
  };

  const deductionRows = [
    {
      label: 'Advance',
      amount: record.deductions.advance,
      extra:
        record.deductions.advance && record.advancePaymentDate
          ? `Paid on ${formatShortDate(record.advancePaymentDate)}`
          : undefined,
    },
    { label: 'Food', amount: record.deductions.food },
    { label: 'Accommodation', amount: record.deductions.accommodation },
    { label: 'Transport', amount: record.deductions.transport },
    { label: 'Penalty', amount: record.deductions.penalty },
    { label: 'Leave', amount: record.deductions.leave },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1b2d]/55 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Monthly Payslip"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[20px] border border-border bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-ink">
              A4 Monthly Payslip Preview
            </h2>
            <p className="text-xs text-ink-muted">
              {employee.fullName} ({employee.employeeCode}) ·{' '}
              {formatMonthLabel(record.salaryMonth)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="lavender" size="sm" onClick={triggerPrint}>
              <FileDown className="h-4 w-4" />
              <span>Export PDF</span>
            </Button>
            <Button size="sm" onClick={triggerPrint}>
              <Printer className="h-4 w-4" />
              <span>Print Payslip</span>
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payslip"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-white text-ink-secondary ring-1 ring-border hover:bg-lavender hover:text-brand"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Payslip Sheet */}
        <div className="overflow-y-auto bg-[#e9eef5] p-4 sm:p-6">
          <article className="payslip-print-root mx-auto w-full max-w-[210mm] rounded-[12px] border border-border bg-white p-6 text-[#0f1b2d] shadow-sm sm:p-10">
            {/* Company Header */}
            <header className="flex flex-col items-start justify-between gap-4 border-b-2 border-[#0b47b8] pb-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <img
                  src={settings.logoUrl}
                  alt={settings.appDisplayName}
                  className="h-16 w-auto object-contain sm:h-20"
                />
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight text-[#0b47b8] sm:text-2xl">
                    {settings.appDisplayName}
                  </h1>
                  <p className="text-sm font-semibold italic text-[#109b27]">
                    {settings.tagline}
                  </p>
                  <p className="mt-1 text-xs text-[#4c5d73]">
                    {settings.companyAddress}
                  </p>
                  <p className="text-xs text-[#4c5d73]">
                    Phone: {settings.companyPhone}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="inline-block rounded-md bg-[#eef4ff] px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-[#0b47b8]">
                  Payslip
                </span>
                <p className="mt-2 text-sm font-bold text-[#0f1b2d]">
                  {formatMonthLabel(record.salaryMonth)}
                </p>
                <p className="text-xs text-[#64748b]">
                  Status:{' '}
                  <strong className="text-[#0f1b2d]">
                    {formatPayrollStatus(record.status)}
                  </strong>
                </p>
              </div>
            </header>

            {/* Employee Metadata */}
            <section className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Employee Name
                </p>
                <p className="mt-0.5 font-bold text-[#0f1b2d]">
                  {employee.fullName}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Employee ID
                </p>
                <p className="mt-0.5 font-bold text-[#0b47b8] tabular-nums">
                  {employee.employeeCode}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Designation
                </p>
                <p className="mt-0.5 font-semibold text-[#0f1b2d]">
                  {employee.role}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Salary Month
                </p>
                <p className="mt-0.5 font-semibold text-[#0f1b2d]">
                  {formatMonthLabel(record.salaryMonth)}
                </p>
              </div>
            </section>

            {/* Earnings & Deductions Tables */}
            <section className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Earnings */}
              <div className="overflow-hidden rounded-[10px] border border-[#e2e8f0]">
                <div className="bg-[#0b47b8] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white">
                  Earnings
                </div>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-[#e2e8f0]">
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#0f1b2d]">
                        Monthly Fixed Salary
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#0f1b2d] tabular-nums">
                        {formatCurrency(record.baseSalary)}
                      </td>
                    </tr>
                    <tr className="bg-[#f8fafc]">
                      <td className="px-4 py-3 font-bold text-[#0f1b2d]">
                        Total Earnings
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#0b47b8] tabular-nums">
                        {formatCurrency(record.baseSalary)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Deductions (all 6 rows; empty fields remain '—') */}
              <div className="overflow-hidden rounded-[10px] border border-[#e2e8f0]">
                <div className="bg-[#0e6f1e] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white">
                  Deductions
                </div>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {deductionRows.map((row) => {
                      const formatted = formatOptionalCurrency(row.amount);
                      return (
                        <tr key={row.label}>
                          <td className="px-4 py-2.5 text-[#0f1b2d]">
                            <span className="font-medium">{row.label}</span>
                            {row.extra && (
                              <span className="block text-[11px] text-[#64748b]">
                                {row.extra}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-[#0f1b2d] tabular-nums">
                            {formatted || '—'}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-[#f8fafc]">
                      <td className="px-4 py-3 font-bold text-[#0f1b2d]">
                        Total Deductions
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#9b2c2c] tabular-nums">
                        {record.totalDeductions > 0
                          ? formatCurrency(record.totalDeductions)
                          : '—'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Net Salary Summary */}
            <section className="mt-6 flex flex-col justify-between gap-4 rounded-[12px] border-2 border-[#0b47b8]/25 bg-[#eef4ff] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0b47b8]">
                  Net Salary Payable
                </p>
                <p className="mt-1 text-xs text-[#4c5d73]">
                  Monthly Salary ({formatCurrency(record.baseSalary)}) − Total
                  Deductions ({formatCurrency(record.totalDeductions)})
                </p>
              </div>
              <p className="text-3xl font-extrabold tracking-tight text-[#0b47b8] tabular-nums">
                {formatCurrency(record.netPayable)}
              </p>
            </section>

            {/* Payment Details */}
            <section className="mt-5 grid grid-cols-2 gap-4 rounded-[10px] border border-[#e2e8f0] p-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#64748b]">
                  Payment Status
                </p>
                <p className="mt-0.5 font-bold text-[#0f1b2d]">
                  {formatPayrollStatus(record.status)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-[#64748b]">
                  Payment Date
                </p>
                <p className="mt-0.5 font-semibold text-[#0f1b2d] tabular-nums">
                  {record.paymentDate ? formatShortDate(record.paymentDate) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-[#64748b]">
                  Amount Paid
                </p>
                <p className="mt-0.5 font-bold text-[#0e6f1e] tabular-nums">
                  {record.amountPaid > 0 ? formatCurrency(record.amountPaid) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-[#64748b]">
                  Balance Remaining
                </p>
                <p className="mt-0.5 font-bold text-[#7a5410] tabular-nums">
                  {record.remainingBalance > 0
                    ? formatCurrency(record.remainingBalance)
                    : '—'}
                </p>
              </div>
            </section>

            {record.advancePaymentDate && record.deductions.advance ? (
              <p className="mt-3 text-xs text-[#4c5d73]">
                <strong>Advance note:</strong> Paid advance of{' '}
                {formatCurrency(record.deductions.advance)} (paid on{' '}
                {formatShortDate(record.advancePaymentDate)}) deducted in this
                payslip.
              </p>
            ) : null}

            {/* Signatures */}
            <footer className="mt-12 grid grid-cols-2 gap-10 pt-6">
              <div>
                <div className="h-12 border-b border-[#64748b]" />
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-[#4c5d73]">
                  Employee Signature
                </p>
                <p className="text-[11px] text-[#64748b]">{employee.fullName}</p>
              </div>
              <div className="text-right">
                <div className="h-12 border-b border-[#64748b]" />
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-[#4c5d73]">
                  Authorised Signature
                </p>
                <p className="text-[11px] text-[#64748b]">
                  {settings.appDisplayName}
                </p>
              </div>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
