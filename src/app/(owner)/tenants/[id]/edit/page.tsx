import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { updateTenantAction } from '@/server/actions/tenant-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { getTenantDetail } from '@/server/services/tenant-service';
import { TenantForm } from '../../tenant-form';

export default async function EditTenantPage({ params }: { params: { id: string } }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations('tenants');
  const tenant = await getTenantDetail(ctx, params.id);
  return (
    <div>
      <PageHeader title={t('edit')} />
      <TenantForm action={updateTenantAction} values={tenant} />
    </div>
  );
}
