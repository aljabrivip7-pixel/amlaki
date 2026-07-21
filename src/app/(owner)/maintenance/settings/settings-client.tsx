'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { IconAlertTriangle } from '@/components/icons';

export interface FormBuilding {
  id: string;
  name: string;
  option: string; // "{id} | {name}"
  units: { id: string; option: string }[]; // option = "{id} | {name} - وحدة {n}"
}

function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-secondary"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? copiedLabel : label}
    </button>
  );
}

export function MaintenanceFormSettings({ buildings }: { buildings: FormBuilding[] }) {
  const t = useTranslations('maintenance.settings');
  const [filterBuilding, setFilterBuilding] = useState('');

  const buildingOptions = useMemo(() => buildings.map((b) => b.option).join('\n'), [buildings]);
  const unitOptions = useMemo(() => {
    const source = filterBuilding ? buildings.filter((b) => b.id === filterBuilding) : buildings;
    return source.flatMap((b) => b.units.map((u) => u.option)).join('\n');
  }, [buildings, filterBuilding]);

  return (
    <div className="space-y-4">
      <div className="banner-amber flex items-start gap-2" role="note">
        <IconAlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{t('idWarning')}</span>
      </div>

      {/* Buildings */}
      <section className="card">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-ink-900">{t('buildingsTitle')}</h2>
          <CopyButton text={buildingOptions} label={t('copyBuildings')} copiedLabel={t('copied')} />
        </div>
        <p className="mb-2 text-xs text-muted">{t('buildingsHelp')}</p>
        <textarea
          readOnly
          className="input font-mono text-xs"
          rows={Math.min(8, Math.max(2, buildings.length))}
          value={buildingOptions}
          dir="ltr"
        />
      </section>

      {/* Units */}
      <section className="card">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-ink-900">{t('unitsTitle')}</h2>
          <CopyButton text={unitOptions} label={t('copyUnits')} copiedLabel={t('copied')} />
        </div>
        <p className="mb-2 text-xs text-muted">{t('unitsHelp')}</p>
        <div className="mb-2">
          <label className="label" htmlFor="filter-building">
            {t('filterBuilding')}
          </label>
          <select
            id="filter-building"
            className="input max-w-sm"
            value={filterBuilding}
            onChange={(e) => setFilterBuilding(e.target.value)}
          >
            <option value="">—</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <textarea
          readOnly
          className="input font-mono text-xs"
          rows={8}
          value={unitOptions}
          dir="ltr"
        />
      </section>
    </div>
  );
}
