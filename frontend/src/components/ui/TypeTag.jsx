import React from 'react';
import { TYPE_TAGS } from '../../constants/status';

export function TypeTag({ type = 'individual', className = '' }) {
  const config = TYPE_TAGS[type] || TYPE_TAGS.individual;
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

export default TypeTag;
