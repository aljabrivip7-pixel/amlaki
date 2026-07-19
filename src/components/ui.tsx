// Server-safe presentational components.

import type { ReactNode } from 'react';

export type ChipTone = 'green' | 'amber' | 'red' | 'gray' | 'navy';

export function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return <span className={`chip-${tone}`}>{children}</span>;
}

export function KpiCard({
  label,
  value,
  tone = 'default',
  sub
}: {
  label: string;
  value: ReactNode;
  tone?: 'default' | 'red' | 'amber' | 'green';
  sub?: ReactNode;
}) {
  const valueColor =
    tone === 'red'
      ? 'text-red-700'
      : tone === 'amber'
        ? 'text-amber-700'
        : tone === 'green'
          ? 'text-green-700'
          : 'text-navy-900';
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`kpi-value mt-1 ${valueColor}`}>{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-2xl">
        🏢
      </div>
      <h2 className="text-lg font-semibold text-navy-900">{title}</h2>
      {body ? <p className="max-w-sm text-sm text-slate-500">{body}</p> : null}
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  action
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">{title}</h1>
      {action}
    </div>
  );
}
