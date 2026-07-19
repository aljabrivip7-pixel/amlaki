import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Chip, PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { requireAdmin } from '@/server/auth/guards';
import { listOwnersAdmin } from '@/server/services/admin-service';

export default async function AdminOwnersPage() {
  await requireAdmin();
  const t = await getTranslations();
  const locale = await getLocale();
  const owners = await listOwnersAdmin();

  return (
    <div>
      <PageHeader
        title={t('admin.owners.title')}
        action={
          <Link href="/admin/owners/new" className="btn-primary">
            + {t('admin.owners.create')}
          </Link>
        }
      />
      {owners.length === 0 ? (
        <p className="card text-sm text-slate-500">{t('admin.owners.empty')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>{t('admin.owners.columns.name')}</th>
                <th>{t('admin.owners.columns.phone')}</th>
                <th>{t('admin.owners.columns.plan')}</th>
                <th>{t('admin.owners.columns.endDate')}</th>
                <th>{t('admin.owners.columns.status')}</th>
                <th>{t('admin.owners.columns.signup')}</th>
              </tr>
            </thead>
            <tbody>
              {owners.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/owners/${o.id}`} className="font-medium text-navy-800 hover:underline">
                      {o.user.name}
                    </Link>
                    <p className="text-xs text-slate-500" dir="ltr">
                      {o.user.email}
                    </p>
                  </td>
                  <td dir="ltr">{o.user.phone ?? '—'}</td>
                  <td>
                    {o.subscription
                      ? locale === 'ar'
                        ? o.subscription.plan.nameAr
                        : o.subscription.plan.nameEn
                      : '—'}
                  </td>
                  <td>{o.subscription ? formatDate(o.subscription.endDate, locale) : '—'}</td>
                  <td>
                    {o.user.status === 'SUSPENDED' ? (
                      <Chip tone="gray">{t('admin.owners.suspended')}</Chip>
                    ) : (
                      <Chip
                        tone={
                          o.effectiveStatus === 'GRACE'
                            ? 'amber'
                            : o.effectiveStatus === 'FROZEN'
                              ? 'red'
                              : 'green'
                        }
                      >
                        {t(`subscription.statuses.${o.effectiveStatus}`)}
                      </Chip>
                    )}
                  </td>
                  <td>{formatDate(o.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
