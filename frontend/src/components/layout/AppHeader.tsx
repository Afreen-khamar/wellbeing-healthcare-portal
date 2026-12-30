import { ArrowLeft, Bell } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { usePreviewStore } from '../../context/PreviewStoreContext';
import { AppLogo } from '../ui/AppLogo';

interface AppHeaderProps {
  showBack?: boolean;
  backTo?: string;
}

export function AppHeader({ showBack = false, backTo }: AppHeaderProps) {
  const { unreadCount, settings } = usePreviewStore();
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/80 bg-white/95 px-4 backdrop-blur lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        {showBack ? (
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand transition-colors hover:bg-lavender-hover"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </button>
        ) : (
          <Link to="/" className="shrink-0 lg:hidden" aria-label="Go to Dashboard">
            <AppLogo src={settings.logoUrl} alt={settings.appDisplayName} size="sm" />
          </Link>
        )}

        <div className="min-w-0 lg:hidden">
          <p className="truncate text-[15px] font-extrabold leading-tight text-ink">
            {settings.appDisplayName}
          </p>
          <p className="truncate text-[10px] font-semibold italic text-accent-green">
            {settings.tagline}
          </p>
        </div>

        <div className="hidden lg:flex lg:items-center lg:gap-2.5">
          <span className="inline-flex items-center rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success-text">
            {settings.appDisplayName}
          </span>
          <span className="text-xs italic text-ink-muted">
            {settings.tagline}
          </span>
        </div>
      </div>

      <Link
        to="/notifications"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand transition-colors hover:bg-lavender-hover"
      >
        <Bell className="h-[19px] w-[19px]" strokeWidth={2} />
        {unreadCount > 0 && (
          <span
            className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-green ring-2 ring-lavender"
            aria-hidden="true"
          />
        )}
      </Link>
    </header>
  );
}
