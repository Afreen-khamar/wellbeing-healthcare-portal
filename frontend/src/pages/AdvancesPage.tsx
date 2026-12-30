import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  HandCoins,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { AdvancePaymentStatus, AdvanceRecord } from '../types';
import { calculateDefaultAdvance } from '../utils/salaryCycle';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
} from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState, PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select, Textarea } from '../components/ui/Field';
import { FilterPills } from '../components/ui/FilterPills';
import { InfoBanner } from '../components/ui/InfoBanner';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

type StatusFilter = 'all' | AdvancePaymentStatus;

/**
 * Advance Management (WellBeing Healthcare Service rules):
 * - Default advance amount = 15% of employee's monthly fixed salary (auto-calculated, editable).
 * - Payment status: Paid / Not Paid.
 * - Deducted from salary ONLY if status === 'paid'.
 * - Records exact payment date.
 * - NO repayment, NO outstanding advance balances, NO automatic monthly deduction.
 */
export function AdvancesPage() {
  const {
    employees,
    advances,
    addAdvance,
    updateAdvance,
    deleteAdvance,
    referenceDate,
  } = usePreviewStore();

  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdvance, setEditingAdvance] = useState<AdvanceRecord | null>(null);
  const [deletingAdvance, setDeletingAdvance] = useState<AdvanceRecord | null>(null);

  // Form state
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? '');
  const [salaryMonth, setSalaryMonth] = useState(referenceDate.slice(0, 7));
  const [defaultAmount, setDefaultAmount] = useState(0);
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<AdvancePaymentStatus>('paid');
  const [paymentDate, setPaymentDate] = useState(referenceDate);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return advances
      .filter((adv) => {
        if (monthFilter && adv.salaryMonth !== monthFilter) return false;
        if (statusFilter !== 'all' && adv.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [advances, monthFilter, statusFilter]);

  const counts = useMemo(() => {
    const paid = filtered.filter((a) => a.status === 'paid');
    const notPaid = filtered.filter((a) => a.status === 'not_paid');
    return {
      totalCount: filtered.length,
      paidCount: paid.length,
      paidTotal: paid.reduce((s, a) => s + a.amount, 0),
      notPaidCount: notPaid.length,
    };
  }, [filtered]);

  const openCreateModal = () => {
    const firstEmp = employees.find((e) => e.status === 'active') ?? employees[0];
    const calcDefault = firstEmp ? calculateDefaultAdvance(firstEmp.monthlySalary) : 0;
    setEditingAdvance(null);
    setEmployeeId(firstEmp?.id ?? '');
    setSalaryMonth(referenceDate.slice(0, 7));
    setDefaultAmount(calcDefault);
    setAmount(String(calcDefault));
    setStatus('paid');
    setPaymentDate(referenceDate);
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (adv: AdvanceRecord) => {
    setEditingAdvance(adv);
    setEmployeeId(adv.employeeId);
    setSalaryMonth(adv.salaryMonth);
    setDefaultAmount(adv.defaultAmount);
    setAmount(String(adv.amount));
    setStatus(adv.status);
    setPaymentDate(adv.paymentDate ?? referenceDate);
    setNotes(adv.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleEmployeeChange = (newEmpId: string) => {
    setEmployeeId(newEmpId);
    const emp = employees.find((e) => e.id === newEmpId);
    if (emp && !editingAdvance) {
      const calcDefault = calculateDefaultAdvance(emp.monthlySalary);
      setDefaultAmount(calcDefault);
      setAmount(String(calcDefault));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!employeeId) {
      setFormError('Select an employee.');
      return;
    }
    if (!salaryMonth) {
      setFormError('Select a salary month.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Enter a valid positive advance amount.');
      return;
    }
    if (status === 'paid' && !paymentDate) {
      setFormError('Exact advance payment date is required when status is Paid.');
      return;
    }

    const payload = {
      employeeId,
      salaryMonth,
      defaultAmount,
      amount: Math.round(amt),
      status,
      paymentDate: status === 'paid' ? paymentDate : undefined,
      notes,
    };

    setSubmitting(true);
    setFormError(null);
    try {
      if (editingAdvance) {
        await updateAdvance(editingAdvance.id, payload);
      } else {
        await addAdvance(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save advance.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEmployee = employees.find((e) => e.id === employeeId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Advances
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Default advance is {appConfig.defaultAdvancePercent}% of fixed
            monthly salary (editable). Only Paid advances are deducted.
          </p>
        </div>

        <Button size="lg" onClick={openCreateModal}>
          <Plus className="h-4 w-4" strokeWidth={2.3} />
          <span>Create advance</span>
        </Button>
      </div>

      {/* Summary cards — NO outstanding advance balance */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Total advance records"
          value={counts.totalCount}
          icon={<HandCoins className="h-5 w-5" />}
        />
        <StatCard
          label="Paid advances (eligible for deduction)"
          value={formatCurrency(counts.paidTotal)}
          subtitle={`${counts.paidCount} paid`}
          icon={<CheckCircle2 className="h-5 w-5 text-accent-green" />}
        />
        <StatCard
          label="Not Paid advances"
          value={counts.notPaidCount}
          subtitle="Never deducted from salary"
          icon={<Clock className="h-5 w-5 text-warning-text" />}
        />
      </div>

      <InfoBanner>
        The {appConfig.defaultAdvancePercent}% amount is only a default when
        creating an advance. Advances are never auto-deducted every month, and
        only advances marked <strong>Paid</strong> appear in that month&apos;s
        salary deduction.
      </InfoBanner>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Input
            type="month"
            aria-label="Filter by salary month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="h-11 w-48"
          />
          {monthFilter && (
            <Button variant="ghost" size="sm" onClick={() => setMonthFilter('')}>
              All months
            </Button>
          )}
        </div>

        <FilterPills<StatusFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'paid', label: 'Paid' },
            { value: 'not_paid', label: 'Not Paid' },
          ]}
        />
      </div>

      {/* History Table / List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<HandCoins className="h-5 w-5" />}
          title="No advance records found"
          description="Create an advance to record a Paid or Not Paid salary advance."
          action={<Button onClick={openCreateModal}>Create advance</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">Salary Month</th>
                  <th className="px-4 py-3.5">15% Default</th>
                  <th className="px-4 py-3.5">Advance Amount</th>
                  <th className="px-4 py-3.5">Payment Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((adv) => {
                  const emp = employees.find((e) => e.id === adv.employeeId);
                  return (
                    <tr key={adv.id} className="hover:bg-surface-subtle/60">
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={emp?.fullName ?? 'Employee'}
                            src={emp?.photoUrl}
                            size="sm"
                          />
                          <div>
                            <p className="font-bold text-ink">
                              {emp?.fullName ?? 'Employee'}
                            </p>
                            <p className="text-xs font-semibold text-brand tabular-nums">
                              {emp?.employeeCode ?? '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary">
                        {formatMonthLabel(adv.salaryMonth)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-ink-muted tabular-nums">
                        {formatCurrency(adv.defaultAmount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-ink tabular-nums">
                        {formatCurrency(adv.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary tabular-nums">
                        {adv.status === 'paid' && adv.paymentDate
                          ? formatShortDate(adv.paymentDate)
                          : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge
                          label={adv.status === 'paid' ? 'Paid' : 'Not Paid'}
                          tone={adv.status === 'paid' ? 'success' : 'danger'}
                        />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(adv)}
                            aria-label="Edit advance"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-lavender-muted text-ink-secondary hover:bg-lavender hover:text-brand"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingAdvance(adv)}
                            aria-label="Delete advance"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-lavender-muted text-ink-secondary hover:bg-danger-bg hover:text-danger-text"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Advance Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAdvance ? 'Edit advance' : 'Create advance'}
        subtitle={`Auto-calculated default is ${appConfig.defaultAdvancePercent}% of fixed monthly salary.`}
        maxWidthClass="max-w-xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="advance-form">
              {editingAdvance ? 'Save changes' : 'Save advance'}
            </Button>
          </div>
        }
      >
        <form id="advance-form" onSubmit={handleSubmit} className="space-y-4">
          <PreviewModeNotice compact />
          {formError && (
            <p
              role="alert"
              className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
            >
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Employee" htmlFor="adv-emp" required>
              <Select
                id="adv-emp"
                value={employeeId}
                onChange={(e) => handleEmployeeChange(e.target.value)}
                disabled={Boolean(editingAdvance)}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.employeeCode})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Salary month" htmlFor="adv-month" required>
              <Input
                id="adv-month"
                type="month"
                value={salaryMonth}
                onChange={(e) => setSalaryMonth(e.target.value)}
              />
            </Field>
          </div>

          {selectedEmployee && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-lavender px-4 py-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-lavender-text">
                  Fixed monthly salary
                </p>
                <p className="font-extrabold text-ink tabular-nums">
                  {formatCurrency(selectedEmployee.monthlySalary)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-lavender-text">
                  Default {appConfig.defaultAdvancePercent}% advance
                </p>
                <p className="font-extrabold text-brand tabular-nums">
                  {formatCurrency(defaultAmount)}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label={`Advance amount (${appConfig.currencySymbol})`}
              htmlFor="adv-amount"
              required
              hint="You can manually edit the 15% default amount."
            >
              <Input
                id="adv-amount"
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>

            <Field label="Payment status" htmlFor="adv-status" required>
              <Select
                id="adv-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as AdvancePaymentStatus)
                }
              >
                <option value="paid">Paid</option>
                <option value="not_paid">Not Paid</option>
              </Select>
            </Field>
          </div>

          {status === 'paid' ? (
            <Field
              label="Exact advance payment date"
              htmlFor="adv-date"
              required
              hint="Shown on the employee's monthly payslip when deducted."
            >
              <Input
                id="adv-date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </Field>
          ) : (
            <div className="rounded-[12px] bg-warning-bg px-3.5 py-2.5 text-xs font-semibold text-warning-text">
              Status is Not Paid: this advance will NOT be deducted from salary.
            </div>
          )}

          <Field label="Notes (optional)" htmlFor="adv-notes">
            <Textarea
              id="adv-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks"
            />
          </Field>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deletingAdvance)}
        onClose={() => setDeletingAdvance(null)}
        title="Delete advance record?"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Remove this advance entry from the preview session?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDeletingAdvance(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deletingAdvance) deleteAdvance(deletingAdvance.id);
                setDeletingAdvance(null);
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
