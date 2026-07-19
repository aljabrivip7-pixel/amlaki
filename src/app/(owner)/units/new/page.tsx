import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader } from '@/components/ui';
import { createUnitAction } from '@/server/actions/unit-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';
import { UnitForm } from '../unit-form';

export default async function NewUnitPage({
  searchParams
}: {
  searchParams: { buildingId?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const buildings = await listBuildings(ctx);

  if (buildings.length === 0) {
    return (
      <EmptyState
        title={t('buildings.emptyTitle')}
        body={t('units.needBuilding')}
        action={
          <Link href="/buildings/new" className="btn-primary">
            {t('buildings.addFirst')}
          </Link>
        }
      />
    );
  }

  const buildingId = buildings.some((b) => b.id === searchParams.buildingId)
    ? searchParams.buildingId
    : undefined;

  return (
    <div>
      <PageHeader title={t('units.add')} />
      <UnitForm
        action={createUnitAction}
        buildings={buildings.map((b) => ({ id: b.id, name: b.name }))}
        values={{ buildingId }}
        lockBuilding={Boolean(buildingId)}
      />
    </div>
  );
}
