import React from 'react';

export function StatTile({
  icon: Icon,
  value,
  label,
  trend,
  color = 'primary',
  active = false,
  onClick,
  className = '',
}) {
  const colorMap = {
    primary: {
      bg: 'bg-primary-tint',
      text: 'text-primary',
      ring: 'ring-primary',
    },
    accent: {
      bg: 'bg-accent-tint',
      text: 'text-accent',
      ring: 'ring-accent',
    },
    amber: {
      bg: 'bg-amber-100',
      text: 'text-amber-700',
      ring: 'ring-amber-500',
    },
    green: {
      bg: 'bg-emerald-100',
      text: 'text-emerald-700',
      ring: 'ring-emerald-500',
    },
    red: {
      bg: 'bg-rose-100',
      text: 'text-rose-700',
      ring: 'ring-rose-500',
    },
    slate: {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      ring: 'ring-slate-500',
    },
  };

  const scheme = colorMap[color] || colorMap.primary;

  // Clickable tiles (e.g. status filters) are real buttons so they work with
  // the keyboard and tell screen readers whether they are selected.
  const Tag = onClick ? 'button' : 'div';
  const buttonProps = onClick ? { type: 'button', 'aria-pressed': active } : {};

  return (
    <Tag
      onClick={onClick}
      {...buttonProps}
      className={`block w-full text-left p-5 rounded-2xl border border-line bg-surface shadow-card transition-all ${
        onClick
          ? 'cursor-pointer hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'
          : ''
      } ${active ? `ring-2 ${scheme.ring}` : ''} ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${scheme.bg} ${scheme.text}`}>
          {Icon && <Icon className="w-5 h-5" />}
        </div>
        {trend && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {trend}
          </span>
        )}
      </div>
      <div className="mt-4">
        <div className="text-2xl sm:text-3xl font-display font-bold text-text tabular-nums tracking-tight">
          {value}
        </div>
        <div className="text-xs sm:text-sm font-medium text-text-2 mt-1">
          {label}
        </div>
      </div>
    </Tag>
  );
}

export function StatCard({ label, value, subtitle, icon: Icon, className = '' }) {
  return (
    <div className={`bg-surface p-5 rounded-2xl border border-line shadow-card ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-wide font-semibold text-text-3">{label}</span>
        {Icon && <Icon className="w-4 h-4 text-text-3" />}
      </div>
      <div className="text-2xl font-display font-bold text-text mb-1 tabular-nums">{value}</div>
      {subtitle && <div className="text-xs text-text-2">{subtitle}</div>}
    </div>
  );
}

export default StatTile;
