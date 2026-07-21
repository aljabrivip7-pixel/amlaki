import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { IconChart, IconReceipt, IconWrench } from '@/components/icons';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';

export default async function ReportsHubPage() {
  const ctx = await requireOwnerContext();
  const t = await getTranslations('reports');
  const buildings = await listBuildings(ctx);

  if (buildings.length === 0) {
    return (
      <div>
        <PageHeader title={t('title')} description={t('subtitle')} />
        <EmptyState
          title={t('needBuildingTitle')}
          body={t('needBuildingBody')}
          action={
            <Link href="/buildings/new" className="btn-primary">
              {t('addBuilding')}
            </Link>
          }
        />
      </div>
    );
  }

  const cards = [
    {
      href: '/reports/building',
      icon: <IconChart className="h-6 w-6" />,
      title: t('hub.building.title'),
      body: t('hub.building.body')
    },
    {
      href: '/reports/maintenance',
      icon: <IconWrench className="h-6 w-6" />,
      title: t('hub.maintenance.title'),
      body: t('hub.maintenance.body')
    },
    {
      href: '/reports/collection',
      icon: <IconReceipt className="h-6 w-6" />,
      title: t('hub.collection.title'),
      body: t('hub.collection.body')
    }
  ];

  return (
    <div>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="card block hover:border-sand">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-bronze-50 text-bronze-500">
              {c.icon}
            </span>
            <h2 className="mt-3 font-semibold text-ink-900">{c.title}</h2>
            <p className="mt-1 text-sm text-muted">{c.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
