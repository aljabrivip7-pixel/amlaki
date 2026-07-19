import type { z } from 'zod';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { NotFoundError } from '../errors';
import { getStorageService } from '../storage';
import type { tenantSchema } from '../validation';

type TenantInput = z.output<typeof tenantSchema>;

export async function listTenants(ctx: OwnerContext, search?: string) {
  return db.tenant.findMany({
    where: {
      ownerId: ctx.owner.id,
      ...(search
        ? { OR: [{ fullName: { contains: search } }, { phone: { contains: search } }] }
        : {})
    },
    orderBy: { fullName: 'asc' },
    include: {
      leases: {
        where: { status: 'ACTIVE' },
        include: { unit: { include: { building: { select: { name: true } } } } }
      }
    }
  });
}

export async function getTenantDetail(ctx: OwnerContext, tenantId: string) {
  const tenant = await db.tenant.findFirst({
    where: { id: tenantId, ownerId: ctx.owner.id },
    include: {
      leases: {
        orderBy: { startDate: 'desc' },
        include: {
          unit: { include: { building: { select: { id: true, name: true } } } },
          payments: { orderBy: { paidAt: 'desc' } }
        }
      }
    }
  });
  if (!tenant) throw new NotFoundError();
  return tenant;
}

async function saveIdCopy(ctx: OwnerContext, file: File | null) {
  if (!file || file.size === 0) return null;
  const buffer = Buffer.from(await file.arrayBuffer());
  return getStorageService().save(buffer, file.name, `owners/${ctx.owner.id}/tenants`);
}

export async function createTenant(ctx: OwnerContext, data: TenantInput, idCopy: File | null) {
  const stored = await saveIdCopy(ctx, idCopy);
  return db.tenant.create({
    data: {
      ownerId: ctx.owner.id,
      fullName: data.fullName,
      phone: data.phone,
      nationality: data.nationality ?? null,
      idNumber: data.idNumber ?? null,
      email: data.email ?? null,
      notes: data.notes ?? null,
      idCopyPath: stored?.key ?? null,
      idCopyName: stored?.originalName ?? null
    }
  });
}

export async function updateTenant(
  ctx: OwnerContext,
  tenantId: string,
  data: TenantInput,
  idCopy: File | null
) {
  const tenant = await db.tenant.findFirst({ where: { id: tenantId, ownerId: ctx.owner.id } });
  if (!tenant) throw new NotFoundError();
  const stored = await saveIdCopy(ctx, idCopy);
  if (stored && tenant.idCopyPath) {
    await getStorageService().delete(tenant.idCopyPath);
  }
  return db.tenant.update({
    where: { id: tenant.id },
    data: {
      fullName: data.fullName,
      phone: data.phone,
      nationality: data.nationality ?? null,
      idNumber: data.idNumber ?? null,
      email: data.email ?? null,
      notes: data.notes ?? null,
      ...(stored ? { idCopyPath: stored.key, idCopyName: stored.originalName } : {})
    }
  });
}
