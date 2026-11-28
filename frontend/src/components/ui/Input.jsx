import React, { useState, useId } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Input({
  label,
  id: explicitId,
  type = 'text',
  error,
  hint,
  helperText,
  icon: LeftIcon,
  className = '',
  required = false,
  ...props
}) {
  const generatedId = useId();
  const inputId = explicitId || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const displayedHint = hint || helperText;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-text">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {LeftIcon && (
          <div className="absolute left-3.5 pointer-events-none text-text-3">
            <LeftIcon className="w-4 h-4" />
          </div>
        )}

        <input
          id={inputId}
          type={effectiveType}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : displayedHint ? hintId : undefined}
          className={`w-full h-10 py-2 text-sm bg-surface border rounded-xl text-text placeholder-text-3 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-canvas disabled:cursor-not-allowed ${
            LeftIcon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-line focus:border-primary'
          } ${className}`}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 p-1 text-text-3 hover:text-text rounded transition-colors focus:outline-none"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className="text-xs font-medium text-rose-600 animate-fade-up">
          {error}
        </p>
      )}
      {displayedHint && !error && (
        <p id={hintId} className="text-xs text-text-3">
          {displayedHint}
        </p>
      )}
    </div>
  );
}

export default Input;
