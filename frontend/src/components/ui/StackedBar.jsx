import React from 'react';

export function StackedBar({
  counts = { acknowledged: 0, submitted: 0, notStarted: 0, overdue: 0 },
  height = 'h-3',
  className = '',
  showLegend = true,
}) {
  const { acknowledged = 0, submitted = 0, notStarted = 0, overdue = 0 } = counts;
  const total = acknowledged + submitted + notStarted + overdue;

  const pct = (val) => (total > 0 ? (val / total) * 100 : 0);

  const segments = [
    { key: 'acknowledged', label: 'Acknowledged', count: acknowledged, pct: pct(acknowledged), bg: 'bg-emerald-500' },
    { key: 'submitted', label: 'Submitted', count: submitted, pct: pct(submitted), bg: 'bg-amber-500' },
    { key: 'notStarted', label: 'Not started', count: notStarted, pct: pct(notStarted), bg: 'bg-slate-300' },
    { key: 'overdue', label: 'Overdue', count: overdue, pct: pct(overdue), bg: 'bg-rose-500' },
  ];

  return (
    <div className={`w-full space-y-2 ${className}`}>
      <div className={`w-full ${height} bg-slate-100 rounded-full overflow-hidden flex shadow-inner border border-line/60`}>
        {total === 0 ? (
          <div className="w-full h-full bg-slate-200" title="No assignments" />
        ) : (
          segments.map(
            (seg) =>
              seg.count > 0 && (
                <div
                  key={seg.key}
                  className={`${seg.bg} h-full transition-all duration-500 relative group`}
                  style={{ width: `${seg.pct}%` }}
                  title={`${seg.label}: ${seg.count} (${Math.round(seg.pct)}%)`}
                />
              )
          )
        )}
      </div>

      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-2">
          {segments.map((seg) => (
            <div key={seg.key} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${seg.bg}`} />
              <span className="font-medium text-text">{seg.count}</span>
              <span className="text-text-3">{seg.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default StackedBar;
