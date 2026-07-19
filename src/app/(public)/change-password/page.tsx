import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getSessionUser } from '@/server/auth/session';
import { ChangePasswordForm } from './change-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.change');
  return { title: t('title') };
}

export default async function ChangePasswordPage({
  searchParams
}: {
  searchParams: { forced?: string };
}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  const t = await getTranslations('auth.change');
  const forced = searchParams.forced === '1' || user.mustChangePassword;
  return (
    <div className="card">
      <h1 className="text-xl font-bold text-navy-900">{t('title')}</h1>
      {forced ? (
        <div className="banner-amber mt-4" role="status">
          {t('forcedNote')}
        </div>
      ) : null}
      <ChangePasswordForm />
    </div>
  );
}
