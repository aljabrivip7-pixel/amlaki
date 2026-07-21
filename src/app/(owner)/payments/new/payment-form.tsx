'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { toDateInputValue } from '@/lib/dates';
import { PAYMENT_METHODS } from '@/lib/enums';
import { recordPaymentAction } from '@/server/actions/payment-actions';

interface LeaseOption {
  id: string;
  label: string;
  rentOMR: string;
}

export function PaymentForm({
  leases,
  preselectedLeaseId
}: {
  leases: LeaseOption[];
  preselectedLeaseId?: string;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(recordPaymentAction, idleState);
  const [leaseId, setLeaseId] = useState(preselectedLeaseId ?? '');
  const [amount, setAmount] = useState(
    leases.find((l) => l.id === preselectedLeaseId)?.rentOMR ?? ''
  );
  const [method, setMethod] = useState('CASH');

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [period, setPeriod] = useState(defaultMonth);
  const [periodYear = '', periodMonth = ''] = period.split('-');

  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="periodYear" value={periodYear} />
      <input type="hidden" name="periodMonth" value={periodMonth} />

      <Field label={t('payments.fields.lease')} htmlFor="leaseId" error={state.fieldErrors?.leaseId}>
        <select
          id="leaseId"
          name="leaseId"
          className="input"
          required
          value={leaseId}
          onChange={(e) => {
            setLeaseId(e.target.value);
            const l = leases.find((x) => x.id === e.target.value);
            if (l) setAmount(l.rentOMR);
          }}
        >
          <option value="" disabled>
            {t('common.choose')}
          </option>
          {leases.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('payments.fields.amount')}
          htmlFor="amount"
          error={state.fieldErrors?.amount}
          hint={t('common.omrHint')}
        >
          <input
            id="amount"
            name="amount"
            inputMode="decimal"
            className="input"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            dir="ltr"
          />
        </Field>
        <Field
          label={t('payments.fields.period')}
          htmlFor="period"
          error={state.fieldErrors?.periodMonth ?? state.fieldErrors?.periodYear}
        >
          <input
            id="period"
            type="month"
            className="input"
            required
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('payments.fields.paidAt')} htmlFor="paidAt" error={state.fieldErrors?.paidAt}>
          <input
            id="paidAt"
            name="paidAt"
            type="date"
            className="input"
            required
            defaultValue={toDateInputValue(now)}
          />
        </Field>
        <Field label={t('payments.fields.method')} htmlFor="method" error={state.fieldErrors?.method}>
          <select
            id="method"
            name="method"
            className="input"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t(`payments.methods.${m}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {method === 'CHEQUE' ? (
        <div className="grid gap-4 rounded-lg border border-warning/30 bg-warning-soft/60 p-3 sm:grid-cols-3">
          <Field
            label={t('payments.fields.chequeBank')}
            htmlFor="chequeBank"
            error={state.fieldErrors?.chequeBank}
          >
            <input id="chequeBank" name="chequeBank" className="input" />
          </Field>
          <Field
            label={t('payments.fields.chequeNumber')}
            htmlFor="chequeNumber"
            error={state.fieldErrors?.chequeNumber}
          >
            <input id="chequeNumber" name="chequeNumber" className="input" dir="ltr" />
          </Field>
          <Field
            label={t('payments.fields.chequeDate')}
            htmlFor="chequeDate"
            error={state.fieldErrors?.chequeDate}
          >
            <input id="chequeDate" name="chequeDate" type="date" className="input" />
          </Field>
          <p className="form-hint sm:col-span-3">{t('payments.chequeNote')}</p>
        </div>
      ) : (
        <Field
          label={t('payments.fields.reference')}
          htmlFor="reference"
          error={state.fieldErrors?.reference}
        >
          <input id="reference" name="reference" className="input" dir="ltr" />
        </Field>
      )}

      <Field label={t('common.notes')} htmlFor="notes" error={state.fieldErrors?.notes}>
        <textarea id="notes" name="notes" className="input" rows={2} />
      </Field>
      <SubmitButton>{t('payments.submit')}</SubmitButton>
    </form>
  );
}
