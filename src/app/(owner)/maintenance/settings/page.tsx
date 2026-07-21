import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { requireOwnerContext } from '@/server/auth/guards';
import { db } from '@/server/db';
import { env } from '@/server/env';
import { MaintenanceFormSettings, type FormBuilding } from './settings-client';

export default async function MaintenanceSettingsPage() {
  const ctx = await requireOwnerContext();
  const t = await getTranslations('maintenance');
  const ts = await getTranslations('maintenance.settings');

  // Owner-scoped buildings + units. No tenant data is exposed in form options.
  const buildings = await db.building.findMany({
    where: { ownerId: ctx.owner.id },
    orderBy: { name: 'asc' },
    include: { units: { orderBy: { unitNumber: 'asc' }, select: { id: true, unitNumber: true } } }
  });

  const formBuildings: FormBuilding[] = buildings.map((b) => ({
    id: b.id,
    name: b.name,
    option: `${b.id} | ${b.name}`,
    units: b.units.map((u) => ({
      id: u.id,
      // Unit display uses the Arabic "وحدة {n}" form used across the app.
      option: `${u.id} | ${b.name} - وحدة ${u.unitNumber}`
    }))
  }));

  const webhookUrl = `${env.appUrl}/api/integrations/google-forms/maintenance`;

  return (
    <div className="space-y-5">
      <PageHeader
        title={ts('title')}
        description={ts('subtitle')}
        action={
          <Link href="/maintenance" className="btn-secondary no-print">
            {t('backToList')}
          </Link>
        }
      />

      <section className="card">
        <h2 className="mb-1 font-semibold text-ink-900">{ts('webhookTitle')}</h2>
        <p className="mb-2 text-xs text-muted">{ts('webhookNote')}</p>
        <code className="block overflow-x-auto rounded-control border border-line bg-ivory px-3 py-2.5 font-mono text-xs text-ink-800" dir="ltr">
          POST {webhookUrl}
        </code>
        <p className="mt-3 text-xs text-muted">{ts('formFields')}</p>
        <p className="mt-1 text-xs text-muted">{ts('setupGuide')}</p>
      </section>

      {formBuildings.length === 0 ? (
        <p className="card text-sm text-muted">{ts('noBuildings')}</p>
      ) : (
        <MaintenanceFormSettings buildings={formBuildings} />
      )}
    </div>
  );
}

export const metadata = { title: 'Maintenance form settings' };
