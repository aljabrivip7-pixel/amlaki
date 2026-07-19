import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { requireAdmin } from '@/server/auth/guards';
import { listAudit } from '@/server/services/audit-service';

export default async function AdminAuditPage() {
  await requireAdmin();
  const t = await getTranslations();
  const locale = await getLocale();
  const entries = await listAudit();
  const dateFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  return (
    <div>
      <PageHeader title={t('admin.audit.title')} />
      {entries.length === 0 ? (
        <p className="card text-sm text-slate-500">{t('admin.audit.empty')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>{t('admin.audit.columns.when')}</th>
                <th>{t('admin.audit.columns.actor')}</th>
                <th>{t('admin.audit.columns.action')}</th>
                <th>{t('admin.audit.columns.target')}</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap">{dateFmt.format(e.createdAt)}</td>
                  <td>{e.actor.name}</td>
                  <td>
                    <span className="chip-navy" dir="ltr">
                      {e.action}
                    </span>
                  </td>
                  <td className="text-xs text-slate-500" dir="ltr">
                    {e.targetType} · {e.targetId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
