import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { IconBuilding, IconCheckCircle, IconWrench } from '@/components/icons';
import { effectiveSubscriptionStatus } from '@/lib/subscription';
import { env } from '@/server/env';
import {
  getOwnerBySlug,
  getPublicBuildingsForOwner
} from '@/server/services/maintenance-service';
import { PublicMaintenanceForm } from './public-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('maintenance.public');
  return { title: t('title'), robots: { index: false } };
}

export default async function PublicMaintenanceRequestPage({
  params,
  searchParams
}: {
  params: { ownerSlug: string };
  searchParams: { submitted?: string };
}) {
  const owner = await getOwnerBySlug(decodeURIComponent(params.ownerSlug));
  if (!owner || !owner.subscription) notFound();

  const t = await getTranslations();
  const ownerName = owner.user.name;

  const frozen =
    effectiveSubscriptionStatus(owner.subscription, new Date(), env.graceDays) === 'FROZEN';

  return (
    <div className="min-h-screen bg-ivory">
      <header className="bg-ink-900 text-white">
        <div className="mx-auto flex max-w-xl items-center gap-2.5 px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-bronze-500 text-white">
            <IconWrench className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-base font-bold leading-tight">{t('maintenance.public.title')}</span>
            <span className="block text-xs leading-tight text-ink-300">{ownerName}</span>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-8">
        {frozen ? (
          <div className="card py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-ink-500">
              <IconBuilding className="h-6 w-6" />
            </div>
            <p className="mt-4 text-sm text-ink-700">{t('maintenance.public.unavailable')}</p>
          </div>
        ) : searchParams.submitted ? (
          <div className="card py-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
              <IconCheckCircle className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-ink-900">{t('maintenance.public.successTitle')}</h1>
            <p className="mt-2 text-sm text-muted">{t('maintenance.public.successBody')}</p>
            <p className="mt-2 text-lg font-bold tracking-wide text-bronze-600" dir="ltr">
              {searchParams.submitted}
            </p>
            <a href={`/maintenance-request/${params.ownerSlug}`} className="btn-secondary mt-6">
              {t('maintenance.public.another')}
            </a>
          </div>
        ) : (
          <PublicRequestBody slug={owner.slug ?? params.ownerSlug} ownerId={owner.id} />
        )}

        <p className="mt-6 text-center text-xs text-muted">{t('maintenance.public.poweredBy')}</p>
      </main>
    </div>
  );
}

async function PublicRequestBody({ slug, ownerId }: { slug: string; ownerId: string }) {
  const t = await getTranslations('maintenance.public');
  const buildings = await getPublicBuildingsForOwner(ownerId);
  return (
    <div className="card">
      <h1 className="text-lg font-bold text-ink-900">{t('title')}</h1>
      <p className="mb-4 mt-1 text-sm text-muted">{t('intro')}</p>
      <PublicMaintenanceForm slug={slug} buildings={buildings} />
    </div>
  );
}
