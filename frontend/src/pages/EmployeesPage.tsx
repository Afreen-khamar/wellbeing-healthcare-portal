import { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { Employee, EmployeeStatus } from '../types';
import { formatCurrency } from '../utils/format';
import { EmployeeFormModal } from '../components/employees/EmployeeFormModal';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { FilterPills } from '../components/ui/FilterPills';
import { Modal } from '../components/ui/Modal';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';

type StatusFilter = 'all' | EmployeeStatus;

function statusBadgeProps(status: EmployeeStatus) {
  switch (status) {
    case 'active':
      return { label: 'Active', tone: 'success' as const };
    case 'inactive':
      return { label: 'Inactive', tone: 'neutral' as const };
    case 'left':
      return { label: 'Left', tone: 'neutral' as const };
  }
}

export function EmployeesPage() {
  const {
    employees,
    nextEmployeeCode,
    addEmployee,
    updateEmployee,
    deleteEmployee,
  } = usePreviewStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatus = (searchParams.get('status') as StatusFilter) || 'all';
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    ['all', 'active', 'inactive', 'left'].includes(initialStatus)
      ? initialStatus
      : 'all',
  );
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setEditingEmployee(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const counts = useMemo(
    () => ({
      all: employees.length,
      active: employees.filter((e) => e.status === 'active').length,
      inactive: employees.filter((e) => e.status === 'inactive').length,
      left: employees.filter((e) => e.status === 'left').length,
    }),
    [employees],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (statusFilter !== 'all' && emp.status !== statusFilter) return false;
      if (!q) return true;
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.phone.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q)
      );
    });
  }, [employees, search, statusFilter]);

  const openAdd = () => {
    setEditingEmployee(null);
    setFormOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header matching PDF Page 4 */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            All Employees
          </h1>
          <p className="mt-1 text-sm text-ink-secondary tabular-nums">
            {employees.length} employee records · Next auto ID:{' '}
            <strong className="font-semibold text-brand">{nextEmployeeCode}</strong>
          </p>
        </div>

        {/* Desktop Add button */}
        <div className="hidden lg:block">
          <Button onClick={openAdd} size="lg">
            <Plus className="h-4 w-4" strokeWidth={2.3} />
            <span>Add employee</span>
          </Button>
        </div>
      </div>

      {/* Search & Filter Row matching PDF Page 4 */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or Employee ID"
          className="w-full lg:max-w-md"
        />

        <FilterPills<StatusFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'active', label: 'Active', count: counts.active },
            { value: 'inactive', label: 'Inactive', count: counts.inactive },
            { value: 'left', label: 'Left', count: counts.left },
          ]}
        />
      </div>

      {/* Mobile full-width Add button matching PDF Page 4 */}
      <div className="lg:hidden">
        <Button onClick={openAdd} size="lg" fullWidth>
          <Plus className="h-4 w-4" strokeWidth={2.3} />
          <span>Add employee</span>
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No matching employees"
          description="Try clearing your search or switching the status filter."
          action={
            <Button
              variant="lavender"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile card list matching PDF Page 4 */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((emp) => {
              const badge = statusBadgeProps(emp.status);
              return (
                <Link
                  key={emp.id}
                  to={`/employees/${emp.id}`}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-3.5 transition-colors hover:border-border-strong hover:bg-surface-subtle"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={emp.fullName} src={emp.photoUrl} status={emp.status} />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-bold text-ink">
                        {emp.fullName}
                      </p>
                      <p className="truncate text-sm text-ink-secondary tabular-nums">
                        {emp.employeeCode} · {emp.phone}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge label={badge.label} tone={badge.tone} />
                    <ChevronRight className="h-4 w-4 text-ink-muted" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Desktop clean table matching design system */}
          <div className="hidden overflow-hidden rounded-[16px] border border-border bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Employee ID</th>
                    <th className="px-4 py-3.5">Role / Dept</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Monthly Salary</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((emp) => {
                    const badge = statusBadgeProps(emp.status);
                    return (
                      <tr
                        key={emp.id}
                        className="transition-colors hover:bg-surface-subtle/70"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <Link
                            to={`/employees/${emp.id}`}
                            className="flex items-center gap-3 font-bold text-ink hover:text-brand"
                          >
                            <Avatar name={emp.fullName} src={emp.photoUrl} status={emp.status} size="sm" />
                            <span>{emp.fullName}</span>
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-brand tabular-nums">
                          {emp.employeeCode}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <p className="font-medium text-ink">{emp.role}</p>
                          <p className="text-xs text-ink-muted">{emp.department}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary tabular-nums">
                          {emp.phone}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-ink tabular-nums">
                          {formatCurrency(emp.monthlySalary)}
                          <span className="block text-xs font-normal text-ink-muted">
                            Due day {emp.salaryStartDay}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge label={badge.label} tone={badge.tone} />
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/employees/${emp.id}`}
                              aria-label={`View ${emp.fullName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-lavender-muted text-ink-secondary hover:bg-lavender hover:text-brand"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEdit(emp)}
                              aria-label={`Edit ${emp.fullName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-lavender-muted text-ink-secondary hover:bg-lavender hover:text-brand"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingEmployee(emp)}
                              aria-label={`Delete ${emp.fullName}`}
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
        </>
      )}

      {/* Add / Edit Employee Modal */}
      <EmployeeFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        employeeCode={
          editingEmployee ? editingEmployee.employeeCode : nextEmployeeCode
        }
        initialEmployee={editingEmployee}
        onSave={async (input) => {
          if (editingEmployee) {
            await updateEmployee(editingEmployee.id, input);
          } else {
            await addEmployee(input);
          }
        }}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingEmployee)}
        onClose={() => {
          setDeletingEmployee(null);
          setDeleteError(null);
        }}
        title="Delete employee?"
        subtitle="Only employees without historical records can be deleted."
        maxWidthClass="max-w-md"
      >
        {deletingEmployee && (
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
                {deletingEmployee.fullName} ({deletingEmployee.employeeCode})
              </strong>
              ? Employees with assignment, attendance, advance, or payroll
              history are protected and should be marked Inactive or Left.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={deleting}
                onClick={() => {
                  setDeletingEmployee(null);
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
                    await deleteEmployee(deletingEmployee.id);
                    setDeletingEmployee(null);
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
                <Trash2 className="h-4 w-4" />
                <span>{deleting ? 'Deleting...' : 'Delete'}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
