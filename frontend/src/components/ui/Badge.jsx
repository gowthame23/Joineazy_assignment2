import React from 'react';
import { STATUS_CONFIG } from '../../constants/status';

export function Badge({
  children,
  status,
  text,
  variant = 'default',
  className = '',
  icon: Icon,
  ...props
}) {
  if (status) {
    return <StatusBadge status={status} className={className} />;
  }

  const content = children || text;
  const variantStyles = {
    default: 'bg-canvas text-text-2 border-line',
    primary: 'bg-primary-tint text-primary border-primary/20',
    accent: 'bg-accent-tint text-accent border-accent/20',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        variantStyles[variant] || variantStyles.default
      } ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      {content}
    </span>
  );
}

export function StatusBadge({ status, isLate = false, className = '' }) {
  // If explicitly late or status is late
  const effectiveKey = isLate && status === 'acknowledged' ? 'late' : status;
  const config = STATUS_CONFIG[effectiveKey] || STATUS_CONFIG.not_started;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${config.classes} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default Badge;
