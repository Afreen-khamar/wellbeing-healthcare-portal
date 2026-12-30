import { Link, useLocation } from 'react-router-dom';
import { MOBILE_BOTTOM_NAV, MORE_ROUTE_PREFIXES } from './navConfig';

export function BottomNav() {
  const { pathname } = useLocation();

  const isTabActive = (to: string, exact?: boolean) => {
    if (exact) return pathname === to;
    if (to === '/more') {
      return MORE_ROUTE_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      );
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/98 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(item.to, item.exact);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-[12px] py-2 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-lavender text-brand'
                  : 'text-ink-secondary hover:bg-lavender-muted hover:text-ink'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.8} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
