import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { updateBuildingAction } from '@/server/actions/building-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { getBuilding } from '@/server/services/building-service';
import { BuildingForm } from '../../building-form';

export default async function EditBuildingPage({ params }: { params: { id: string } }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations('buildings');
  const building = await getBuilding(ctx, params.id);
  return (
    <div>
      <PageHeader title={t('edit')} />
      <BuildingForm action={updateBuildingAction} values={building} />
    </div>
  );
}
