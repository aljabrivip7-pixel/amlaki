import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader } from '@/components/ui';
import { baisaToOMRString } from '@/lib/money';
import { requireOwnerContext } from '@/server/auth/guards';
import { listActiveLeases } from '@/server/services/lease-service';
import { PaymentForm } from './payment-form';

export default async function NewPaymentPage({
  searchParams
}: {
  searchParams: { leaseId?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const leases = await listActiveLeases(ctx);

  if (leases.length === 0) {
    return (
      <EmptyState
        title={t('payments.noLeasesTitle')}
        body={t('payments.noLeasesBody')}
        action={
          <Link href="/leases/new" className="btn-primary">
            {t('leases.add')}
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader title={t('payments.record')} />
      <PaymentForm
        leases={leases.map((l) => ({
          id: l.id,
          label: `${l.unit.building.name} — ${l.unit.unitNumber} · ${l.tenant.fullName}`,
          rentOMR: baisaToOMRString(l.monthlyRentBaisa).replace(/,/g, '')
        }))}
        preselectedLeaseId={leases.some((l) => l.id === searchParams.leaseId) ? searchParams.leaseId : undefined}
      />
    </div>
  );
}
