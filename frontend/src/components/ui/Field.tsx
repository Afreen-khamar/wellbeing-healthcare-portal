import React from 'react';

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-ink"
      >
        {label}
        {required && <span className="ml-0.5 text-danger-text">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-danger-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'w-full rounded-[12px] border border-border bg-white px-3.5 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-border-strong focus:border-brand focus:outline-none disabled:bg-surface-subtle disabled:text-ink-muted';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = '', ...props }, ref) => (
  <input
    ref={ref}
    className={`${controlBase} h-11 ${className}`}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = '', ...props }, ref) => (
  <select
    ref={ref}
    className={`${controlBase} h-11 py-2 pr-8 leading-normal ${className}`}
    {...props}
  />
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = '', ...props }, ref) => (
  <textarea
    ref={ref}
    className={`${controlBase} min-h-[88px] py-2.5 ${className}`}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
