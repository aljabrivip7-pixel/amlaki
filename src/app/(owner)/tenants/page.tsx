import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireOwnerContext } from '@/server/auth/guards';
import { listTenants } from '@/server/services/tenant-service';

export default async function TenantsPage({
  searchParams
}: {
  searchParams: { q?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const q = searchParams.q?.trim() ?? '';
  const tenants = await listTenants(ctx, q || undefined);

  return (
    <div>
      <PageHeader
        title={t('tenants.title')}
        action={
          <Link href="/tenants/new" className="btn-primary no-print">
            + {t('tenants.add')}
          </Link>
        }
      />
      <form className="no-print mb-4 flex gap-2" action="/tenants" method="get">
        <input
          type="search"
          name="q"
          className="input max-w-sm"
          placeholder={t('tenants.searchPlaceholder')}
          defaultValue={q}
        />
        <button type="submit" className="btn-secondary">
          {t('common.search')}
        </button>
      </form>
      {tenants.length === 0 ? (
        q ? (
          <p className="card text-sm text-slate-500">{t('tenants.noResults', { q })}</p>
        ) : (
          <EmptyState
            title={t('tenants.emptyTitle')}
            body={t('tenants.emptyBody')}
            action={
              <Link href="/tenants/new" className="btn-primary">
                {t('tenants.addFirst')}
              </Link>
            }
          />
        )
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {tenants.map((tenant) => (
            <li key={tenant.id}>
              <Link href={`/tenants/${tenant.id}`} className="card flex items-center gap-3 hover:border-navy-300">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-50 font-bold text-navy-800">
                  {tenant.fullName.trim().charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-navy-900">{tenant.fullName}</span>
                  <span className="block truncate text-sm text-slate-500" dir="ltr">
                    {tenant.phone}
                  </span>
                  <span className="block truncate text-xs text-slate-400">
                    {tenant.leases[0]
                      ? `${tenant.leases[0].unit.building.name} — ${t('units.unitLabel', { number: tenant.leases[0].unit.unitNumber })}`
                      : t('tenants.noActiveLease')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
