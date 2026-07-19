import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getSessionUser } from '@/server/auth/session';
import { LoginForm } from './login-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.login');
  return { title: t('title') };
}

export default async function LoginPage({
  searchParams
}: {
  searchParams: { reset?: string };
}) {
  const user = await getSessionUser();
  if (user) redirect(user.role === 'ADMIN' ? '/admin' : '/');
  const t = await getTranslations('auth.login');
  return (
    <div className="card">
      <h1 className="text-xl font-bold text-navy-900">{t('title')}</h1>
      <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      {searchParams.reset ? (
        <div className="banner-green mt-4" role="status">
          {t('resetDone')}
        </div>
      ) : null}
      <LoginForm />
    </div>
  );
}
