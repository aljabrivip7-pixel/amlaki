import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { setLocaleAction } from '@/server/actions/settings-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { ProfileForm } from './profile-form';

export default async function SettingsPage() {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const plan = ctx.subscription.plan;

  return (
    <div className="space-y-4">
      <PageHeader title={t('settings.title')} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('settings.profileTitle')}</h2>
          <ProfileForm values={{ name: ctx.user.name, phone: ctx.user.phone ?? '' }} email={ctx.user.email} />
        </section>

        <div className="space-y-4">
          <section className="card">
            <h2 className="mb-3 font-bold text-navy-900">{t('settings.subscriptionTitle')}</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-slate-500">{t('settings.plan')}</dt>
              <dd className="font-medium">{locale === 'ar' ? plan.nameAr : plan.nameEn}</dd>
              <dt className="text-slate-500">{t('settings.subscriptionEnds')}</dt>
              <dd className="font-medium">{formatDate(ctx.subscription.endDate, locale)}</dd>
              <dt className="text-slate-500">{t('settings.status')}</dt>
              <dd className="font-medium">{t(`subscription.statuses.${ctx.effectiveStatus}`)}</dd>
              <dt className="text-slate-500">{t('settings.limits')}</dt>
              <dd className="font-medium">
                {t('settings.limitsValue', {
                  buildings: plan.maxBuildings ?? t('settings.unlimited'),
                  units: plan.maxUnits ?? t('settings.unlimited')
                })}
              </dd>
            </dl>
            <p className="mt-3 text-xs text-slate-500">{t('subscription.contact')}</p>
          </section>

          <section className="card">
            <h2 className="mb-3 font-bold text-navy-900">{t('settings.languageTitle')}</h2>
            <form action={setLocaleAction} className="flex gap-2">
              <button
                type="submit"
                name="locale"
                value="ar"
                className={locale === 'ar' ? 'btn-primary' : 'btn-secondary'}
              >
                العربية
              </button>
              <button
                type="submit"
                name="locale"
                value="en"
                className={locale === 'en' ? 'btn-primary' : 'btn-secondary'}
              >
                English
              </button>
            </form>
          </section>

          <section className="card">
            <h2 className="mb-3 font-bold text-navy-900">{t('settings.securityTitle')}</h2>
            <Link href="/change-password" className="btn-secondary">
              {t('auth.change.title')}
            </Link>
            <p className="form-hint mt-2">{t('settings.passwordNote')}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
