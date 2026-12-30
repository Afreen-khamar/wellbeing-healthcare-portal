import {
  Calendar,
  CalendarCheck,
  CheckCheck,
  ChevronRight,
  HandCoins,
  HeartPulse,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { NotificationCategory } from '../types';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';

function getNotificationIcon(category: NotificationCategory) {
  switch (category) {
    case 'salary':
      return <Wallet className="h-5 w-5" strokeWidth={1.9} />;
    case 'attendance':
      return <CalendarCheck className="h-5 w-5" strokeWidth={1.9} />;
    case 'advance':
      return <HandCoins className="h-5 w-5" strokeWidth={1.9} />;
    case 'employee':
      return <Users className="h-5 w-5" strokeWidth={1.9} />;
    case 'client':
      return <HeartPulse className="h-5 w-5 text-accent-green" strokeWidth={1.9} />;
    case 'assignment':
      return <UserCheck className="h-5 w-5 text-accent-green" strokeWidth={1.9} />;
    default:
      return <Calendar className="h-5 w-5" strokeWidth={1.9} />;
  }
}

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    settings,
  } = usePreviewStore();
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Review updates and activity from {settings.appDisplayName}.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="lavender" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-4 w-4" />
            <span>Mark all read ({unreadCount})</span>
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Updates for employees, clients, attendance, advances, and payroll will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                markNotificationRead(item.id);
                if (item.targetPath) navigate(item.targetPath);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-[14px] border bg-white p-4 text-left transition-colors hover:border-border-strong hover:bg-surface-subtle ${
                item.unread ? 'border-brand/25' : 'border-border'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand">
                  {getNotificationIcon(item.category)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-secondary">
                    {item.description} · {item.timestampLabel}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.unread && <StatusBadge label="Unread" tone="warning" />}
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
