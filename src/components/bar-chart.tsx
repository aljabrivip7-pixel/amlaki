// Lightweight CSS bar chart (server-safe, no chart library, print-friendly).

export interface BarDatum {
  label: string;
  value: number;
  /** Preformatted value shown on hover / under the bar. */
  display: string;
}

export function BarChart({ data, emptyLabel }: { data: BarDatum[]; emptyLabel: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0 || max === 0) {
    return <p className="text-sm text-muted">{emptyLabel}</p>;
  }
  return (
    <div className="flex items-end gap-2 overflow-x-auto pb-1" style={{ minHeight: '9rem' }}>
      {data.map((d, i) => (
        <div key={i} className="flex min-w-[2.5rem] flex-1 flex-col items-center gap-1">
          <span className="text-[10px] font-medium tabular-nums text-ink-700">{d.display}</span>
          <div className="flex h-28 w-full items-end">
            <div
              className="w-full rounded-t bg-bronze-400"
              style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
              title={`${d.label}: ${d.display}`}
            />
          </div>
          <span className="whitespace-nowrap text-[11px] text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
