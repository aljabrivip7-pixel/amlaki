import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { baisaToOMRString } from '@/lib/money';
import { updatePlanAction } from '@/server/actions/admin-actions';
import { requireAdmin } from '@/server/auth/guards';
import { db } from '@/server/db';
import { PlanForm } from '../../plan-form';

export default async function EditPlanPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const t = await getTranslations('admin.plans');
  const plan = await db.plan.findUnique({ where: { id: params.id } });
  if (!plan) notFound();
  return (
    <div>
      <PageHeader title={t('edit')} />
      <PlanForm
        action={updatePlanAction}
        values={{
          id: plan.id,
          code: plan.code,
          nameAr: plan.nameAr,
          nameEn: plan.nameEn,
          monthlyPriceOMR: baisaToOMRString(plan.monthlyPriceBaisa).replace(/,/g, ''),
          maxBuildings: plan.maxBuildings,
          maxUnits: plan.maxUnits,
          active: plan.active
        }}
      />
    </div>
  );
}
