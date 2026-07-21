'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { manualLinkAction } from '@/server/actions/maintenance-actions';

export interface LinkBuilding {
  id: string;
  name: string;
  units: {
    id: string;
    unitNumber: string;
    activeTenant: { id: string; fullName: string } | null;
  }[];
}

/**
 * Safe manual-linking dialog: pick building → unit (filtered by building) →
 * tenant. Units are always constrained to the chosen building, and the active
 * tenant of the selected unit is offered explicitly.
 */
export function ManualLinkDialog({
  id,
  buildings,
  current,
  submittedBuilding,
  submittedUnit
}: {
  id: string;
  buildings: LinkBuilding[];
  current: { buildingId: string | null; unitId: string | null; tenantId: string | null };
  submittedBuilding: string;
  submittedUnit: string;
}) {
  const t = useTranslations();
  const [state, action] = useFormState(manualLinkAction, idleState);
  const [buildingId, setBuildingId] = useState(current.buildingId ?? '');
  const [unitId, setUnitId] = useState(current.unitId ?? '');
  const [tenantId, setTenantId] = useState(current.tenantId ?? '');

  const building = buildings.find((b) => b.id === buildingId);
  const units = building?.units ?? [];
  const unit = units.find((u) => u.id === unitId);
  const activeTenant = unit?.activeTenant ?? null;

  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />

      <div className="rounded-control border border-line bg-ivory p-3 text-xs text-muted">
        <p>
          <span className="font-semibold text-ink-700">{t('maintenance.manualLink.submittedBuilding')}:</span>{' '}
          {submittedBuilding}
        </p>
        <p className="mt-1">
          <span className="font-semibold text-ink-700">{t('maintenance.manualLink.submittedUnit')}:</span>{' '}
          {submittedUnit}
        </p>
      </div>

      <div>
        <label className="label" htmlFor="ml-building">
          {t('maintenance.manualLink.chooseBuilding')}
        </label>
        <select
          id="ml-building"
          name="buildingId"
          className="input"
          value={buildingId}
          onChange={(e) => {
            setBuildingId(e.target.value);
            setUnitId('');
            setTenantId('');
          }}
        >
          <option value="">—</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="ml-unit">
          {t('maintenance.manualLink.chooseUnit')}
        </label>
        <select
          id="ml-unit"
          name="unitId"
          className="input"
          value={unitId}
          disabled={!buildingId}
          onChange={(e) => {
            setUnitId(e.target.value);
            const u = units.find((x) => x.id === e.target.value);
            setTenantId(u?.activeTenant?.id ?? '');
          }}
        >
          <option value="">—</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {t('units.unitLabel', { number: u.unitNumber })}
            </option>
          ))}
        </select>
        {buildingId && units.length === 0 ? (
          <p className="form-hint">{t('maintenance.manualLink.noUnits')}</p>
        ) : null}
      </div>

      <div>
        <label className="label" htmlFor="ml-tenant">
          {t('maintenance.manualLink.chooseTenant')}
        </label>
        <select
          id="ml-tenant"
          name="tenantId"
          className="input"
          value={tenantId}
          disabled={!unitId}
          onChange={(e) => setTenantId(e.target.value)}
        >
          <option value="">—</option>
          {activeTenant ? (
            <option value={activeTenant.id}>
              {activeTenant.fullName} — {t('maintenance.manualLink.activeTenant')}
            </option>
          ) : null}
        </select>
        {unitId && !activeTenant ? (
          <p className="form-hint">{t('maintenance.manualLink.noActiveTenant')}</p>
        ) : null}
      </div>

      <SubmitButton className="btn-primary">{t('maintenance.manualLink.confirm')}</SubmitButton>
    </form>
  );
}
