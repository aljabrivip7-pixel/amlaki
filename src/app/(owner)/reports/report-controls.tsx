'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export interface BuildingOption {
  id: string;
  name: string;
}

/**
 * Shared report control bar: building selector + date range (This Month /
 * This Year / Custom). Submits as a GET form to the current report page.
 */
export function ReportControls({
  target,
  buildings,
  current
}: {
  target: string;
  buildings: BuildingOption[];
  current: { building?: string; range?: string; from?: string; to?: string };
}) {
  const t = useTranslations('reports.controls');
  const [range, setRange] = useState(current.range ?? 'month');

  return (
    <form action={target} method="get" className="card no-print grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label className="label" htmlFor="rc-building">
          {t('building')}
        </label>
        <select id="rc-building" name="building" className="input" defaultValue={current.building ?? ''} required>
          <option value="" disabled>
            {t('chooseBuilding')}
          </option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="rc-range">
          {t('range')}
        </label>
        <select
          id="rc-range"
          name="range"
          className="input"
          value={range}
          onChange={(e) => setRange(e.target.value)}
        >
          <option value="month">{t('month')}</option>
          <option value="year">{t('year')}</option>
          <option value="custom">{t('custom')}</option>
        </select>
      </div>
      {range === 'custom' ? (
        <>
          <div>
            <label className="label" htmlFor="rc-from">
              {t('from')}
            </label>
            <input id="rc-from" name="from" type="date" className="input" defaultValue={current.from ?? ''} />
          </div>
          <div>
            <label className="label" htmlFor="rc-to">
              {t('to')}
            </label>
            <input id="rc-to" name="to" type="date" className="input" defaultValue={current.to ?? ''} />
          </div>
        </>
      ) : (
        <div className="hidden lg:block" />
      )}
      <div className="flex items-end sm:col-span-2 lg:col-span-4">
        <button type="submit" className="btn-primary">
          {t('apply')}
        </button>
      </div>
    </form>
  );
}
