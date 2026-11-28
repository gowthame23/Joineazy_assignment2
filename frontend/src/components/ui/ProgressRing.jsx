import React from 'react';
import { useAnimatedValue } from './useAnimatedValue';

export function ProgressRing({
  value = 0,
  max = 100,
  size = 56,
  strokeWidth = 5,
  color = '#4F46E5',
  trackColor = '#E2E8F0',
  showText = true,
  textClassName = 'text-text',
  className = '',
}) {
  const percentage = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const shown = useAnimatedValue(percentage);
  const strokeDashoffset = circumference - (shown / 100) * circumference;

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="rotate-[-90deg] transform"
      >
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress indicator */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      {showText && (
        <span className={`absolute font-display font-bold text-xs tabular-nums ${textClassName}`}>
          {percentage}%
        </span>
      )}
    </div>
  );
}

export default ProgressRing;
