import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { createBuildingAction } from '@/server/actions/building-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { BuildingForm } from '../building-form';

export default async function NewBuildingPage() {
  await requireOwnerContext();
  const t = await getTranslations('buildings');
  return (
    <div>
      <PageHeader title={t('add')} />
      <BuildingForm action={createBuildingAction} />
    </div>
  );
}
