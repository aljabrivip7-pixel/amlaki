// Server-safe presentational components.

import type { ReactNode } from 'react';
import { IconBuilding } from './icons';

export type ChipTone = 'green' | 'amber' | 'red' | 'gray' | 'navy';

export function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return <span className={`chip-${tone}`}>{children}</span>;
}

const KPI_TONES = {
  default: { value: 'text-ink-900', icon: 'bg-mist-light text-info' },
  red: { value: 'text-danger', icon: 'bg-danger-soft text-danger' },
  amber: { value: 'text-warning', icon: 'bg-warning-soft text-warning' },
  green: { value: 'text-success', icon: 'bg-success-soft text-success' },
  bronze: { value: 'text-ink-900', icon: 'bg-bronze-100 text-bronze-600' }
} as const;

export function KpiCard({
  label,
  value,
  tone = 'default',
  sub,
  icon
}: {
  label: string;
  value: ReactNode;
  tone?: keyof typeof KPI_TONES;
  sub?: ReactNode;
  icon?: ReactNode;
}) {
  const tones = KPI_TONES[tone];
  return (
    <div className="card flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        <p className={`kpi-value mt-1.5 tabular-nums ${tones.value}`}>{value}</p>
        {sub ? <p className="mt-1 text-xs text-muted">{sub}</p> : null}
      </div>
      {icon ? (
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones.icon}`}>
          {icon}
        </span>
      ) : null}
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
    <div className="card relative flex flex-col items-center gap-3 overflow-hidden py-12 text-center">
      {/* subtle architectural line motif */}
      <svg
        aria-hidden
        viewBox="0 0 400 80"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full text-sand"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.5"
      >
        <path d="M0 70h400M40 70V40h70v30M60 40l15-12 30 12M150 70V30h90v40M165 42h18v14h-18zM207 42h18v14h-18zM280 70V48h60v22M296 56h28" />
      </svg>
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-bronze-50 text-bronze-500">
        <IconBuilding className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
      {body ? <p className="max-w-sm text-sm text-muted">{body}</p> : null}
      {action ? <div className="relative z-10 mt-1">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-bold leading-tight text-ink-900 sm:text-[28px]">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
