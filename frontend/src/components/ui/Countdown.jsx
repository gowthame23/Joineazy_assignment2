import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

export function Countdown({ deadline, className = '' }) {
  const [timeLeft, setTimeLeft] = useState('');
  const [urgency, setUrgency] = useState('normal'); // 'normal' | 'amber' | 'red' | 'closed'

  useEffect(() => {
    function calculate() {
      if (!deadline) {
        setTimeLeft('');
        setUrgency('normal');
        return;
      }

      const diff = new Date(deadline).getTime() - Date.now();

      if (diff <= 0) {
        setTimeLeft('Closed');
        setUrgency('closed');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (hours < 24) {
        setUrgency('red');
        setTimeLeft(`${hours}h ${minutes}m left`);
      } else if (hours < 48) {
        setUrgency('amber');
        setTimeLeft(`1d ${remainingHours}h left`);
      } else {
        setUrgency('normal');
        setTimeLeft(`${days}d ${remainingHours}h left`);
      }
    }

    calculate();
    const timer = setInterval(calculate, 60000);
    return () => clearInterval(timer);
  }, [deadline]);

  if (!timeLeft) return null;

  const colorStyles = {
    normal: 'bg-slate-100 text-slate-700 border-slate-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200 font-semibold',
    red: 'bg-rose-50 text-rose-700 border-rose-200 font-bold animate-pulse',
    closed: 'bg-slate-200 text-slate-600 border-slate-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs border whitespace-nowrap shrink-0 ${
        colorStyles[urgency]
      } ${className}`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{timeLeft}</span>
    </span>
  );
}

export default Countdown;
