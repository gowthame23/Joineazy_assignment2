import React from 'react';
import { Crown } from 'lucide-react';

const AVATAR_COLORS = [
  'bg-indigo-600 text-white',
  'bg-teal-600 text-white',
  'bg-pink-600 text-white',
  'bg-amber-600 text-white',
  'bg-purple-600 text-white',
  'bg-cyan-600 text-white',
  'bg-emerald-600 text-white',
  'bg-rose-600 text-white',
];

function getInitials(name = '') {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hashString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function Avatar({
  name = '',
  size = 'md',
  isLeader = false,
  className = '',
}) {
  const initials = getInitials(name);
  const colorIndex = hashString(name) % AVATAR_COLORS.length;
  const colorClass = AVATAR_COLORS[colorIndex];

  const sizeStyles = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-12 h-12 text-base font-semibold',
  };

  const crownSizes = {
    sm: 'w-3 h-3 -top-1 -right-1',
    md: 'w-4 h-4 -top-1.5 -right-1.5',
    lg: 'w-5 h-5 -top-2 -right-2',
  };

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${sizeStyles[size] || sizeStyles.md} ${colorClass} rounded-full flex items-center justify-center font-display font-bold shadow-xs select-none`}
        title={name}
      >
        {initials}
      </div>

      {isLeader && (
        <span
          className={`absolute ${crownSizes[size] || crownSizes.md} bg-amber-400 text-amber-950 rounded-full p-0.5 flex items-center justify-center shadow-xs ring-1 ring-white`}
          title="Group Leader"
        >
          <Crown className="w-full h-full fill-current" />
        </span>
      )}
    </div>
  );
}

export default Avatar;
