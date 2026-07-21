import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ResetForm } from './reset-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.reset');
  return { title: t('title') };
}

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: { token?: string };
}) {
  const t = await getTranslations('auth.reset');
  const token = searchParams.token ?? '';
  return (
    <div className="card">
      <h1 className="text-xl font-bold text-ink-900">{t('title')}</h1>
      {token ? (
        <ResetForm token={token} />
      ) : (
        <>
          <div className="banner-red mt-4" role="alert">
            {t('missingToken')}
          </div>
          <p className="mt-4 text-center text-sm">
            <Link href="/forgot-password" className="font-medium text-bronze-600 hover:underline">
              {t('requestNew')}
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
