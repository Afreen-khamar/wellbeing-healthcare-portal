import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Pencil } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { AttendanceStatus } from '../types';
import {
  attendanceBadgeTone,
  formatAttendanceStatus,
  formatLongDate,
  formatMonthLabel,
  formatShortDate,
  formatTime12h,
} from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { FilterPills } from '../components/ui/FilterPills';
import { InfoBanner } from '../components/ui/InfoBanner';
import { Modal } from '../components/ui/Modal';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';

type ViewMode = 'daily' | 'monthly' | 'employee';
type StatusFilter = 'all' | AttendanceStatus;

const ALL_STATUSES: AttendanceStatus[] = [
  'present',
  'absent',
  'half_day',
  'weekly_off',
  'holiday',
];

interface DraftEntry {
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  note: string;
}

export function AttendancePage() {
  const {
    employees,
    attendance,
    saveAttendanceBatch,
    referenceDate,
    settings,
  } = usePreviewStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedDate, setSelectedDate] = useState(referenceDate);
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    employees[0]?.id ?? '',
  );

  // Batch daily modal
  const [markOpen, setMarkOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});

  // Single employee-date edit modal
  const [singleEdit, setSingleEdit] = useState<{
    employeeId: string;
    date: string;
    draft: DraftEntry;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'active'),
    [employees],
  );

  const selectedMonth = selectedDate.slice(0, 7);

  const openMarkModal = () => {
    const initial: Record<string, DraftEntry> = {};
    for (const emp of activeEmployees) {
      const existing = attendance.find(
        (a) => a.employeeId === emp.id && a.date === selectedDate,
      );
      initial[emp.id] = {
        status: existing?.status ?? 'present',
        checkIn: existing?.checkIn ?? settings.defaultCheckIn,
        checkOut: existing?.checkOut ?? settings.defaultCheckOut,
        note: existing?.note ?? '',
      };
    }
    setDrafts(initial);
    setMarkOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'mark') {
      openMarkModal();
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, setSearchParams]);

  const dailyRecords = useMemo(() => {
    return activeEmployees.map((emp) => ({
      employee: emp,
      record: attendance.find(
        (a) => a.employeeId === emp.id && a.date === selectedDate,
      ),
    }));
  }, [activeEmployees, attendance, selectedDate]);

  const countByStatus = (records: { status?: AttendanceStatus }[]) => {
    const counts: Record<AttendanceStatus, number> = {
      present: 0,
      absent: 0,
      half_day: 0,
      weekly_off: 0,
      holiday: 0,
    };
    for (const r of records) {
      if (r.status) counts[r.status] += 1;
    }
    return counts;
  };

  const dailyCounts = useMemo(
    () => countByStatus(dailyRecords.map((r) => ({ status: r.record?.status }))),
    [dailyRecords],
  );

  const filteredDaily = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dailyRecords.filter(({ employee, record }) => {
      if (statusFilter !== 'all' && record?.status !== statusFilter) return false;
      if (!q) return true;
      return (
        employee.fullName.toLowerCase().includes(q) ||
        employee.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [dailyRecords, search, statusFilter]);

  const monthlySummary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeEmployees
      .filter(
        (emp) =>
          !q ||
          emp.fullName.toLowerCase().includes(q) ||
          emp.employeeCode.toLowerCase().includes(q),
      )
      .map((emp) => {
        const recs = attendance.filter(
          (a) => a.employeeId === emp.id && a.date.startsWith(selectedMonth),
        );
        return {
          employee: emp,
          counts: countByStatus(recs),
          total: recs.length,
        };
      });
  }, [activeEmployees, attendance, search, selectedMonth]);

  const monthlyTotals = useMemo(() => {
    const totals: Record<AttendanceStatus, number> = {
      present: 0,
      absent: 0,
      half_day: 0,
      weekly_off: 0,
      holiday: 0,
    };
    for (const row of monthlySummary) {
      for (const st of ALL_STATUSES) {
        totals[st] += row.counts[st];
      }
    }
    return totals;
  }, [monthlySummary]);

  const employeeWiseRecords = useMemo(() => {
    if (!selectedEmployeeId) return [];
    return attendance
      .filter(
        (a) =>
          a.employeeId === selectedEmployeeId &&
          a.date.startsWith(selectedMonth),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance, selectedEmployeeId, selectedMonth]);

  const employeeCounts = useMemo(
    () => countByStatus(employeeWiseRecords),
    [employeeWiseRecords],
  );

  const summaryCounts =
    viewMode === 'daily'
      ? dailyCounts
      : viewMode === 'monthly'
        ? monthlyTotals
        : employeeCounts;

  const handleSaveBatch = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    const items = activeEmployees.map((emp) => {
      const d = drafts[emp.id] ?? {
        status: 'present' as AttendanceStatus,
        checkIn: settings.defaultCheckIn,
        checkOut: settings.defaultCheckOut,
        note: '',
      };
      return {
        employeeId: emp.id,
        date: selectedDate,
        status: d.status,
        checkIn:
          d.status === 'present' || d.status === 'half_day'
            ? d.checkIn
            : undefined,
        checkOut:
          d.status === 'present' || d.status === 'half_day'
            ? d.checkOut
            : undefined,
        note: d.note.trim() || undefined,
      };
    });
    try {
      await saveAttendanceBatch(items);
      setMarkOpen(false);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save attendance.',
      );
    } finally {
      setSaving(false);
    }
  };

  const setAllStatus = (status: AttendanceStatus) => {
    setDrafts((prev) => {
      const next: Record<string, DraftEntry> = {};
      for (const emp of activeEmployees) {
        const cur = prev[emp.id] ?? {
          status: 'present',
          checkIn: settings.defaultCheckIn,
          checkOut: settings.defaultCheckOut,
          note: '',
        };
        next[emp.id] = { ...cur, status };
      }
      return next;
    });
  };

  const openSingleEdit = (employeeId: string, date: string) => {
    const existing = attendance.find(
      (a) => a.employeeId === employeeId && a.date === date,
    );
    setSingleEdit({
      employeeId,
      date,
      draft: {
        status: existing?.status ?? 'present',
        checkIn: existing?.checkIn ?? settings.defaultCheckIn,
        checkOut: existing?.checkOut ?? settings.defaultCheckOut,
        note: existing?.note ?? '',
      },
    });
  };

  const handleSaveSingle = async () => {
    if (!singleEdit || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveAttendanceBatch([
        {
          employeeId: singleEdit.employeeId,
          date: singleEdit.date,
          status: singleEdit.draft.status,
          checkIn:
            singleEdit.draft.status === 'present' ||
            singleEdit.draft.status === 'half_day'
              ? singleEdit.draft.checkIn
              : undefined,
          checkOut:
            singleEdit.draft.status === 'present' ||
            singleEdit.draft.status === 'half_day'
              ? singleEdit.draft.checkOut
              : undefined,
          note: singleEdit.draft.note.trim() || undefined,
        },
      ]);
      setSingleEdit(null);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save attendance entry.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Attendance
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {viewMode === 'daily'
              ? formatLongDate(selectedDate)
              : formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <div className="hidden lg:flex lg:gap-2">
          <Button size="lg" onClick={openMarkModal}>
            Mark daily attendance
          </Button>
        </div>
      </div>

      {/* Date/Month Picker + View Mode Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="w-full space-y-1.5 sm:w-52">
            <label
              htmlFor="attendance-date"
              className="block text-sm font-bold text-ink"
            >
              {viewMode === 'daily' ? 'Attendance date' : 'Select month'}
            </label>
            {viewMode === 'daily' ? (
              <Input
                id="attendance-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-11"
              />
            ) : (
              <Input
                id="attendance-date"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedDate(`${e.target.value}-01`)}
                className="h-11"
              />
            )}
          </div>

          {viewMode === 'employee' && (
            <div className="w-full space-y-1.5 sm:w-64">
              <label
                htmlFor="attendance-emp"
                className="block text-sm font-bold text-ink"
              >
                Employee
              </label>
              <Select
                id="attendance-emp"
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.employeeCode})
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <FilterPills<ViewMode>
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'monthly', label: 'Monthly' },
            { value: 'employee', label: 'Employee-wise' },
          ]}
        />
      </div>

      {/* 5-status summary cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {ALL_STATUSES.map((st) => {
          const styleMap: Record<AttendanceStatus, string> = {
            present: 'text-success-text',
            absent: 'text-danger-text',
            half_day: 'text-warning-text',
            weekly_off: 'text-neutral-text',
            holiday: 'text-brand',
          };
          return (
            <div
              key={st}
              className="rounded-[14px] border border-border bg-white p-3.5"
            >
              <p className={`text-2xl font-extrabold tabular-nums ${styleMap[st]}`}>
                {summaryCounts[st]}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-ink-secondary">
                {formatAttendanceStatus(st)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Mobile Mark button */}
      <div className="lg:hidden">
        <Button size="lg" fullWidth onClick={openMarkModal}>
          Mark daily attendance
        </Button>
      </div>

      {/* Search & Filter Row */}
      {viewMode !== 'employee' && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search employees by name or ID"
            className="w-full lg:max-w-md"
          />

          {viewMode === 'daily' && (
            <FilterPills<StatusFilter>
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'present', label: 'Present' },
                { value: 'absent', label: 'Absent' },
                { value: 'half_day', label: 'Half-day' },
                { value: 'weekly_off', label: 'Weekly Off' },
                { value: 'holiday', label: 'Holiday' },
              ]}
            />
          )}
        </div>
      )}

      {/* DAILY VIEW */}
      {viewMode === 'daily' && (
        filteredDaily.length === 0 ? (
          <EmptyState
            title="No attendance entries match"
            description="Adjust your filter or click Mark daily attendance."
            action={
              <Button variant="lavender" onClick={() => setStatusFilter('all')}>
                Show all
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredDaily.map(({ employee, record }) => {
              const status = record?.status;
              const detail = !record
                ? 'Not marked yet'
                : (status === 'present' || status === 'half_day') && record.checkIn
                  ? `${formatTime12h(record.checkIn)}${record.checkOut ? ` – ${formatTime12h(record.checkOut)}` : ''}`
                  : record.note || formatAttendanceStatus(status!);

              return (
                <button
                  key={employee.id}
                  type="button"
                  onClick={() => openSingleEdit(employee.id, selectedDate)}
                  className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-3.5 text-left transition-colors hover:border-border-strong hover:bg-surface-subtle"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={employee.fullName}
                      src={employee.photoUrl}
                      status={employee.status}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-bold text-ink">
                        {employee.fullName}
                      </p>
                      <p className="truncate text-sm text-ink-secondary tabular-nums">
                        {employee.employeeCode} · {detail}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge
                      label={status ? formatAttendanceStatus(status) : 'Unmarked'}
                      tone={status ? attendanceBadgeTone(status) : 'warning'}
                    />
                    <ChevronRight className="h-4 w-4 text-ink-muted" />
                  </div>
                </button>
              );
            })}
          </div>
        )
      )}

      {/* MONTHLY VIEW */}
      {viewMode === 'monthly' && (
        <div className="overflow-hidden rounded-[16px] border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-3 py-3.5">ID</th>
                  <th className="px-3 py-3.5 text-center">Present</th>
                  <th className="px-3 py-3.5 text-center">Absent</th>
                  <th className="px-3 py-3.5 text-center">Half-day</th>
                  <th className="px-3 py-3.5 text-center">Weekly Off</th>
                  <th className="px-3 py-3.5 text-center">Holiday</th>
                  <th className="px-5 py-3.5 text-right">Marked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {monthlySummary.map((row) => (
                  <tr
                    key={row.employee.id}
                    className="cursor-pointer hover:bg-surface-subtle/60"
                    onClick={() => {
                      setSelectedEmployeeId(row.employee.id);
                      setViewMode('employee');
                    }}
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-ink">
                      {row.employee.fullName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-semibold text-brand tabular-nums">
                      {row.employee.employeeCode}
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-success-text tabular-nums">
                      {row.counts.present}
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-danger-text tabular-nums">
                      {row.counts.absent}
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-warning-text tabular-nums">
                      {row.counts.half_day}
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-neutral-text tabular-nums">
                      {row.counts.weekly_off}
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-brand tabular-nums">
                      {row.counts.holiday}
                    </td>
                    <td className="px-5 py-3.5 text-right text-ink-secondary tabular-nums">
                      {row.total} days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EMPLOYEE-WISE VIEW */}
      {viewMode === 'employee' && (
        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">
                {employees.find((e) => e.id === selectedEmployeeId)?.fullName ??
                  'Employee'}{' '}
                — {formatMonthLabel(selectedMonth)}
              </h2>
              <p className="text-xs text-ink-muted">
                Click any row to edit status, timings, or notes.
              </p>
            </div>
            <Button
              variant="lavender"
              size="sm"
              onClick={() => openSingleEdit(selectedEmployeeId, selectedDate)}
            >
              Add / edit date entry
            </Button>
          </div>

          {employeeWiseRecords.length === 0 ? (
            <p className="py-4 text-sm text-ink-muted">
              No attendance entries recorded for this employee in{' '}
              {formatMonthLabel(selectedMonth)}.
            </p>
          ) : (
            <div className="space-y-2">
              {employeeWiseRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-border px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {formatLongDate(rec.date)}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {(rec.status === 'present' || rec.status === 'half_day') &&
                      rec.checkIn
                        ? `${formatTime12h(rec.checkIn)}${rec.checkOut ? ` – ${formatTime12h(rec.checkOut)}` : ''}`
                        : ''}
                      {rec.note
                        ? `${rec.checkIn ? ' · ' : ''}${rec.note}`
                        : !rec.checkIn
                          ? '—'
                          : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={formatAttendanceStatus(rec.status)}
                      tone={attendanceBadgeTone(rec.status)}
                    />
                    <button
                      type="button"
                      onClick={() => openSingleEdit(rec.employeeId, rec.date)}
                      aria-label={`Edit attendance for ${rec.date}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-lavender-muted text-ink-secondary hover:bg-lavender hover:text-brand"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <InfoBanner>
        Attendance is manually recorded by Admin using five statuses: Present,
        Absent, Half-day, Weekly Off, and Holiday. No automatic leave or penalty
        deductions are calculated.
      </InfoBanner>

      {/* Batch Daily Mark Modal */}
      <Modal
        open={markOpen}
        onClose={() => setMarkOpen(false)}
        title="Mark daily attendance"
        subtitle={formatShortDate(selectedDate)}
        maxWidthClass="max-w-3xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setMarkOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveBatch}>Save attendance</Button>
          </div>
        }
      >
        <div className="space-y-4">
          {saveError && (
            <p
              role="alert"
              className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
            >
              {saveError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Active employees ({activeEmployees.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant="lavender"
                size="sm"
                onClick={() => setAllStatus('present')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>All Present</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAllStatus('weekly_off')}
              >
                All Weekly Off
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAllStatus('holiday')}
              >
                All Holiday
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {activeEmployees.map((emp) => {
              const entry = drafts[emp.id] ?? {
                status: 'present' as AttendanceStatus,
                checkIn: settings.defaultCheckIn,
                checkOut: settings.defaultCheckOut,
                note: '',
              };
              const updateDraft = (patch: Partial<DraftEntry>) => {
                setDrafts((prev) => ({
                  ...prev,
                  [emp.id]: { ...entry, ...patch },
                }));
              };

              return (
                <div
                  key={emp.id}
                  className="rounded-[14px] border border-border bg-white p-3.5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-ink">{emp.fullName}</p>
                      <p className="text-xs font-semibold text-brand tabular-nums">
                        {emp.employeeCode}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {ALL_STATUSES.map((st) => {
                        const active = entry.status === st;
                        const activeClass =
                          st === 'present'
                            ? 'bg-success-bg text-success-text ring-1 ring-success-text/25'
                            : st === 'absent'
                              ? 'bg-danger-bg text-danger-text ring-1 ring-danger-text/25'
                              : st === 'half_day'
                                ? 'bg-warning-bg text-warning-text ring-1 ring-warning-text/25'
                                : st === 'holiday'
                                  ? 'bg-lavender text-brand ring-1 ring-brand/25'
                                  : 'bg-neutral-bg text-neutral-text ring-1 ring-neutral-text/25';

                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateDraft({ status: st })}
                            className={`rounded-[10px] px-2.5 py-1.5 text-xs font-bold transition-colors ${
                              active
                                ? activeClass
                                : 'border border-border bg-white text-ink-secondary hover:bg-surface-subtle'
                            }`}
                          >
                            {formatAttendanceStatus(st)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(entry.status === 'present' ||
                      entry.status === 'half_day') && (
                      <>
                        <Input
                          type="time"
                          value={entry.checkIn}
                          onChange={(e) =>
                            updateDraft({ checkIn: e.target.value })
                          }
                          className="h-9 text-xs"
                        />
                        <Input
                          type="time"
                          value={entry.checkOut}
                          onChange={(e) =>
                            updateDraft({ checkOut: e.target.value })
                          }
                          className="h-9 text-xs"
                        />
                      </>
                    )}
                    <Input
                      type="text"
                      placeholder="Optional note"
                      value={entry.note}
                      onChange={(e) => updateDraft({ note: e.target.value })}
                      className={`h-9 text-xs ${
                        entry.status === 'present' ||
                        entry.status === 'half_day'
                          ? ''
                          : 'sm:col-span-3'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Single Entry Edit Modal */}
      <Modal
        open={Boolean(singleEdit)}
        onClose={() => setSingleEdit(null)}
        title="Edit attendance entry"
        subtitle={
          singleEdit
            ? `${employees.find((e) => e.id === singleEdit.employeeId)?.fullName ?? ''} · ${formatShortDate(singleEdit.date)}`
            : ''
        }
        maxWidthClass="max-w-md"
      >
        {singleEdit && (
          <div className="space-y-4">
            <Field label="Date" htmlFor="se-date">
              <Input
                id="se-date"
                type="date"
                value={singleEdit.date}
                onChange={(e) =>
                  setSingleEdit({ ...singleEdit, date: e.target.value })
                }
              />
            </Field>
            <Field label="Status" htmlFor="se-status">
              <Select
                id="se-status"
                value={singleEdit.draft.status}
                onChange={(e) =>
                  setSingleEdit({
                    ...singleEdit,
                    draft: {
                      ...singleEdit.draft,
                      status: e.target.value as AttendanceStatus,
                    },
                  })
                }
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {formatAttendanceStatus(st)}
                  </option>
                ))}
              </Select>
            </Field>
            {(singleEdit.draft.status === 'present' ||
              singleEdit.draft.status === 'half_day') && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Check-in" htmlFor="se-in">
                  <Input
                    id="se-in"
                    type="time"
                    value={singleEdit.draft.checkIn}
                    onChange={(e) =>
                      setSingleEdit({
                        ...singleEdit,
                        draft: { ...singleEdit.draft, checkIn: e.target.value },
                      })
                    }
                  />
                </Field>
                <Field label="Check-out" htmlFor="se-out">
                  <Input
                    id="se-out"
                    type="time"
                    value={singleEdit.draft.checkOut}
                    onChange={(e) =>
                      setSingleEdit({
                        ...singleEdit,
                        draft: { ...singleEdit.draft, checkOut: e.target.value },
                      })
                    }
                  />
                </Field>
              </div>
            )}
            <Field label="Note" htmlFor="se-note">
              <Input
                id="se-note"
                value={singleEdit.draft.note}
                onChange={(e) =>
                  setSingleEdit({
                    ...singleEdit,
                    draft: { ...singleEdit.draft, note: e.target.value },
                  })
                }
                placeholder="Optional note"
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSingleEdit(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveSingle}>Save entry</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
