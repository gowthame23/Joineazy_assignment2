import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { WAKE_EVENT } from '../../api/client';

export function WakeupBanner() {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const handleWake = (e) => {
      setWaking(Boolean(e.detail));
    };

    window.addEventListener(WAKE_EVENT, handleWake);
    return () => window.removeEventListener(WAKE_EVENT, handleWake);
  }, []);

  if (!waking) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-500 text-white text-xs font-medium px-4 py-2 flex items-center justify-center gap-2 shadow-sm animate-fade-up"
    >
      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      <span>The database server is spinning up. Requests may take 15–30 seconds…</span>
    </div>
  );
}

export const WakeBanner = WakeupBanner;
export default WakeupBanner;
