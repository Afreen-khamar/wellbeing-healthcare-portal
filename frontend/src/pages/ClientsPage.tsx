import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, HeartPulse, Plus, Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { ClientStatus } from '../types';
import { formatShortDate } from '../utils/format';
import { ClientFormModal } from '../components/clients/ClientFormModal';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { FilterPills } from '../components/ui/FilterPills';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';

export function ClientsPage() {
  const { clients, assignments, nextClientCode, addClient } = usePreviewStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') === 'completed' ? 'completed' : 'active';
  const [tab, setTab] = useState<ClientStatus>(initialTab);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setAddOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
    const qTab = searchParams.get('tab');
    if (qTab === 'active' || qTab === 'completed') {
      setTab(qTab);
    }
  }, [searchParams, setSearchParams]);

  const counts = useMemo(
    () => ({
      active: clients.filter((c) => c.status === 'active').length,
      completed: clients.filter((c) => c.status === 'completed').length,
    }),
    [clients],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (c.status !== tab) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.clientCode.toLowerCase().includes(q) ||
        c.serviceRequired.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [clients, search, tab]);

  const getActiveStaffCount = (clientId: string) =>
    assignments.filter((a) => a.clientId === clientId && a.status === 'active')
      .length;

  const getHistoryCount = (clientId: string) =>
    assignments.filter((a) => a.clientId === clientId).length;

  return (
    <div className="space-y-4 lg:space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Clients
          </h1>
          <p className="mt-1 text-sm text-ink-secondary tabular-nums">
            {counts.active} active · {counts.completed} completed · Next auto ID:{' '}
            <strong className="font-semibold text-brand">{nextClientCode}</strong>
          </p>
        </div>

        <div className="hidden lg:block">
          <Button onClick={() => setAddOpen(true)} size="lg">
            <Plus className="h-4 w-4" strokeWidth={2.3} />
            <span>Add client</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by client name, ID, service, or phone"
          className="w-full lg:max-w-md"
        />

        <FilterPills<ClientStatus>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'active', label: 'Active Clients', count: counts.active },
            {
              value: 'completed',
              label: 'Completed Clients',
              count: counts.completed,
            },
          ]}
        />
      </div>

      <div className="lg:hidden">
        <Button onClick={() => setAddOpen(true)} size="lg" fullWidth>
          <Plus className="h-4 w-4" strokeWidth={2.3} />
          <span>Add client</span>
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<HeartPulse className="h-5 w-5" />}
          title={
            tab === 'active'
              ? 'No active clients found'
              : 'No completed clients found'
          }
          description={
            search
              ? 'Try clearing your search query.'
              : tab === 'active'
                ? 'Add a client to begin assigning healthcare staff.'
                : 'Completed client services and their full assignment history will appear here.'
          }
          action={
            search ? (
              <Button variant="lavender" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : tab === 'active' ? (
              <Button onClick={() => setAddOpen(true)}>Add client</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((client) => {
            const activeStaff = getActiveStaffCount(client.id);
            const totalHistory = getHistoryCount(client.id);

            return (
              <Link
                key={client.id}
                to={`/clients/${client.id}`}
                className="flex flex-col justify-between gap-3 rounded-[16px] border border-border bg-white p-4 transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                        client.status === 'active'
                          ? 'bg-lavender text-brand'
                          : 'bg-success-bg text-success-text'
                      }`}
                    >
                      <HeartPulse className="h-5 w-5" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[16px] font-bold text-ink">
                        {client.fullName}
                      </p>
                      <p className="text-xs font-semibold text-brand tabular-nums">
                        {client.clientCode} · {client.phone}
                      </p>
                      <p className="mt-1 line-clamp-1 text-sm text-ink-secondary">
                        {client.serviceRequired}
                      </p>
                    </div>
                  </div>
                  <StatusBadge
                    label={client.status === 'active' ? 'Active' : 'Completed'}
                    tone={client.status === 'active' ? 'brand' : 'success'}
                  />
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <Users className="h-3.5 w-3.5 text-brand" />
                    {client.status === 'active'
                      ? `${activeStaff} staff assigned`
                      : `${totalHistory} historical records`}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    {client.status === 'completed' && client.completionDate
                      ? `Completed ${formatShortDate(client.completionDate)}`
                      : `Started ${formatShortDate(client.startDate)}`}
                    <ChevronRight className="h-4 w-4 text-ink-muted" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <ClientFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        clientCode={nextClientCode}
        onSave={async (input) => {
          await addClient(input);
        }}
      />
    </div>
  );
}
