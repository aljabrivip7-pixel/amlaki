import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { requireAdmin } from '@/server/auth/guards';
import { getOwnerAdminDetail } from '@/server/services/admin-service';
import { EditOwnerForm } from './edit-owner-form';

export default async function AdminEditOwnerPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const t = await getTranslations('admin.owners');
  const owner = await getOwnerAdminDetail(params.id);
  return (
    <div>
      <PageHeader title={t('editTitle', { name: owner.user.name })} />
      <EditOwnerForm
        ownerId={owner.id}
        ownerUserId={owner.userId}
        values={{ name: owner.user.name, phone: owner.user.phone ?? '' }}
        email={owner.user.email}
      />
    </div>
  );
}
