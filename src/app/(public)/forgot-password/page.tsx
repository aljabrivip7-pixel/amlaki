import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ForgotForm } from './forgot-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.forgot');
  return { title: t('title') };
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations('auth.forgot');
  return (
    <div className="card">
      <h1 className="text-xl font-bold text-navy-900">{t('title')}</h1>
      <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      <ForgotForm />
    </div>
  );
}
