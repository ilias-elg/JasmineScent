import { useId } from 'react';

const CONTROL =
  'w-full rounded-none border-0 border-b border-charcoal/30 bg-transparent py-3 text-base outline-none transition-colors focus:border-charcoal aria-invalid:border-red-800';

/** Labelled input, textarea or select with an error message. */
export function Field({ label, error, as: Control = 'input', className = '', ...props }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label text-smoke">
        {label}
      </label>
      <Control
        id={id}
        className={CONTROL}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
