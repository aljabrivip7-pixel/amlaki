'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

function score(password: string): number {
  if (password.length === 0) return 0;
  let s = 0;
  if (password.length >= 8) s += 1;
  if (password.length >= 12) s += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) s += 1;
  if (/\d/.test(password)) s += 1;
  if (/[^a-zA-Z0-9]/.test(password)) s += 1;
  return Math.min(s, 4);
}

const COLORS = ['bg-slate-200', 'bg-red-400', 'bg-amber-400', 'bg-green-400', 'bg-green-600'];

/** Password input with a live strength meter (min 8 chars). */
export function PasswordWithStrength({ name, id }: { name: string; id: string }) {
  const t = useTranslations('auth.strength');
  const [value, setValue] = useState('');
  const s = score(value);
  const labels = [t('empty'), t('weak'), t('fair'), t('good'), t('strong')];
  return (
    <div>
      <input
        id={id}
        name={name}
        type="password"
        className="input"
        minLength={8}
        required
        autoComplete="new-password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        dir="ltr"
      />
      <div className="mt-2 flex gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${s >= i ? COLORS[s] : 'bg-slate-200'}`}
          />
        ))}
      </div>
      <p className="form-hint">{value ? labels[s] : t('hint')}</p>
    </div>
  );
}
