import React from 'react';
import { WifiOff } from 'lucide-react';
import EmptyState from './EmptyState';

// Shown when a page's data could not be loaded (network error, server down or
// still waking up). Distinct from an empty state, so a failed request is never
// mistaken for "you have no courses".
export function LoadErrorState({ error, onRetry, className = '' }) {
  return (
    <EmptyState
      icon={WifiOff}
      title="Couldn't load this page"
      text={
        error?.message && !/^Request failed/.test(error.message)
          ? `${error.message}. Check your connection and try again.`
          : 'The server did not respond. It may be waking up; please try again in a moment.'
      }
      actionText="Try again"
      onAction={onRetry}
      className={className}
    />
  );
}

export default LoadErrorState;
