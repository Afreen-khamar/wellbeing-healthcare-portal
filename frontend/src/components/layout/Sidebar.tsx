import { LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { appConfig } from '../../config/appConfig';
import { usePreviewStore } from '../../context/PreviewStoreContext';
import { AppLogo } from '../ui/AppLogo';
import { DESKTOP_NAV_ITEMS } from './navConfig';

export function Sidebar() {
  const { signOut, settings } = usePreviewStore();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[276px] lg:flex-col lg:border-r lg:border-border lg:bg-white">
      {/* Official Brand Header */}
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <AppLogo src={settings.logoUrl} alt={settings.appDisplayName} size="md" />
        <div className="min-w-0">
          <p className="text-[14px] font-extrabold leading-snug text-ink">
            {settings.appDisplayName}
          </p>
          <p className="mt-0.5 truncate text-[10px] font-semibold italic text-accent-green">
            {settings.tagline}
          </p>
        </div>
      </div>

      {/* Exact 8 Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {DESKTOP_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-lavender text-brand'
                    : 'text-ink-secondary hover:bg-lavender-muted hover:text-ink'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Admin footer */}
      <div className="space-y-3 border-t border-border p-4">
        <div className="rounded-[12px] bg-lavender-muted px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-ink">
              {settings.ownerDisplayName}
            </span>
            <span className="rounded-full bg-success-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success-text">
              {appConfig.accessLabel}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-ink-muted">
            {settings.ownerEmail}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[12px] border border-border bg-white text-sm font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
