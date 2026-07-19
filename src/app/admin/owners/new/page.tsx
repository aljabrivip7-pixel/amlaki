import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { addMonths, toDateInputValue } from '@/lib/dates';
import { requireAdmin } from '@/server/auth/guards';
import { listPlans } from '@/server/services/admin-service';
import { CreateOwnerForm } from './create-owner-form';

export default async function AdminCreateOwnerPage() {
  await requireAdmin();
  const t = await getTranslations('admin.owners');
  const locale = await getLocale();
  const plans = await listPlans();
  return (
    <div>
      <PageHeader title={t('create')} />
      <p className="-mt-2 mb-4 max-w-xl text-sm text-slate-500">{t('createNote')}</p>
      <CreateOwnerForm
        plans={plans.map((p) => ({ id: p.id, label: locale === 'ar' ? p.nameAr : p.nameEn }))}
        defaultEndDate={toDateInputValue(addMonths(new Date(), 1))}
      />
    </div>
  );
}
