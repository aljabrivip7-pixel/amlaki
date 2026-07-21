'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { MAINTENANCE_ISSUE_TYPES } from '@/lib/enums';
import { submitPublicMaintenanceAction } from '@/server/actions/public-maintenance-actions';

interface PublicBuilding {
  id: string;
  name: string;
  units: { id: string; unitNumber: string }[];
}

export function PublicMaintenanceForm({
  slug,
  buildings
}: {
  slug: string;
  buildings: PublicBuilding[];
}) {
  const t = useTranslations();
  const [state, action] = useFormState(submitPublicMaintenanceAction, idleState);
  const [buildingId, setBuildingId] = useState('');
  const units = buildings.find((b) => b.id === buildingId)?.units ?? [];

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="slug" value={slug} />
      {/* Honeypot */}
      <div className="hidden" aria-hidden>
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <Field label={t('maintenance.public.fields.name')} htmlFor="reporterName" error={state.fieldErrors?.reporterName}>
        <input id="reporterName" name="reporterName" className="input" required autoComplete="name" />
      </Field>
      <Field
        label={t('maintenance.public.fields.phone')}
        htmlFor="reporterPhone"
        error={state.fieldErrors?.reporterPhone}
        hint={t('auth.fields.phoneHint')}
      >
        <input
          id="reporterPhone"
          name="reporterPhone"
          type="tel"
          className="input"
          required
          placeholder="+968 9XXX XXXX"
          autoComplete="tel"
          dir="ltr"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('maintenance.public.fields.building')} htmlFor="buildingId" error={state.fieldErrors?.buildingId}>
          <select
            id="buildingId"
            name="buildingId"
            className="input"
            required
            value={buildingId}
            onChange={(e) => setBuildingId(e.target.value)}
          >
            <option value="" disabled>
              {t('maintenance.public.chooseBuilding')}
            </option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('maintenance.public.fields.unit')} htmlFor="unitId" error={state.fieldErrors?.unitId}>
          <select id="unitId" name="unitId" className="input" required disabled={!buildingId} defaultValue="">
            <option value="" disabled>
              {t('maintenance.public.chooseUnit')}
            </option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {t('units.unitLabel', { number: u.unitNumber })}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label={t('maintenance.public.fields.issueType')} htmlFor="issueType" error={state.fieldErrors?.issueType}>
        <select id="issueType" name="issueType" className="input" required defaultValue="">
          <option value="" disabled>
            {t('common.choose')}
          </option>
          {MAINTENANCE_ISSUE_TYPES.map((it) => (
            <option key={it} value={it}>
              {t(`maintenance.issueTypes.${it}`)}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label={t('maintenance.public.fields.description')}
        htmlFor="issueDescription"
        error={state.fieldErrors?.issueDescription}
      >
        <textarea id="issueDescription" name="issueDescription" className="input" rows={3} />
      </Field>

      <Field
        label={t('maintenance.public.fields.preferredTime')}
        htmlFor="preferredVisitTime"
        error={state.fieldErrors?.preferredVisitTime}
      >
        <input
          id="preferredVisitTime"
          name="preferredVisitTime"
          className="input"
          required
          placeholder={t('maintenance.public.fields.preferredTimePlaceholder')}
        />
      </Field>

      <Field
        label={t('maintenance.public.fields.photos')}
        htmlFor="photos"
        hint={t('maintenance.public.fields.photosHint')}
      >
        <input
          id="photos"
          name="photos"
          type="file"
          accept="image/*"
          multiple
          className="input pt-2"
        />
      </Field>

      <SubmitButton className="btn-primary w-full">{t('maintenance.public.submit')}</SubmitButton>
    </form>
  );
}
