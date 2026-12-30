import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  History,
  MapPin,
  Pencil,
  Phone,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { StaffAssignment } from '../types';
import { formatShortDate } from '../utils/format';
import { ClientFormModal } from '../components/clients/ClientFormModal';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState, PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select, Textarea } from '../components/ui/Field';
import { InfoBanner } from '../components/ui/InfoBanner';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    getClientById,
    updateClient,
    completeClient,
    employees,
    assignments,
    assignEmployeesToClient,
    replaceStaffAssignment,
    removeStaffAssignment,
    referenceDate,
  } = usePreviewStore();

  const client = id ? getClientById(id) : undefined;

  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [replacingAssignment, setReplacingAssignment] =
    useState<StaffAssignment | null>(null);
  const [removingAssignment, setRemovingAssignment] =
    useState<StaffAssignment | null>(null);

  // Assign multiple employees state
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [assignStartDate, setAssignStartDate] = useState(referenceDate);
  const [assignRoleNote, setAssignRoleNote] = useState('');
  const [assignError, setAssignError] = useState<string | null>(null);

  // Replace staff state
  const [replacementEmpId, setReplacementEmpId] = useState('');
  const [replacedDate, setReplacedDate] = useState(referenceDate);
  const [replacementReason, setReplacementReason] = useState('');
  const [replaceError, setReplaceError] = useState<string | null>(null);

  // Remove staff state
  const [removeDate, setRemoveDate] = useState(referenceDate);
  const [removeReason, setRemoveReason] = useState('');

  // Complete client state
  const [completionDate, setCompletionDate] = useState(referenceDate);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const clientAssignments = useMemo(() => {
    if (!client) return [];
    return assignments
      .filter((a) => a.clientId === client.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [assignments, client]);

  const activeAssignments = useMemo(
    () => clientAssignments.filter((a) => a.status === 'active'),
    [clientAssignments],
  );

  const assignableEmployees = useMemo(() => {
    const alreadyAssignedIds = new Set(activeAssignments.map((a) => a.employeeId));
    return employees.filter(
      (e) => e.status === 'active' && !alreadyAssignedIds.has(e.id),
    );
  }, [activeAssignments, employees]);

  const replacementOptions = useMemo(() => {
    if (!replacingAssignment) return [];
    return employees.filter(
      (e) => e.status === 'active' && e.id !== replacingAssignment.employeeId,
    );
  }, [employees, replacingAssignment]);

  if (!client) {
    return (
      <EmptyState
        title="Client not found"
        description="This client record could not be found."
        action={
          <Link to="/clients">
            <Button variant="lavender">Back to clients</Button>
          </Link>
        }
      />
    );
  }

  const getEmployee = (empId?: string) =>
    empId ? employees.find((e) => e.id === empId) : undefined;

  const toggleEmployeeSelection = (empId: string) => {
    setSelectedEmpIds((prev) =>
      prev.includes(empId)
        ? prev.filter((item) => item !== empId)
        : [...prev, empId],
    );
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionBusy) return;
    if (selectedEmpIds.length === 0) {
      setAssignError('Select at least one employee to assign.');
      return;
    }
    if (!assignStartDate) {
      setAssignError('Start date is required.');
      return;
    }
    setActionBusy(true);
    setAssignError(null);
    try {
      await assignEmployeesToClient(
        client.id,
        selectedEmpIds,
        assignStartDate,
        assignRoleNote,
      );
      setAssignOpen(false);
      setSelectedEmpIds([]);
      setAssignRoleNote('');
    } catch (err) {
      setAssignError(
        err instanceof Error ? err.message : 'Failed to assign staff.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleReplaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replacingAssignment || actionBusy) return;
    if (!replacementEmpId) {
      setReplaceError('Select a replacement employee.');
      return;
    }
    if (!replacedDate) {
      setReplaceError('Replacement date is required.');
      return;
    }
    setActionBusy(true);
    setReplaceError(null);
    try {
      await replaceStaffAssignment(
        replacingAssignment.id,
        replacementEmpId,
        replacedDate,
        replacementReason,
      );
      setReplacingAssignment(null);
      setReplacementEmpId('');
      setReplacementReason('');
    } catch (err) {
      setReplaceError(
        err instanceof Error ? err.message : 'Failed to replace staff.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!removingAssignment || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await removeStaffAssignment(removingAssignment.id, removeDate, removeReason);
      setRemovingAssignment(null);
      setRemoveReason('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove staff.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await completeClient(client.id, completionDate || referenceDate);
      setCompleteOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to complete client.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const isCompleted = client.status === 'completed';

  return (
    <div className="space-y-5">
      <div className="hidden lg:block">
        <Link
          to={isCompleted ? '/clients?tab=completed' : '/clients'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {isCompleted ? 'Completed' : 'Active'} Clients</span>
        </Link>
      </div>

      {/* Client Hero Card */}
      <section className="rounded-[20px] border border-border bg-white p-5 lg:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                {client.fullName}
              </h1>
              <StatusBadge
                label={isCompleted ? 'Completed' : 'Active'}
                tone={isCompleted ? 'success' : 'brand'}
              />
            </div>
            <p className="mt-1 text-sm font-semibold text-brand tabular-nums">
              {client.clientCode} · {client.serviceRequired}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="lavender"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="h-4 w-4" />
              <span>Edit</span>
            </Button>
            {!isCompleted && (
              <Button
                variant="primary"
                size="sm"
                className="bg-accent-green hover:bg-accent-green-hover"
                onClick={() => {
                  setCompletionDate(referenceDate);
                  setCompleteOpen(true);
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Mark as Completed</span>
              </Button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm text-ink-secondary sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 text-brand" />
            <span className="tabular-nums">{client.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-brand" />
            <span>
              Started {formatShortDate(client.startDate)}
              {isCompleted && client.completionDate
                ? ` · Completed ${formatShortDate(client.completionDate)}`
                : ''}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>{client.address}</span>
          </div>
        </div>

        {actionError && (
          <p
            role="alert"
            className="mt-4 rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
          >
            {actionError}
          </p>
        )}

        {client.notes && (
          <p className="mt-4 rounded-[12px] bg-lavender-muted px-3.5 py-2.5 text-sm text-ink-secondary">
            <strong className="font-semibold text-ink">Notes:</strong>{' '}
            {client.notes}
          </p>
        )}
      </section>

      {/* Currently Assigned Staff */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Currently assigned staff ({activeAssignments.length})
            </h2>
            <p className="text-xs text-ink-muted">
              Multiple employees can be assigned to a client simultaneously.
            </p>
          </div>
          {!isCompleted && (
            <Button
              size="sm"
              onClick={() => {
                setSelectedEmpIds([]);
                setAssignStartDate(referenceDate);
                setAssignRoleNote('');
                setAssignError(null);
                setAssignOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" />
              <span>Assign staff</span>
            </Button>
          )}
        </div>

        {isCompleted ? (
          <InfoBanner>
            This client service is completed. All staff assignment and
            replacement records are preserved below for reference.
          </InfoBanner>
        ) : activeAssignments.length === 0 ? (
          <EmptyState
            title="No staff currently assigned"
            description="Assign one or more active employees to begin service."
            action={
              <Button onClick={() => setAssignOpen(true)}>
                <UserPlus className="h-4 w-4" />
                <span>Assign staff</span>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {activeAssignments.map((asg) => {
              const emp = getEmployee(asg.employeeId);
              return (
                <div
                  key={asg.id}
                  className="flex flex-col justify-between gap-3 rounded-[14px] border border-border bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        name={emp?.fullName ?? 'Staff'}
                        src={emp?.photoUrl}
                        status={emp?.status}
                      />
                      <div className="min-w-0">
                        <Link
                          to={emp ? `/employees/${emp.id}` : '#'}
                          className="block truncate font-bold text-ink hover:text-brand"
                        >
                          {emp?.fullName ?? 'Employee'}
                        </Link>
                        <p className="text-xs font-semibold text-brand tabular-nums">
                          {emp?.employeeCode ?? '—'} · Since{' '}
                          {formatShortDate(asg.startDate)}
                        </p>
                        {asg.roleNote && (
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {asg.roleNote}
                          </p>
                        )}
                      </div>
                    </div>
                    <StatusBadge label="Active" tone="success" />
                  </div>

                  <div className="flex gap-2 border-t border-border pt-3">
                    <Button
                      variant="lavender"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setReplacingAssignment(asg);
                        setReplacementEmpId('');
                        setReplacedDate(referenceDate);
                        setReplacementReason('');
                        setReplaceError(null);
                      }}
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      <span>Replace staff</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setRemovingAssignment(asg);
                        setRemoveDate(referenceDate);
                        setRemoveReason('');
                      }}
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Complete Assignment & Replacement History (never overwritten!) */}
      <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-brand" />
          <h2 className="text-lg font-bold text-ink">
            Complete assignment history ({clientAssignments.length})
          </h2>
        </div>

        <p className="text-xs text-ink-muted">
          Every assignment and replacement is stored permanently. Previous
          assignments are never overwritten or deleted.
        </p>

        {clientAssignments.length === 0 ? (
          <p className="py-4 text-sm text-ink-muted">
            No assignment history recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-3 py-3">Role / Shift</th>
                  <th className="px-3 py-3">Period</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3">Replacement / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {clientAssignments.map((asg) => {
                  const emp = getEmployee(asg.employeeId);
                  const rep = getEmployee(asg.replacedByEmployeeId);
                  const badge =
                    asg.status === 'active'
                      ? { label: 'Active', tone: 'success' as const }
                      : asg.status === 'replaced'
                        ? { label: 'Replaced', tone: 'warning' as const }
                        : asg.status === 'completed'
                          ? { label: 'Completed', tone: 'brand' as const }
                          : { label: 'Removed', tone: 'neutral' as const };

                  return (
                    <tr key={asg.id}>
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="font-bold text-ink">
                          {emp?.fullName ?? 'Employee'}
                        </p>
                        <p className="text-xs font-semibold text-brand tabular-nums">
                          {emp?.employeeCode ?? '—'}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-ink-secondary">
                        {asg.roleNote || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink-secondary tabular-nums">
                        {formatShortDate(asg.startDate)} →{' '}
                        {asg.endDate ? formatShortDate(asg.endDate) : 'Present'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">
                        {rep && (
                          <p className="font-semibold text-ink">
                            Replaced by {rep.fullName} ({rep.employeeCode})
                            {asg.replacedDate
                              ? ` on ${formatShortDate(asg.replacedDate)}`
                              : ''}
                          </p>
                        )}
                        {asg.replacementReason && (
                          <p className="mt-0.5 text-ink-muted">
                            Reason: {asg.replacementReason}
                          </p>
                        )}
                        {!rep && !asg.replacementReason && '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Edit Client Modal */}
      <ClientFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        clientCode={client.clientCode}
        initialClient={client}
        onSave={async (input) => {
          await updateClient(client.id, input);
        }}
      />

      {/* Assign Multiple Employees Modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign employees"
        subtitle={`Assign one or more staff to ${client.fullName} (${client.clientCode})`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="assign-form">
              Assign selected ({selectedEmpIds.length})
            </Button>
          </div>
        }
      >
        <form id="assign-form" onSubmit={handleAssignSubmit} className="space-y-4">
          <PreviewModeNotice compact />
          {assignError && (
            <p className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text">
              {assignError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Assignment start date" htmlFor="asg-start" required>
              <Input
                id="asg-start"
                type="date"
                value={assignStartDate}
                onChange={(e) => setAssignStartDate(e.target.value)}
              />
            </Field>
            <Field label="Role / shift note" htmlFor="asg-role">
              <Input
                id="asg-role"
                value={assignRoleNote}
                onChange={(e) => setAssignRoleNote(e.target.value)}
                placeholder="e.g., Day shift caregiver"
              />
            </Field>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">
              Select active employees
            </p>
            {assignableEmployees.length === 0 ? (
              <p className="rounded-[12px] bg-lavender-muted p-3 text-xs text-ink-secondary">
                All active employees are already assigned to this client.
              </p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {assignableEmployees.map((emp) => {
                  const checked = selectedEmpIds.includes(emp.id);
                  return (
                    <label
                      key={emp.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-[12px] border p-3 transition-colors ${
                        checked
                          ? 'border-brand bg-lavender'
                          : 'border-border bg-white hover:bg-surface-subtle'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEmployeeSelection(emp.id)}
                        className="h-4 w-4 accent-brand"
                      />
                      <Avatar name={emp.fullName} src={emp.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {emp.fullName}
                        </p>
                        <p className="text-xs text-brand tabular-nums">
                          {emp.employeeCode} · {emp.role}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Replace Staff Modal (creates NEW historical record!) */}
      <Modal
        open={Boolean(replacingAssignment)}
        onClose={() => setReplacingAssignment(null)}
        title="Replace assigned staff"
        subtitle="The previous assignment will be preserved in history."
      >
        {replacingAssignment && (
          <form onSubmit={handleReplaceSubmit} className="space-y-4">
            <PreviewModeNotice compact />
            {replaceError && (
              <p className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text">
                {replaceError}
              </p>
            )}

            <div className="rounded-[12px] bg-lavender-muted p-3 text-sm">
              <p className="text-xs font-bold uppercase text-ink-muted">
                Replacing
              </p>
              <p className="mt-0.5 font-bold text-ink">
                {getEmployee(replacingAssignment.employeeId)?.fullName} (
                {getEmployee(replacingAssignment.employeeId)?.employeeCode})
              </p>
            </div>

            <Field label="Replacement employee" htmlFor="rep-emp" required>
              <Select
                id="rep-emp"
                value={replacementEmpId}
                onChange={(e) => setReplacementEmpId(e.target.value)}
              >
                <option value="">Select replacement employee...</option>
                {replacementOptions.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.employeeCode}) — {emp.role}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Replacement date" htmlFor="rep-date" required>
              <Input
                id="rep-date"
                type="date"
                value={replacedDate}
                onChange={(e) => setReplacedDate(e.target.value)}
              />
            </Field>

            <Field label="Reason (optional)" htmlFor="rep-reason">
              <Textarea
                id="rep-reason"
                value={replacementReason}
                onChange={(e) => setReplacementReason(e.target.value)}
                placeholder="Reason for staff replacement"
              />
            </Field>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                onClick={() => setReplacingAssignment(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Confirm replacement</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Remove Staff Modal (keeps record in history!) */}
      <Modal
        open={Boolean(removingAssignment)}
        onClose={() => setRemovingAssignment(null)}
        title="Remove from active duty?"
        subtitle="The assignment record will remain visible in history."
        maxWidthClass="max-w-md"
      >
        {removingAssignment && (
          <form onSubmit={handleRemoveSubmit} className="space-y-4">
            <Field label="End date" htmlFor="rem-date" required>
              <Input
                id="rem-date"
                type="date"
                value={removeDate}
                onChange={(e) => setRemoveDate(e.target.value)}
              />
            </Field>
            <Field label="Reason (optional)" htmlFor="rem-reason">
              <Input
                id="rem-reason"
                value={removeReason}
                onChange={(e) => setRemoveReason(e.target.value)}
                placeholder="Optional note"
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setRemovingAssignment(null)}
              >
                Cancel
              </Button>
              <Button variant="danger" type="submit">
                Remove staff
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Mark as Completed Modal */}
      <Modal
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        title="Mark client as Completed?"
        subtitle="Moves client to Completed Clients while preserving all history."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCompleteSubmit} className="space-y-4">
          <Field label="Service completion date" htmlFor="comp-date" required>
            <Input
              id="comp-date"
              type="date"
              value={completionDate}
              onChange={(e) => setCompletionDate(e.target.value)}
            />
          </Field>
          <p className="text-xs text-ink-secondary">
            Active staff assignments ({activeAssignments.length}) will be marked
            completed with this end date. Nothing is deleted.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCompleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-accent-green hover:bg-accent-green-hover"
            >
              Mark as Completed
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
