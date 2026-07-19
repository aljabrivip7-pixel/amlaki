import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { baisaToOMRString } from '@/lib/money';
import { updateUnitAction } from '@/server/actions/unit-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { findOwnedUnit } from '@/server/services/unit-service';
import { UnitForm } from '../../unit-form';

export default async function EditUnitPage({ params }: { params: { id: string } }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations('units');
  const unit = await findOwnedUnit(ctx, params.id);
  return (
    <div>
      <PageHeader title={t('edit')} />
      <UnitForm
        action={updateUnitAction}
        buildings={[{ id: unit.building.id, name: unit.building.name }]}
        lockBuilding
        values={{
          id: unit.id,
          buildingId: unit.buildingId,
          unitNumber: unit.unitNumber,
          floor: unit.floor,
          type: unit.type,
          monthlyRentOMR: baisaToOMRString(unit.monthlyRentBaisa).replace(/,/g, ''),
          electricityAccountNo: unit.electricityAccountNo,
          waterAccountNo: unit.waterAccountNo,
          notes: unit.notes
        }}
      />
    </div>
  );
}
