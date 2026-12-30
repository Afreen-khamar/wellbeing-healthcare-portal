export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'brand';

interface StatusBadgeProps {
  label: string;
  tone: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  success: 'bg-success-bg text-success-text',
  warning: 'bg-warning-bg text-warning-text',
  danger: 'bg-danger-bg text-danger-text',
  neutral: 'bg-neutral-bg text-neutral-text',
  brand: 'bg-lavender text-brand',
};

export function StatusBadge({ label, tone, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold leading-none ${toneClasses[tone]} ${className}`}
    >
      {label}
    </span>
  );
}
