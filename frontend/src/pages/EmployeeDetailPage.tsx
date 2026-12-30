import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  HeartPulse,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import {
  attendanceBadgeTone,
  formatAttendanceStatus,
  formatCurrency,
  formatPayrollStatus,
  formatShortDate,
  formatTime12h,
  payrollBadgeTone,
} from '../utils/format';
import { EmployeeFormModal } from '../components/employees/EmployeeFormModal';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    attendance,
    payrollRecords,
    assignments,
    clients,
  } = usePreviewStore();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const employee = id ? getEmployeeById(id) : undefined;

  const details = useMemo(() => {
    if (!employee) return null;
    const empAttendance = attendance
      .filter((a) => a.employeeId === employee.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const empPayroll = payrollRecords
      .filter((p) => p.employeeId === employee.id)
      .sort((a, b) => b.salaryMonth.localeCompare(a.salaryMonth));
    const activeClientAssignments = assignments
      .filter((a) => a.employeeId === employee.id && a.status === 'active')
      .map((a) => ({
        assignment: a,
        client: clients.find((c) => c.id === a.clientId),
      }));

    return {
      empAttendance,
      empPayroll,
      activeClientAssignments,
    };
  }, [assignments, attendance, clients, employee, payrollRecords]);

  if (!employee || !details) {
    return (
      <EmptyState
        title="Employee not found"
        description="This employee record may have been removed in the current preview session."
        action={
          <Link to="/employees">
            <Button variant="lavender">Back to employees</Button>
          </Link>
        }
      />
    );
  }

  const badge =
    employee.status === 'active'
      ? { label: 'Active', tone: 'success' as const }
      : employee.status === 'inactive'
        ? { label: 'Inactive', tone: 'neutral' as const }
        : { label: 'Left', tone: 'neutral' as const };

  return (
    <div className="space-y-5">
      <div className="hidden lg:block">
        <Link
          to="/employees"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to all employees</span>
        </Link>
      </div>

      {/* Profile Header */}
      <section className="rounded-[20px] border border-border bg-white p-5 lg:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar
              name={employee.fullName}
              src={employee.photoUrl}
              status={employee.status}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                  {employee.fullName}
                </h1>
                <StatusBadge label={badge.label} tone={badge.tone} />
              </div>
              <p className="mt-0.5 text-sm font-semibold text-brand tabular-nums">
                {employee.employeeCode} · {employee.role} ({employee.department})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="lavender" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              <span>Edit</span>
            </Button>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </Button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
            <Phone className="h-4 w-4 shrink-0 text-brand" />
            <span className="tabular-nums">{employee.phone}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
            <Calendar className="h-4 w-4 shrink-0 text-brand" />
            <span>Joined {formatShortDate(employee.joiningDate)}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
            <MapPin className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">{employee.address || 'No address added'}</span>
          </div>
        </div>
      </section>

      {/* Summary Tiles (NO outstanding advance balance!) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[14px] border border-border bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Fixed monthly salary
            </span>
            <Wallet className="h-4 w-4 text-brand" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
            {formatCurrency(employee.monthlySalary)}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Optional deductions managed in Salary &amp; Payslips
          </p>
        </div>

        <div className="rounded-[14px] border border-border bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Active client duties
            </span>
            <HeartPulse className="h-4 w-4 text-accent-green" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
            {details.activeClientAssignments.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {details.activeClientAssignments.length > 0
              ? details.activeClientAssignments
                  .map((item) => item.client?.fullName)
                  .filter(Boolean)
                  .join(', ')
              : 'Not currently assigned'}
          </p>
        </div>

        <div className="rounded-[14px] border border-border bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Attendance entries
            </span>
            <Calendar className="h-4 w-4 text-brand" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
            {details.empAttendance.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Recorded in current preview
          </p>
        </div>
      </div>

      {/* Attendance & Payroll History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Recent attendance</h2>
            <Link to="/attendance" className="text-xs font-semibold text-brand hover:underline">
              Open attendance
            </Link>
          </div>
          {details.empAttendance.length === 0 ? (
            <p className="text-sm text-ink-muted">No attendance records yet.</p>
          ) : (
            <div className="space-y-2.5">
              {details.empAttendance.slice(0, 5).map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between rounded-[12px] border border-border px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {formatShortDate(rec.date)}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {(rec.status === 'present' || rec.status === 'half_day') &&
                      rec.checkIn
                        ? `${formatTime12h(rec.checkIn)}${rec.checkOut ? ` – ${formatTime12h(rec.checkOut)}` : ''}`
                        : rec.note || 'Manual record'}
                    </p>
                  </div>
                  <StatusBadge
                    label={formatAttendanceStatus(rec.status)}
                    tone={attendanceBadgeTone(rec.status)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Salary history</h2>
            <Link to="/payroll" className="text-xs font-semibold text-brand hover:underline">
              Payroll history
            </Link>
          </div>
          {details.empPayroll.length === 0 ? (
            <p className="text-sm text-ink-muted">No payroll records yet.</p>
          ) : (
            <div className="space-y-2.5">
              {details.empPayroll.slice(0, 5).map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between rounded-[12px] border border-border px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {pay.salaryMonth} · Net {formatCurrency(pay.netPayable)}
                    </p>
                    <p className="text-xs text-ink-secondary tabular-nums">
                      Paid {formatCurrency(pay.amountPaid)}
                      {pay.remainingBalance > 0
                        ? ` · Bal ${formatCurrency(pay.remainingBalance)}`
                        : ''}
                    </p>
                  </div>
                  <StatusBadge
                    label={formatPayrollStatus(pay.status)}
                    tone={payrollBadgeTone(pay.status)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {(employee.emergencyContact || employee.notes) && (
        <section className="rounded-[16px] border border-border bg-white p-5">
          <h2 className="text-base font-bold text-ink">Additional details</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Emergency contact
              </p>
              <p className="mt-1 font-medium text-ink tabular-nums">
                {employee.emergencyContact || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Notes
              </p>
              <p className="mt-1 text-ink-secondary">{employee.notes || '—'}</p>
            </div>
          </div>
        </section>
      )}

      <EmployeeFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        employeeCode={employee.employeeCode}
        initialEmployee={employee}
        onSave={async (input) => {
          await updateEmployee(employee.id, input);
        }}
      />

      <Modal
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteError(null);
        }}
        title="Delete employee?"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          {deleteError && (
            <p
              role="alert"
              className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
            >
              {deleteError}
            </p>
          )}
          <p className="text-sm text-ink-secondary">
            Remove{' '}
            <strong className="font-semibold text-ink">
              {employee.fullName} ({employee.employeeCode})
            </strong>
            ? Employees with historical records cannot be deleted.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={deleting}
              onClick={() => {
                setDeleteOpen(false);
                setDeleteError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={deleting}
              onClick={async () => {
                if (deleting) return;
                setDeleting(true);
                setDeleteError(null);
                try {
                  await deleteEmployee(employee.id);
                  navigate('/employees');
                } catch (err) {
                  setDeleteError(
                    err instanceof Error
                      ? err.message
                      : 'Could not delete employee.',
                  );
                } finally {
                  setDeleting(false);
                }
              }}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
