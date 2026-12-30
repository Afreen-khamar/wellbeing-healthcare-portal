import React from 'react';
import { Link } from 'react-router-dom';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  to?: string;
  compact?: boolean;
  subtitle?: string;
}

export function StatCard({
  label,
  value,
  icon,
  to,
  compact = false,
  subtitle,
}: StatCardProps) {
  const content = (
    <div
      className={`flex h-full flex-col justify-between rounded-[14px] border border-border bg-white transition-colors ${
        compact ? 'p-3.5' : 'p-4'
      } ${to ? 'hover:border-border-strong hover:bg-surface-subtle' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`font-bold leading-tight tracking-tight text-ink tabular-nums ${
            compact ? 'text-[22px]' : 'text-[24px]'
          }`}
        >
          {value}
        </span>
        {icon && (
          <span className="mt-0.5 shrink-0 text-brand" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-1.5">
        <p className="text-[13px] font-medium text-ink-secondary">{label}</p>
        {subtitle && (
          <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
        )}
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full">
        {content}
      </Link>
    );
  }
  return content;
}
