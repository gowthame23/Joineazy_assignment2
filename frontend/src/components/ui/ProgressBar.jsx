import React from 'react';
import { useAnimatedValue } from './useAnimatedValue';

export function ProgressBar({
  value,
  max,
  current,
  total,
  label,
  showLabel = true,
  color,
  className = '',
}) {
  const actualValue = value !== undefined ? value : (current !== undefined ? current : 0);
  const actualMax = max !== undefined ? max : (total !== undefined ? total : 100);
  const percentage = actualMax > 0 ? Math.min(100, Math.max(0, Math.round((actualValue / actualMax) * 100))) : 0;

  const shownWidth = useAnimatedValue(percentage);

  // Determine color if not explicitly provided
  const barColor =
    color ||
    (percentage >= 100
      ? 'bg-emerald-500'
      : percentage >= 50
      ? 'bg-primary'
      : percentage > 0
      ? 'bg-amber-500'
      : 'bg-slate-300');

  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {showLabel && (
        <div className="flex items-center justify-between text-xs text-text-2 font-medium">
          <span>{label || `${actualValue} of ${actualMax} completed`}</span>
          <span className="font-semibold text-text">{percentage}%</span>
        </div>
      )}
      <div className="w-full h-2.5 bg-canvas border border-line/60 rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-700 ease-out`}
          style={{ width: `${shownWidth}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
