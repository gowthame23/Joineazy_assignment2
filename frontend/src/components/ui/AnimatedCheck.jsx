import React from 'react';

export function AnimatedCheck({ size = 48, className = '' }) {
  return (
    <div
      className={`inline-flex items-center justify-center text-emerald-600 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 52 52"
        className="w-full h-full"
      >
        <circle
          cx="26"
          cy="26"
          r="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          className="stroke-emerald-200"
        />
        <circle
          cx="26"
          cy="26"
          r="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeDasharray="150"
          strokeDashoffset="150"
          strokeLinecap="round"
          className="stroke-emerald-600 transition-[stroke-dashoffset] duration-400 ease-out animate-[draw-circle_400ms_ease-out_forwards]"
          style={{
            animation: 'drawCheck 400ms ease-out forwards',
          }}
        />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 27l8 8 16-16"
          className="stroke-emerald-600 transition-all duration-300 delay-200"
          style={{
            strokeDasharray: 50,
            strokeDashoffset: 50,
            animation: 'drawPath 300ms ease-out 200ms forwards',
          }}
        />
      </svg>
      <style>{`
        @keyframes drawCheck {
          to { stroke-dashoffset: 0; }
        }
        @keyframes drawPath {
          to { stroke-dashoffset: 0; }
        }
      `}</style>
    </div>
  );
}

export default AnimatedCheck;
