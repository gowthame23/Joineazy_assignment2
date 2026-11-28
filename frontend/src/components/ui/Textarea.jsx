import React, { useId } from 'react';

export function Textarea({
  label,
  id: explicitId,
  error,
  hint,
  className = '',
  required = false,
  rows = 4,
  ...props
}) {
  const generatedId = useId();
  const textareaId = explicitId || generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-text">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={`w-full px-3.5 py-2.5 text-sm bg-surface border rounded-xl text-text placeholder-text-3 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-canvas disabled:cursor-not-allowed ${
          error
            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
            : 'border-line focus:border-primary'
        } ${className}`}
        {...props}
      />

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

export default Textarea;
