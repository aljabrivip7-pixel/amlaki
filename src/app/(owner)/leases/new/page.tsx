import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader } from '@/components/ui';
import { baisaToOMRString } from '@/lib/money';
import { requireOwnerContext } from '@/server/auth/guards';
import { listTenants } from '@/server/services/tenant-service';
import { listVacantUnits } from '@/server/services/unit-service';
import { LeaseForm } from './lease-form';

export default async function NewLeasePage({
  searchParams
}: {
  searchParams: { unitId?: string; tenantId?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const [vacantUnits, tenants] = await Promise.all([listVacantUnits(ctx), listTenants(ctx)]);

  if (vacantUnits.length === 0) {
    return (
      <EmptyState
        title={t('leases.noVacantTitle')}
        body={t('leases.noVacantBody')}
        action={
          <Link href="/units/new" className="btn-primary">
            {t('units.add')}
          </Link>
        }
      />
    );
  }
  if (tenants.length === 0) {
    return (
      <EmptyState
        title={t('tenants.emptyTitle')}
        body={t('leases.needTenant')}
        action={
          <Link href="/tenants/new" className="btn-primary">
            {t('tenants.addFirst')}
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader title={t('leases.add')} />
      <LeaseForm
        units={vacantUnits.map((u) => ({
          id: u.id,
          label: `${u.building.name} — ${u.unitNumber}`,
          rentOMR: baisaToOMRString(u.monthlyRentBaisa).replace(/,/g, '')
        }))}
        tenants={tenants.map((tn) => ({ id: tn.id, label: tn.fullName }))}
        preselectedUnitId={vacantUnits.some((u) => u.id === searchParams.unitId) ? searchParams.unitId : undefined}
        preselectedTenantId={
          tenants.some((tn) => tn.id === searchParams.tenantId) ? searchParams.tenantId : undefined
        }
      />
    </div>
  );
}
