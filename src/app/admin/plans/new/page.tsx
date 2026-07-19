import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { createPlanAction } from '@/server/actions/admin-actions';
import { requireAdmin } from '@/server/auth/guards';
import { PlanForm } from '../plan-form';

export default async function NewPlanPage() {
  await requireAdmin();
  const t = await getTranslations('admin.plans');
  return (
    <div>
      <PageHeader title={t('add')} />
      <PlanForm action={createPlanAction} />
    </div>
  );
}
