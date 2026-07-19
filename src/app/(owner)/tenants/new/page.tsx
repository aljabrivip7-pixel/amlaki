import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { createTenantAction } from '@/server/actions/tenant-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { TenantForm } from '../tenant-form';

export default async function NewTenantPage() {
  await requireOwnerContext();
  const t = await getTranslations('tenants');
  return (
    <div>
      <PageHeader title={t('add')} />
      <TenantForm action={createTenantAction} showStartLease />
    </div>
  );
}
