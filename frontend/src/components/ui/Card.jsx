import React from 'react';

export function Card({
  children,
  hoverable = false,
  className = '',
  onClick,
  ...props
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-line bg-surface shadow-card ${
        hoverable
          ? 'transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover cursor-pointer'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
