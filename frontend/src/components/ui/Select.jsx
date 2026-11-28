import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export function Select({
  label,
  id: explicitId,
  error,
  hint,
  children,
  className = '',
  required = false,
  ...props
}) {
  const generatedId = useId();
  const selectId = explicitId || generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-text">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        <select
          id={selectId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={`w-full h-10 pl-3.5 pr-10 py-2 text-sm bg-surface border rounded-xl text-text appearance-none transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-canvas disabled:cursor-not-allowed ${
            error
              ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-line focus:border-primary'
          } ${className}`}
          {...props}
        >
          {children}
        </select>

        <div className="absolute right-3.5 pointer-events-none text-text-3">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {error && (
        <p id={errorId} className="text-xs font-medium text-rose-600 animate-fade-up">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="text-xs text-text-3">
          {hint}
        </p>
      )}
    </div>
  );
}

export default Select;
