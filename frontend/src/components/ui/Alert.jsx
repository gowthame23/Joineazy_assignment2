import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export function Alert({
  variant = 'danger',
  message,
  children,
  action,
  onAction,
  className = '',
}) {
  const styles = {
    danger: 'bg-rose-50 border-rose-200 text-rose-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    info: 'bg-primary-tint border-primary/20 text-primary',
  };

  const icons = {
    danger: AlertCircle,
    warning: AlertTriangle,
    success: CheckCircle2,
    info: Info,
  };

  const IconComponent = icons[variant] || AlertCircle;
  const content = message || children;

  return (
    <div
      role="alert"
      className={`flex items-start justify-between p-3.5 border rounded-xl text-sm ${
        styles[variant] || styles.danger
      } ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <IconComponent className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="font-medium">{content}</div>
      </div>
      {action && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="text-xs font-semibold underline ml-4 hover:opacity-80 focus:outline-none"
        >
          {action}
        </button>
      )}
    </div>
  );
}

export default Alert;
