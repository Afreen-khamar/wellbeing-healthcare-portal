import React from 'react';
import { Info, Loader2 } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-border-strong bg-surface-subtle px-6 py-10 text-center">
      <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-lavender text-brand">
        {icon ?? <Info className="h-5 w-5" />}
      </div>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-brand" />
      <p className="text-sm font-medium text-ink-secondary">{label}</p>
    </div>
  );
}

/** Kept for backward compatibility across modals; renders nothing in live API mode. */
export function PreviewModeNotice(_props: { compact?: boolean }) {
  return null;
}
