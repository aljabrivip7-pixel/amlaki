'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { toDateInputValue, addMonths } from '@/lib/dates';
import { createLeaseAction } from '@/server/actions/lease-actions';

interface UnitOption {
  id: string;
  label: string;
  rentOMR: string;
}

export function LeaseForm({
  units,
  tenants,
  preselectedUnitId,
  preselectedTenantId
}: {
  units: UnitOption[];
  tenants: { id: string; label: string }[];
  preselectedUnitId?: string;
  preselectedTenantId?: string;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(createLeaseAction, idleState);
  const [unitId, setUnitId] = useState(preselectedUnitId ?? '');
  const [rent, setRent] = useState(units.find((u) => u.id === preselectedUnitId)?.rentOMR ?? '');
  const [showMuni, setShowMuni] = useState(false);

  const today = new Date();
  const defaultStart = toDateInputValue(today);
  const defaultEnd = toDateInputValue(addMonths(today, 12));

  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />

      {/* Step 1: who and where */}
      <p className="text-sm font-bold text-navy-900">{t('leases.stepUnit')}</p>
      <Field label={t('leases.fields.unit')} htmlFor="unitId" error={state.fieldErrors?.unitId}>
        <select
          id="unitId"
          name="unitId"
          className="input"
          required
          value={unitId}
          onChange={(e) => {
            setUnitId(e.target.value);
            const u = units.find((x) => x.id === e.target.value);
            if (u) setRent(u.rentOMR);
          }}
        >
          <option value="" disabled>
            {t('common.choose')}
          </option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('leases.fields.tenant')} htmlFor="tenantId" error={state.fieldErrors?.tenantId}>
        <select
          id="tenantId"
          name="tenantId"
          className="input"
          required
          defaultValue={preselectedTenantId ?? ''}
        >
          <option value="" disabled>
            {t('common.choose')}
          </option>
          {tenants.map((tn) => (
            <option key={tn.id} value={tn.id}>
              {tn.label}
            </option>
          ))}
        </select>
      </Field>

      {/* Step 2: terms */}
      <p className="pt-2 text-sm font-bold text-navy-900">{t('leases.stepTerms')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('leases.fields.startDate')} htmlFor="startDate" error={state.fieldErrors?.startDate}>
          <input id="startDate" name="startDate" type="date" className="input" required defaultValue={defaultStart} />
        </Field>
        <Field label={t('leases.fields.endDate')} htmlFor="endDate" error={state.fieldErrors?.endDate}>
          <input id="endDate" name="endDate" type="date" className="input" required defaultValue={defaultEnd} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('leases.fields.monthlyRent')}
          htmlFor="monthlyRent"
          error={state.fieldErrors?.monthlyRent}
          hint={t('common.omrHint')}
        >
          <input
            id="monthlyRent"
            name="monthlyRent"
            inputMode="decimal"
            className="input"
            required
            value={rent}
            onChange={(e) => setRent(e.target.value)}
            dir="ltr"
          />
        </Field>
        <Field
          label={t('leases.fields.rentDueDay')}
          htmlFor="rentDueDay"
          error={state.fieldErrors?.rentDueDay}
          hint={t('leases.dueDayHint')}
        >
          <input
            id="rentDueDay"
            name="rentDueDay"
            type="number"
            min={1}
            max={28}
            className="input"
            required
            defaultValue={1}
          />
        </Field>
      </div>
      <Field
        label={t('leases.fields.securityDeposit')}
        htmlFor="securityDeposit"
        error={state.fieldErrors?.securityDeposit}
        hint={t('common.omrHint')}
      >
        <input
          id="securityDeposit"
          name="securityDeposit"
          inputMode="decimal"
          className="input"
          placeholder="0.000"
          dir="ltr"
        />
      </Field>
      <Field
        label={t('leases.fields.contract')}
        htmlFor="contract"
        error={state.fieldErrors?.contract}
        hint={t('common.fileHint')}
      >
        <input
          id="contract"
          name="contract"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="input pt-2"
        />
      </Field>

      {/* Municipality registration (optional, collapsible) */}
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
        <input
          type="checkbox"
          name="muniRegistered"
          value="true"
          className="h-5 w-5 accent-navy-800"
          checked={showMuni}
          onChange={(e) => setShowMuni(e.target.checked)}
        />
        <span className="text-sm font-medium text-navy-900">{t('leases.muni.registered')}</span>
      </label>
      {showMuni ? (
        <div className="grid gap-4 rounded-lg border border-navy-100 bg-navy-50/50 p-3 sm:grid-cols-3">
          <Field
            label={t('leases.muni.registrationNo')}
            htmlFor="muniRegistrationNo"
            error={state.fieldErrors?.muniRegistrationNo}
          >
            <input id="muniRegistrationNo" name="muniRegistrationNo" className="input" dir="ltr" />
          </Field>
          <Field
            label={t('leases.muni.registrationDate')}
            htmlFor="muniRegistrationDate"
            error={state.fieldErrors?.muniRegistrationDate}
          >
            <input id="muniRegistrationDate" name="muniRegistrationDate" type="date" className="input" />
          </Field>
          <Field
            label={t('leases.muni.fee')}
            htmlFor="muniFee"
            error={state.fieldErrors?.muniFee}
            hint={t('common.omrHint')}
          >
            <input id="muniFee" name="muniFee" inputMode="decimal" className="input" dir="ltr" />
          </Field>
        </div>
      ) : null}

      <Field label={t('common.notes')} htmlFor="notes" error={state.fieldErrors?.notes}>
        <textarea id="notes" name="notes" className="input" rows={2} />
      </Field>
      <SubmitButton>{t('leases.submit')}</SubmitButton>
    </form>
  );
}
