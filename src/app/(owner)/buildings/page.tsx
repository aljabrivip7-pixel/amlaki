import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { IconBuilding } from '@/components/icons';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';

export default async function BuildingsPage() {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const buildings = await listBuildings(ctx);

  return (
    <div>
      <PageHeader
        title={t('buildings.title')}
        action={
          <Link href="/buildings/new" className="btn-primary no-print">
            + {t('buildings.add')}
          </Link>
        }
      />
      {buildings.length === 0 ? (
        <EmptyState
          title={t('buildings.emptyTitle')}
          body={t('buildings.emptyBody')}
          action={
            <Link href="/buildings/new" className="btn-primary">
              {t('buildings.addFirst')}
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {buildings.map((b) => (
            <Link key={b.id} href={`/buildings/${b.id}`} className="card block hover:border-sand">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-ink-900">{b.name}</h2>
                  <p className="mt-0.5 text-sm text-muted">
                    {b.wilayat} · {t(`buildings.types.${b.type}`)}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bronze-50 text-bronze-500">
                  <IconBuilding className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-ink-600">
                  {t('buildings.occupancy', { occupied: b.occupiedUnits, total: b.totalUnits })}
                </span>
                <span className="h-2 w-24 overflow-hidden rounded-full bg-ink-100">
                  <span
                    className="block h-full rounded-full bg-success"
                    style={{
                      width: b.totalUnits > 0 ? `${(b.occupiedUnits / b.totalUnits) * 100}%` : '0%'
                    }}
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
