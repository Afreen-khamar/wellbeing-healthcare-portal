export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterPillsProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: FilterPillsProps<T>) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-[12px] px-4 text-sm font-semibold transition-colors ${
              active
                ? 'border border-transparent bg-lavender text-brand'
                : 'border border-border bg-white text-ink hover:border-border-strong hover:bg-surface-subtle'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`text-xs tabular-nums ${
                  active ? 'text-brand/80' : 'text-ink-muted'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
