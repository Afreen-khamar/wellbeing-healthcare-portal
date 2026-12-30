import React, { useMemo, useState } from 'react';
import { FileText, Pencil, Wallet } from 'lucide-react';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type {
  Employee,
  PaymentMethod,
  PayrollRecord,
  SalaryDeductions,
} from '../types';
import {
  computeNetSalary,
  getEligiblePaidAdvances,
} from '../utils/salaryCycle';
import {
  formatCurrency,
  formatMonthLabel,
  formatPayrollStatus,
  formatShortDate,
  payrollBadgeTone,
} from '../utils/format';
import { PayslipModal } from '../components/payroll/PayslipModal';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { InfoBanner } from '../components/ui/InfoBanner';
import { Modal } from '../components/ui/Modal';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';

function parseOptionalInput(val: string): number | undefined {
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Math.round(num);
}

export function SalaryPage() {
  const {
    employees,
    advances,
    payrollRecords,
    savePayrollRecord,
    referenceDate,
    settings,
  } = usePreviewStore();

  const [salaryMonth, setSalaryMonth] = useState(referenceDate.slice(0, 7));
  const [search, setSearch] = useState('');

  // Edit / Prepare Payroll Modal
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [existingId, setExistingId] = useState<string | undefined>(undefined);
  const [advInput, setAdvInput] = useState('');
  const [foodInput, setFoodInput] = useState('');
  const [accomInput, setAccomInput] = useState('');
  const [transInput, setTransInput] = useState('');
  const [penaltyInput, setPenaltyInput] = useState('');
  const [leaveInput, setLeaveInput] = useState('');
  const [deductedAdvIds, setDeductedAdvIds] = useState<string[]>([]);
  const [advPaymentDate, setAdvPaymentDate] = useState<string | undefined>(
    undefined,
  );
  const [amountPaidInput, setAmountPaidInput] = useState('');
  const [paymentDate, setPaymentDate] = useState(referenceDate);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.defaultPaymentMethod,
  );
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Payslip Modal
  const [payslipTarget, setPayslipTarget] = useState<{
    employee: Employee;
    record: PayrollRecord;
  } | null>(null);

  const employeeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter((emp) => emp.status !== 'left' || payrollRecords.some((p) => p.employeeId === emp.id && p.salaryMonth === salaryMonth))
      .filter(
        (emp) =>
          !q ||
          emp.fullName.toLowerCase().includes(q) ||
          emp.employeeCode.toLowerCase().includes(q),
      )
      .map((employee) => {
        const record = payrollRecords.find(
          (p) => p.employeeId === employee.id && p.salaryMonth === salaryMonth,
        );
        const eligiblePaid = getEligiblePaidAdvances(
          employee.id,
          salaryMonth,
          advances,
          payrollRecords,
          record?.id,
        );
        const unpaidAdvances = advances.filter(
          (a) =>
            a.employeeId === employee.id &&
            a.salaryMonth === salaryMonth &&
            a.status === 'not_paid',
        );
        return { employee, record, eligiblePaid, unpaidAdvances };
      });
  }, [advances, employees, payrollRecords, salaryMonth, search]);

  const totals = useMemo(() => {
    let totalNet = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    for (const row of employeeRows) {
      if (row.record) {
        totalNet += row.record.netPayable;
        totalPaid += row.record.amountPaid;
        totalRemaining += row.record.remainingBalance;
      } else {
        const eligibleSum = row.eligiblePaid.reduce((s, a) => s + a.amount, 0);
        const estNet = Math.max(0, row.employee.monthlySalary - eligibleSum);
        totalNet += estNet;
        totalRemaining += estNet;
      }
    }
    return { totalNet, totalPaid, totalRemaining };
  }, [employeeRows]);

  const openPayrollEditor = (employee: Employee) => {
    const existing = payrollRecords.find(
      (p) => p.employeeId === employee.id && p.salaryMonth === salaryMonth,
    );
    const eligiblePaid = getEligiblePaidAdvances(
      employee.id,
      salaryMonth,
      advances,
      payrollRecords,
      existing?.id,
    );

    setEditingEmp(employee);
    setExistingId(existing?.id);
    setFormError(null);

    if (existing) {
      setAdvInput(existing.deductions.advance ? String(existing.deductions.advance) : '');
      setFoodInput(existing.deductions.food ? String(existing.deductions.food) : '');
      setAccomInput(
        existing.deductions.accommodation
          ? String(existing.deductions.accommodation)
          : '',
      );
      setTransInput(
        existing.deductions.transport ? String(existing.deductions.transport) : '',
      );
      setPenaltyInput(
        existing.deductions.penalty ? String(existing.deductions.penalty) : '',
      );
      setLeaveInput(existing.deductions.leave ? String(existing.deductions.leave) : '');
      setDeductedAdvIds(existing.deductedAdvanceIds);
      setAdvPaymentDate(existing.advancePaymentDate);
      setAmountPaidInput(existing.amountPaid > 0 ? String(existing.amountPaid) : '');
      setPaymentDate(existing.paymentDate ?? referenceDate);
      setPaymentMethod(existing.paymentMethod ?? settings.defaultPaymentMethod);
      setReference(existing.reference ?? '');
      setNote(existing.note ?? '');
    } else {
      // Auto-populate Paid, not-yet-deducted advances ONLY!
      const autoAdvSum = eligiblePaid.reduce((s, a) => s + a.amount, 0);
      const dates = eligiblePaid
        .map((a) => a.paymentDate)
        .filter((d): d is string => Boolean(d));

      setAdvInput(autoAdvSum > 0 ? String(autoAdvSum) : '');
      setFoodInput('');
      setAccomInput('');
      setTransInput('');
      setPenaltyInput('');
      setLeaveInput('');
      setDeductedAdvIds(eligiblePaid.map((a) => a.id));
      setAdvPaymentDate(dates[dates.length - 1]);
      setAmountPaidInput('');
      setPaymentDate(referenceDate);
      setPaymentMethod(settings.defaultPaymentMethod);
      setReference('');
      setNote('');
    }
  };

  const liveDeductions: SalaryDeductions = useMemo(
    () => ({
      advance: parseOptionalInput(advInput),
      food: parseOptionalInput(foodInput),
      accommodation: parseOptionalInput(accomInput),
      transport: parseOptionalInput(transInput),
      penalty: parseOptionalInput(penaltyInput),
      leave: parseOptionalInput(leaveInput),
    }),
    [accomInput, advInput, foodInput, leaveInput, penaltyInput, transInput],
  );

  const liveCalc = useMemo(() => {
    if (!editingEmp) return { totalDeductions: 0, netPayable: 0 };
    return computeNetSalary(editingEmp.monthlySalary, liveDeductions);
  }, [editingEmp, liveDeductions]);

  const handleSave = async (e: React.FormEvent, openPayslipAfter = false) => {
    e.preventDefault();
    if (!editingEmp || submitting) return;

    if (liveCalc.totalDeductions > editingEmp.monthlySalary) {
      setFormError(
        `Total deductions (${formatCurrency(liveCalc.totalDeductions)}) cannot exceed monthly salary (${formatCurrency(editingEmp.monthlySalary)}).`,
      );
      return;
    }

    const paidNum = amountPaidInput.trim() ? Number(amountPaidInput) : 0;
    if (!Number.isFinite(paidNum) || paidNum < 0) {
      setFormError('Amount paid cannot be negative.');
      return;
    }
    if (paidNum > liveCalc.netPayable) {
      setFormError(
        `Amount paid cannot exceed Net Salary (${formatCurrency(liveCalc.netPayable)}).`,
      );
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const saved = await savePayrollRecord({
        employeeId: editingEmp.id,
        salaryMonth,
        baseSalary: editingEmp.monthlySalary,
        deductions: liveDeductions,
        deductedAdvanceIds: liveDeductions.advance ? deductedAdvIds : [],
        advancePaymentDate: liveDeductions.advance ? advPaymentDate : undefined,
        amountPaid: paidNum,
        paymentDate: paidNum > 0 ? paymentDate : undefined,
        paymentMethod: paidNum > 0 ? paymentMethod : undefined,
        reference,
        note,
      });

      const empRef = editingEmp;
      setEditingEmp(null);

      if (openPayslipAfter) {
        setPayslipTarget({ employee: empRef, record: saved });
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save payroll record.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openQuickPayslip = (employee: Employee, record?: PayrollRecord) => {
    if (record) {
      setPayslipTarget({ employee, record });
      return;
    }
    // Generate draft preview payslip if not saved yet
    const eligiblePaid = getEligiblePaidAdvances(
      employee.id,
      salaryMonth,
      advances,
      payrollRecords,
    );
    const advSum = eligiblePaid.reduce((s, a) => s + a.amount, 0);
    const deductions: SalaryDeductions = advSum > 0 ? { advance: advSum } : {};
    const { totalDeductions, netPayable } = computeNetSalary(
      employee.monthlySalary,
      deductions,
    );
    const draft: PayrollRecord = {
      id: `draft_${employee.id}_${salaryMonth}`,
      employeeId: employee.id,
      salaryMonth,
      baseSalary: employee.monthlySalary,
      deductions,
      deductedAdvanceIds: eligiblePaid.map((a) => a.id),
      advancePaymentDate: eligiblePaid.find((a) => a.paymentDate)?.paymentDate,
      totalDeductions,
      netPayable,
      amountPaid: 0,
      remainingBalance: netPayable,
      status: 'unpaid',
      updatedAt: new Date().toISOString(),
    };
    setPayslipTarget({ employee, record: draft });
  };

  const editingUnpaidAdvances = useMemo(() => {
    if (!editingEmp) return [];
    return advances.filter(
      (a) =>
        a.employeeId === editingEmp.id &&
        a.salaryMonth === salaryMonth &&
        a.status === 'not_paid',
    );
  }, [advances, editingEmp, salaryMonth]);

  const editingEligibleAdvances = useMemo(() => {
    if (!editingEmp) return [];
    return getEligiblePaidAdvances(
      editingEmp.id,
      salaryMonth,
      advances,
      payrollRecords,
      existingId,
    );
  }, [advances, editingEmp, existingId, payrollRecords, salaryMonth]);

  return (
    <div className="space-y-4 lg:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Salary &amp; Payslips
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage fixed salaries, optional deductions, payments, and A4 payslips
            ({formatMonthLabel(salaryMonth)}).
          </p>
        </div>

        <Input
          type="month"
          aria-label="Select salary month"
          value={salaryMonth}
          onChange={(e) => setSalaryMonth(e.target.value)}
          className="h-11 w-full sm:w-48"
        />
      </div>

      {/* Monthly Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[16px] border border-border bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Net payroll payable
          </p>
          <p className="mt-1 text-2xl font-extrabold text-brand tabular-nums">
            {formatCurrency(totals.totalNet)}
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Total paid
          </p>
          <p className="mt-1 text-2xl font-extrabold text-success-text tabular-nums">
            {formatCurrency(totals.totalPaid)}
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Remaining balance
          </p>
          <p className="mt-1 text-2xl font-extrabold text-warning-text tabular-nums">
            {formatCurrency(totals.totalRemaining)}
          </p>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by employee name or ID"
        className="w-full lg:max-w-md"
      />

      <div className="space-y-3">
        {employeeRows.map(({ employee, record, eligiblePaid, unpaidAdvances }) => {
          const base = employee.monthlySalary;
          const totalDed = record
            ? record.totalDeductions
            : eligiblePaid.reduce((s, a) => s + a.amount, 0);
          const net = record ? record.netPayable : Math.max(0, base - totalDed);
          const paid = record ? record.amountPaid : 0;
          const remaining = record ? record.remainingBalance : net;
          const status = record ? record.status : 'unpaid';

          return (
            <div
              key={employee.id}
              className="flex flex-col justify-between gap-4 rounded-[16px] border border-border bg-white p-4 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  name={employee.fullName}
                  src={employee.photoUrl}
                  status={employee.status}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[15px] font-bold text-ink">
                      {employee.fullName}
                    </p>
                    <StatusBadge
                      label={formatPayrollStatus(status)}
                      tone={payrollBadgeTone(status)}
                    />
                  </div>
                  <p className="text-xs font-semibold text-brand tabular-nums">
                    {employee.employeeCode} · {employee.role}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
                    Salary {formatCurrency(base)} · Deductions{' '}
                    {formatCurrency(totalDed)} · Net{' '}
                    <strong className="text-ink">{formatCurrency(net)}</strong>
                    {paid > 0 ? ` · Paid ${formatCurrency(paid)}` : ''}
                    {remaining > 0 && paid > 0
                      ? ` · Bal ${formatCurrency(remaining)}`
                      : ''}
                  </p>
                  {unpaidAdvances.length > 0 && (
                    <p className="mt-0.5 text-[11px] font-semibold text-warning-text">
                      Has Not Paid advance (not deducted)
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  variant="lavender"
                  size="sm"
                  onClick={() => openPayrollEditor(employee)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{record ? 'Edit deductions / pay' : 'Prepare salary'}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openQuickPayslip(employee, record)}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Payslip</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <InfoBanner>
        Net Salary = Monthly Salary − Total Deductions. Empty deduction fields
        stay blank in the UI and payslip (counted as zero). Paid advances are
        deducted once without duplicates; Not Paid advances are never deducted.
      </InfoBanner>

      {/* Edit Deductions & Record Payment Modal */}
      <Modal
        open={Boolean(editingEmp)}
        onClose={() => setEditingEmp(null)}
        title={
          editingEmp ? `Salary · ${editingEmp.fullName}` : 'Salary calculation'
        }
        subtitle={
          editingEmp
            ? `${editingEmp.employeeCode} · ${formatMonthLabel(salaryMonth)}`
            : ''
        }
        maxWidthClass="max-w-2xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setEditingEmp(null)}>
              Cancel
            </Button>
            <Button
              variant="lavender"
              type="button"
              onClick={(e) => handleSave(e, true)}
            >
              <FileText className="h-4 w-4" />
              <span>Save &amp; Open Payslip</span>
            </Button>
            <Button type="submit" form="payroll-form">
              Save payroll
            </Button>
          </div>
        }
      >
        {editingEmp && (
          <form
            id="payroll-form"
            onSubmit={(e) => handleSave(e, false)}
            className="space-y-4"
            noValidate
          >
            <PreviewModeNotice compact />

            {formError && (
              <p
                role="alert"
                className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
              >
                {formError}
              </p>
            )}

            {/* Live Calculation Summary */}
            <div className="grid grid-cols-3 gap-2.5 rounded-[12px] bg-lavender p-3.5 text-center">
              <div>
                <p className="text-[11px] font-bold uppercase text-lavender-text">
                  Fixed Salary
                </p>
                <p className="mt-0.5 text-base font-extrabold text-ink tabular-nums">
                  {formatCurrency(editingEmp.monthlySalary)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-lavender-text">
                  Total Deductions
                </p>
                <p className="mt-0.5 text-base font-extrabold text-danger-text tabular-nums">
                  {formatCurrency(liveCalc.totalDeductions)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-lavender-text">
                  Net Payable
                </p>
                <p className="mt-0.5 text-base font-extrabold text-brand tabular-nums">
                  {formatCurrency(liveCalc.netPayable)}
                </p>
              </div>
            </div>

            {editingEligibleAdvances.length > 0 && (
              <div className="rounded-[12px] bg-success-bg px-3.5 py-2.5 text-xs text-success-text">
                <strong>Paid advance(s) detected:</strong>{' '}
                {editingEligibleAdvances
                  .map(
                    (a) =>
                      `${formatCurrency(a.amount)}${a.paymentDate ? ` (paid ${formatShortDate(a.paymentDate)})` : ''}`,
                  )
                  .join(', ')}
                . Auto-populated below and protected against duplicate deduction.
              </div>
            )}

            {editingUnpaidAdvances.length > 0 && (
              <div className="rounded-[12px] bg-warning-bg px-3.5 py-2.5 text-xs text-warning-text">
                <strong>Not Paid advance ignored:</strong>{' '}
                {editingUnpaidAdvances.map((a) => formatCurrency(a.amount)).join(', ')}{' '}
                is marked <strong>Not Paid</strong> and is NOT deducted.
              </div>
            )}

            {/* Six Optional Deduction Fields */}
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Optional deductions (leave blank if not applicable)
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                <Field
                  label={`Advance (${appConfig.currencySymbol})`}
                  htmlFor="ded-adv"
                >
                  <Input
                    id="ded-adv"
                    type="number"
                    min={0}
                    value={advInput}
                    onChange={(e) => setAdvInput(e.target.value)}
                    placeholder="Blank"
                  />
                </Field>
                <Field
                  label={`Food (${appConfig.currencySymbol})`}
                  htmlFor="ded-food"
                >
                  <Input
                    id="ded-food"
                    type="number"
                    min={0}
                    value={foodInput}
                    onChange={(e) => setFoodInput(e.target.value)}
                    placeholder="Blank"
                  />
                </Field>
                <Field
                  label={`Accommodation (${appConfig.currencySymbol})`}
                  htmlFor="ded-accom"
                >
                  <Input
                    id="ded-accom"
                    type="number"
                    min={0}
                    value={accomInput}
                    onChange={(e) => setAccomInput(e.target.value)}
                    placeholder="Blank"
                  />
                </Field>
                <Field
                  label={`Transport (${appConfig.currencySymbol})`}
                  htmlFor="ded-trans"
                >
                  <Input
                    id="ded-trans"
                    type="number"
                    min={0}
                    value={transInput}
                    onChange={(e) => setTransInput(e.target.value)}
                    placeholder="Blank"
                  />
                </Field>
                <Field
                  label={`Penalty (${appConfig.currencySymbol})`}
                  htmlFor="ded-pen"
                >
                  <Input
                    id="ded-pen"
                    type="number"
                    min={0}
                    value={penaltyInput}
                    onChange={(e) => setPenaltyInput(e.target.value)}
                    placeholder="Blank"
                  />
                </Field>
                <Field
                  label={`Leave (${appConfig.currencySymbol})`}
                  htmlFor="ded-leave"
                >
                  <Input
                    id="ded-leave"
                    type="number"
                    min={0}
                    value={leaveInput}
                    onChange={(e) => setLeaveInput(e.target.value)}
                    placeholder="Blank"
                  />
                </Field>
              </div>
            </div>

            {/* Payment Details */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Salary payout
                </p>
                <button
                  type="button"
                  onClick={() => setAmountPaidInput(String(liveCalc.netPayable))}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Fill full net salary ({formatCurrency(liveCalc.netPayable)})
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <Field
                  label={`Amount paid (${appConfig.currencySymbol})`}
                  htmlFor="pay-paid"
                >
                  <Input
                    id="pay-paid"
                    type="number"
                    min={0}
                    value={amountPaidInput}
                    onChange={(e) => setAmountPaidInput(e.target.value)}
                    placeholder="0 (Unpaid)"
                  />
                </Field>
                <Field label="Payment date" htmlFor="pay-date">
                  <Input
                    id="pay-date"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                  />
                </Field>
                <Field label="Method" htmlFor="pay-method">
                  <Select
                    id="pay-method"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                  >
                    <option value="bank_transfer">Bank transfer</option>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field label="Reference (optional)" htmlFor="pay-ref">
                  <Input
                    id="pay-ref"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="UTR / receipt reference"
                  />
                </Field>
                <Field label="Note (optional)" htmlFor="pay-note">
                  <Input
                    id="pay-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional remark"
                  />
                </Field>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* A4 Payslip Modal */}
      <PayslipModal
        open={Boolean(payslipTarget)}
        onClose={() => setPayslipTarget(null)}
        employee={payslipTarget?.employee ?? null}
        record={payslipTarget?.record ?? null}
      />

      {/* Unused icon import safeguard */}
      <span className="hidden" aria-hidden="true">
        <Wallet />
      </span>
    </div>
  );
}
