// Seed: 1 admin, 2 owners (one ACTIVE on Standard, one in GRACE) with
// realistic Omani demo data and mixed payment states. Run: npm run db:seed

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const db = new PrismaClient();

const DAY = 86_400_000;
const today = new Date();
today.setHours(12, 0, 0, 0);

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY);
}
function addMonths(d: Date, months: number): Date {
  const c = new Date(d);
  c.setMonth(c.getMonth() + months);
  return c;
}
function period(d: Date): { periodYear: number; periodMonth: number } {
  return { periodYear: d.getFullYear(), periodMonth: d.getMonth() + 1 };
}

const ADMIN_PASSWORD = 'Admin@12345';
const OWNER_PASSWORD = 'Owner@12345';

async function main() {
  console.log('Seeding Amlaki demo data...');

  // Wipe (dev only) — child tables first
  await db.notification.deleteMany();
  await db.auditLog.deleteMany();
  await db.payment.deleteMany();
  await db.lease.deleteMany();
  await db.tenant.deleteMany();
  await db.unit.deleteMany();
  await db.building.deleteMany();
  await db.subscription.deleteMany();
  await db.ownerProfile.deleteMany();
  await db.session.deleteMany();
  await db.passwordResetToken.deleteMany();
  await db.user.deleteMany();
  await db.plan.deleteMany();

  // --- Plans ---------------------------------------------------------------
  const [trialPlan, , standardPlan] = await Promise.all([
    db.plan.create({
      data: {
        code: 'TRIAL',
        nameAr: 'تجربة مجانية',
        nameEn: 'Free trial',
        monthlyPriceBaisa: 0,
        maxBuildings: 1,
        maxUnits: 10,
        isTrial: true,
        sortOrder: 0,
        features: JSON.stringify({ trialDays: 14 })
      }
    }),
    db.plan.create({
      data: {
        code: 'BASIC',
        nameAr: 'الأساسية',
        nameEn: 'Basic',
        monthlyPriceBaisa: 9_900, // 9.900 OMR
        maxBuildings: 1,
        maxUnits: 10,
        sortOrder: 1
      }
    }),
    db.plan.create({
      data: {
        code: 'STANDARD',
        nameAr: 'القياسية',
        nameEn: 'Standard',
        monthlyPriceBaisa: 19_900,
        maxBuildings: 3,
        maxUnits: 50,
        sortOrder: 2
      }
    }),
    db.plan.create({
      data: {
        code: 'PRO',
        nameAr: 'الاحترافية',
        nameEn: 'Pro',
        monthlyPriceBaisa: 39_900,
        maxBuildings: null,
        maxUnits: null,
        sortOrder: 3
      }
    })
  ]);

  // --- Users ---------------------------------------------------------------
  const [adminHash, ownerHash] = await Promise.all([
    bcrypt.hash(ADMIN_PASSWORD, 12),
    bcrypt.hash(OWNER_PASSWORD, 12)
  ]);

  const admin = await db.user.create({
    data: {
      role: 'ADMIN',
      name: 'مشغّل المنصة',
      email: 'admin@amlaki.om',
      phone: '+96890000000',
      passwordHash: adminHash,
      locale: 'ar'
    }
  });

  // Owner 1 — ACTIVE on Standard
  const owner1User = await db.user.create({
    data: {
      role: 'OWNER',
      name: 'سالم بن حمد الهنائي',
      email: 'salim@example.om',
      phone: '+96891234567',
      passwordHash: ownerHash,
      locale: 'ar',
      ownerProfile: {
        create: {
          slug: 'salim-sohar',
          subscription: {
            create: {
              planId: standardPlan.id,
              startDate: addMonths(today, -6),
              endDate: addMonths(today, 3),
              status: 'ACTIVE'
            }
          }
        }
      }
    },
    include: { ownerProfile: true }
  });
  const owner1 = owner1User.ownerProfile!;

  // Owner 2 — in GRACE (ended 2 days ago)
  const owner2User = await db.user.create({
    data: {
      role: 'OWNER',
      name: 'منى بنت خلفان البلوشية',
      email: 'muna@example.om',
      phone: '+96895556677',
      passwordHash: ownerHash,
      locale: 'ar',
      ownerProfile: {
        create: {
          slug: 'muna-barka',
          subscription: {
            create: {
              planId: trialPlan.id,
              startDate: addDays(today, -16),
              endDate: addDays(today, -2),
              status: 'GRACE'
            }
          }
        }
      }
    },
    include: { ownerProfile: true }
  });
  const owner2 = owner2User.ownerProfile!;

  // --- Owner 1: buildings & units -----------------------------------------
  const safa = await db.building.create({
    data: {
      ownerId: owner1.id,
      name: 'بناية الصفا',
      wilayat: 'صحار',
      address: 'حي التراث، شارع الوقيبة',
      floors: 4,
      type: 'RESIDENTIAL'
    }
  });
  const lulua = await db.building.create({
    data: {
      ownerId: owner1.id,
      name: 'بناية اللؤلؤة',
      wilayat: 'السيب',
      address: 'الخوض السادسة',
      floors: 3,
      type: 'RESIDENTIAL'
    }
  });
  const noor = await db.building.create({
    data: {
      ownerId: owner1.id,
      name: 'مجمع النور التجاري',
      wilayat: 'صحار',
      address: 'شارع السوق',
      floors: 2,
      type: 'COMMERCIAL'
    }
  });

  interface UnitSpec {
    buildingId: string;
    unitNumber: string;
    floor: string;
    type: string;
    rent: number; // baisa
    elec?: string;
    water?: string;
  }
  const unitSpecs: UnitSpec[] = [
    { buildingId: safa.id, unitNumber: '101', floor: '1', type: 'BR2', rent: 220_000, elec: 'EL-778812', water: 'WA-33021' },
    { buildingId: safa.id, unitNumber: '102', floor: '1', type: 'BR1', rent: 160_000, elec: 'EL-778813', water: 'WA-33022' },
    { buildingId: safa.id, unitNumber: '201', floor: '2', type: 'BR2', rent: 225_000, elec: 'EL-778814', water: 'WA-33023' },
    { buildingId: safa.id, unitNumber: '202', floor: '2', type: 'BR3', rent: 300_000, elec: 'EL-778815', water: 'WA-33024' },
    { buildingId: safa.id, unitNumber: '301', floor: '3', type: 'BR1', rent: 165_000, elec: 'EL-778816', water: 'WA-33025' },
    { buildingId: safa.id, unitNumber: '302', floor: '3', type: 'STUDIO', rent: 120_000, elec: 'EL-778817', water: 'WA-33026' },
    { buildingId: lulua.id, unitNumber: '1', floor: '1', type: 'BR2', rent: 260_000, elec: 'EL-901221', water: 'WA-45501' },
    { buildingId: lulua.id, unitNumber: '2', floor: '1', type: 'BR2', rent: 260_000, elec: 'EL-901222', water: 'WA-45502' },
    { buildingId: lulua.id, unitNumber: '3', floor: '2', type: 'BR3', rent: 340_000, elec: 'EL-901223', water: 'WA-45503' },
    { buildingId: lulua.id, unitNumber: '4', floor: '2', type: 'BR1', rent: 190_000, elec: 'EL-901224', water: 'WA-45504' },
    { buildingId: lulua.id, unitNumber: '5', floor: '3', type: 'STUDIO', rent: 140_000 },
    { buildingId: noor.id, unitNumber: 'S1', floor: 'G', type: 'SHOP', rent: 450_000, elec: 'EL-660001' },
    { buildingId: noor.id, unitNumber: 'S2', floor: 'G', type: 'SHOP', rent: 420_000, elec: 'EL-660002' },
    { buildingId: noor.id, unitNumber: 'O1', floor: '1', type: 'OFFICE', rent: 280_000, elec: 'EL-660003' },
    { buildingId: noor.id, unitNumber: 'O2', floor: '1', type: 'OFFICE', rent: 275_000, elec: 'EL-660004' }
  ];
  const units: Record<string, { id: string; rent: number }> = {};
  for (const spec of unitSpecs) {
    const u = await db.unit.create({
      data: {
        buildingId: spec.buildingId,
        unitNumber: spec.unitNumber,
        floor: spec.floor,
        type: spec.type,
        monthlyRentBaisa: spec.rent,
        electricityAccountNo: spec.elec ?? null,
        waterAccountNo: spec.water ?? null
      }
    });
    units[`${spec.buildingId}:${spec.unitNumber}`] = { id: u.id, rent: spec.rent };
  }
  const unitOf = (b: { id: string }, n: string) => {
    const u = units[`${b.id}:${n}`];
    if (!u) throw new Error(`missing unit ${n}`);
    return u;
  };

  // --- Owner 1: tenants ----------------------------------------------------
  const tenantData: Array<{ name: string; phone: string; nat: string; idNo: string }> = [
    { name: 'أحمد بن سعيد المعمري', phone: '+96892011001', nat: 'عُماني', idNo: '10203041' },
    { name: 'خالد بن علي البادي', phone: '+96892011002', nat: 'عُماني', idNo: '10203042' },
    { name: 'فاطمة بنت سالم الريامية', phone: '+96892011003', nat: 'عُمانية', idNo: '10203043' },
    { name: 'Mohammed Irfan', phone: '+96892011004', nat: 'باكستاني', idNo: 'AB1234567' },
    { name: 'Anil Kumar', phone: '+96892011005', nat: 'هندي', idNo: 'K9876543' },
    { name: 'سعيد بن حمود النعماني', phone: '+96892011006', nat: 'عُماني', idNo: '10203046' },
    { name: 'Joseph Mathew', phone: '+96892011007', nat: 'هندي', idNo: 'M5544332' },
    { name: 'بدر بن راشد الشامسي', phone: '+96892011008', nat: 'عُماني', idNo: '10203048' },
    { name: 'مريم بنت عبدالله البلوشية', phone: '+96892011009', nat: 'عُمانية', idNo: '10203049' },
    { name: 'Ravi Shankar', phone: '+96892011010', nat: 'هندي', idNo: 'S1122334' }
  ];
  const tenants: { id: string; name: string }[] = [];
  for (const tSpec of tenantData) {
    const tn = await db.tenant.create({
      data: {
        ownerId: owner1.id,
        fullName: tSpec.name,
        phone: tSpec.phone,
        nationality: tSpec.nat,
        idNumber: tSpec.idNo
      }
    });
    tenants.push({ id: tn.id, name: tn.fullName });
  }
  const tenantAt = (i: number) => {
    const tn = tenants[i];
    if (!tn) throw new Error(`missing tenant ${i}`);
    return tn;
  };

  // --- Owner 1: leases + payments in mixed states --------------------------
  const dayOfMonth = today.getDate();
  const lateDue = addDays(today, -15); // exactly 15 days late
  const lateDueDay = Math.min(lateDue.getDate(), 28);
  const soonDueDay = dayOfMonth + 3 <= 28 ? dayOfMonth + 3 : null;

  async function createLease(opts: {
    unit: { id: string; rent: number };
    tenant: { id: string };
    startMonthsAgo: number;
    endInDays?: number;
    rentDueDay: number;
    muni?: boolean;
  }) {
    return db.lease.create({
      data: {
        ownerId: owner1.id,
        unitId: opts.unit.id,
        tenantId: opts.tenant.id,
        startDate: addMonths(today, -opts.startMonthsAgo),
        endDate: opts.endInDays !== undefined
          ? addDays(today, opts.endInDays)
          : addMonths(today, 12 - opts.startMonthsAgo),
        monthlyRentBaisa: opts.unit.rent,
        rentDueDay: opts.rentDueDay,
        securityDepositBaisa: opts.unit.rent,
        status: 'ACTIVE',
        muniRegistered: opts.muni ?? false,
        muniRegistrationNo: opts.muni ? `MUN-${Math.floor(100000 + Math.random() * 900000)}` : null,
        muniRegistrationDate: opts.muni ? addMonths(today, -opts.startMonthsAgo) : null,
        muniFeeBaisa: opts.muni ? 5_000 : null
      }
    });
  }

  /** Pay every month from `fromMonthsAgo` down to 0, skipping listed offsets. */
  function fullRange(fromMonthsAgo: number, skip: number[] = []): number[] {
    const list: number[] = [];
    for (let m = fromMonthsAgo; m >= 0; m--) {
      if (!skip.includes(m)) list.push(m);
    }
    return list;
  }

  async function payMonths(leaseId: string, rent: number, monthsAgoList: number[], method = 'CASH') {
    for (const monthsAgo of monthsAgoList) {
      const pDate = addMonths(today, -monthsAgo);
      await db.payment.create({
        data: {
          ownerId: owner1.id,
          leaseId,
          amountBaisa: rent,
          ...period(pDate),
          paidAt: new Date(pDate.getFullYear(), pDate.getMonth(), Math.min(3, 28), 10, 0, 0),
          method,
          reference: method === 'BANK_TRANSFER' ? `TRF-${Math.floor(10000 + Math.random() * 89999)}` : null,
          status: 'PAID'
        }
      });
    }
  }

  // 1) PAID this month (safa 101 — Ahmed): every period covered
  const l1 = await createLease({ unit: unitOf(safa, '101'), tenant: tenantAt(0), startMonthsAgo: 5, rentDueDay: 1, muni: true });
  await payMonths(l1.id, unitOf(safa, '101').rent, fullRange(5), 'BANK_TRANSFER');

  // 2) exactly 15 days LATE (safa 102 — Khalid): only the lateDue period unpaid
  const lateInCurrentMonth = lateDue.getMonth() === today.getMonth() && lateDue.getFullYear() === today.getFullYear();
  const l2 = await createLease({ unit: unitOf(safa, '102'), tenant: tenantAt(1), startMonthsAgo: 6, rentDueDay: lateDueDay });
  await payMonths(l2.id, unitOf(safa, '102').rent, fullRange(6, lateInCurrentMonth ? [0] : [1, 0]));

  // 3) DUE SOON (safa 201 — Fatima) — or fully paid on month-end edge days
  const l3 = await createLease({
    unit: unitOf(safa, '201'),
    tenant: tenantAt(2),
    startMonthsAgo: 4,
    rentDueDay: soonDueDay ?? 1,
    muni: true
  });
  await payMonths(l3.id, unitOf(safa, '201').rent, fullRange(4, soonDueDay ? [0] : []));

  // 4) Post-dated CHEQUES (safa 202 — Irfan): history paid, current covered by cheque
  const l4 = await createLease({ unit: unitOf(safa, '202'), tenant: tenantAt(3), startMonthsAgo: 3, rentDueDay: 5 });
  await payMonths(l4.id, unitOf(safa, '202').rent, fullRange(3, [0]));
  const chequeMonth = period(today);
  await db.payment.create({
    data: {
      ownerId: owner1.id,
      leaseId: l4.id,
      amountBaisa: unitOf(safa, '202').rent,
      ...chequeMonth,
      paidAt: addDays(today, -10),
      method: 'CHEQUE',
      chequeBank: 'بنك مسقط',
      chequeNumber: '004512',
      chequeDate: addDays(today, 4),
      status: 'PENDING_CHEQUE'
    }
  });
  const nextMonth = period(addMonths(today, 1));
  await db.payment.create({
    data: {
      ownerId: owner1.id,
      leaseId: l4.id,
      amountBaisa: unitOf(safa, '202').rent,
      ...nextMonth,
      paidAt: addDays(today, -10),
      method: 'CHEQUE',
      chequeBank: 'بنك مسقط',
      chequeNumber: '004513',
      chequeDate: addDays(today, 34),
      status: 'PENDING_CHEQUE'
    }
  });

  // 5) BOUNCED cheque + still late (lulua 1 — Anil)
  const l5 = await createLease({ unit: unitOf(lulua, '1'), tenant: tenantAt(4), startMonthsAgo: 5, rentDueDay: Math.min(Math.max(dayOfMonth - 6, 1), 28) });
  await payMonths(l5.id, unitOf(lulua, '1').rent, fullRange(5, [0]));
  await db.payment.create({
    data: {
      ownerId: owner1.id,
      leaseId: l5.id,
      amountBaisa: unitOf(lulua, '1').rent,
      ...period(today),
      paidAt: addDays(today, -8),
      method: 'CHEQUE',
      chequeBank: 'البنك الوطني العماني',
      chequeNumber: '112204',
      chequeDate: addDays(today, -5),
      status: 'BOUNCED',
      notes: 'رصيد غير كافٍ'
    }
  });

  // 6) Lease EXPIRING in 40 days, fully paid (lulua 2 — Saeed)
  const l6 = await createLease({ unit: unitOf(lulua, '2'), tenant: tenantAt(5), startMonthsAgo: 11, endInDays: 40, rentDueDay: 1, muni: true });
  await payMonths(l6.id, unitOf(lulua, '2').rent, fullRange(11), 'BANK_TRANSFER');

  // 7) Paid, ordinary (lulua 3 — Joseph)
  const l7 = await createLease({ unit: unitOf(lulua, '3'), tenant: tenantAt(6), startMonthsAgo: 2, rentDueDay: 1 });
  await payMonths(l7.id, unitOf(lulua, '3').rent, fullRange(2));

  // 8) Shop, paid (noor S1 — Badr)
  const l8 = await createLease({ unit: unitOf(noor, 'S1'), tenant: tenantAt(7), startMonthsAgo: 8, rentDueDay: 1, muni: true });
  await payMonths(l8.id, unitOf(noor, 'S1').rent, fullRange(8), 'BANK_TRANSFER');

  // 9) Office, over a month late — 2 unpaid periods (noor O1 — Ravi)
  const l9 = await createLease({ unit: unitOf(noor, 'O1'), tenant: tenantAt(9), startMonthsAgo: 6, rentDueDay: Math.min(dayOfMonth, 28) === 28 ? 27 : Math.min(dayOfMonth, 27) });
  await payMonths(l9.id, unitOf(noor, 'O1').rent, fullRange(6, [1, 0]));

  // Past ENDED lease (safa 301's former tenant Maryam ended, unit now vacant)
  const endedLease = await db.lease.create({
    data: {
      ownerId: owner1.id,
      unitId: unitOf(safa, '301').id,
      tenantId: tenantAt(8).id,
      startDate: addMonths(today, -14),
      endDate: addMonths(today, -2),
      monthlyRentBaisa: unitOf(safa, '301').rent,
      rentDueDay: 1,
      status: 'ENDED',
      endedAt: addMonths(today, -2)
    }
  });
  await payMonths(endedLease.id, unitOf(safa, '301').rent, [3, 4, 5]);

  // Mark leased units occupied
  const occupiedUnitIds = [
    unitOf(safa, '101'), unitOf(safa, '102'), unitOf(safa, '201'), unitOf(safa, '202'),
    unitOf(lulua, '1'), unitOf(lulua, '2'), unitOf(lulua, '3'),
    unitOf(noor, 'S1'), unitOf(noor, 'O1')
  ].map((u) => u.id);
  await db.unit.updateMany({ where: { id: { in: occupiedUnitIds } }, data: { status: 'OCCUPIED' } });

  // --- Owner 1: maintenance requests (mixed statuses + costs) --------------
  let mntSeq = 0;
  const mntYear = today.getFullYear();
  async function maintenance(opts: {
    unit: { id: string };
    buildingId: string;
    tenant: { id: string; name: string };
    tenantPhone: string;
    leaseId: string;
    issueType: string;
    description: string;
    daysAgo: number;
    status: string;
    costBaisa?: number;
    costNotes?: string;
  }) {
    mntSeq += 1;
    const submittedAt = addDays(today, -opts.daysAgo);
    const completedAt =
      opts.status === 'completed' ? addDays(submittedAt, 3) : null;
    await db.maintenanceRequest.create({
      data: {
        ticketNumber: `MNT-${mntYear}-${String(mntSeq).padStart(6, '0')}`,
        source: 'public',
        ownerId: owner1.id,
        reporterName: opts.tenant.name,
        reporterPhoneRaw: opts.tenantPhone,
        reporterPhoneNormalized: opts.tenantPhone,
        buildingId: opts.buildingId,
        unitId: opts.unit.id,
        tenantId: opts.tenant.id,
        leaseId: opts.leaseId,
        issueType: opts.issueType,
        issueDescription: opts.description,
        preferredVisitTime: 'صباحاً بعد التاسعة',
        status: opts.status,
        photoUrls: '[]',
        costBaisa: opts.costBaisa ?? null,
        costNotes: opts.costNotes ?? null,
        submittedAt,
        scheduledAt: opts.status !== 'new' ? addDays(submittedAt, 1) : null,
        startedAt: ['in_progress', 'completed'].includes(opts.status) ? addDays(submittedAt, 2) : null,
        completedAt
      }
    });
    // Ensure the ticket counter stays ahead of the seeded numbers
    await db.counter.upsert({
      where: { key: `maintenance-ticket:${mntYear}` },
      create: { key: `maintenance-ticket:${mntYear}`, value: mntSeq },
      update: { value: mntSeq }
    });
  }

  await maintenance({
    unit: unitOf(safa, '101'), buildingId: safa.id, tenant: { id: tenantAt(0).id, name: tenantAt(0).name },
    tenantPhone: '+96892011001', leaseId: l1.id, issueType: 'PLUMBING',
    description: 'تسريب في صنبور المطبخ', daysAgo: 20, status: 'completed', costBaisa: 12_500, costNotes: 'السباك محمد — استبدال الصنبور'
  });
  await maintenance({
    unit: unitOf(safa, '202'), buildingId: safa.id, tenant: { id: tenantAt(3).id, name: tenantAt(3).name },
    tenantPhone: '+96892011004', leaseId: l4.id, issueType: 'AC',
    description: 'المكيف لا يبرّد', daysAgo: 12, status: 'completed', costBaisa: 35_000, costNotes: 'شركة التبريد — تعبئة غاز وصيانة'
  });
  await maintenance({
    unit: unitOf(lulua, '3'), buildingId: lulua.id, tenant: { id: tenantAt(6).id, name: tenantAt(6).name },
    tenantPhone: '+96892011007', leaseId: l7.id, issueType: 'ELECTRICAL',
    description: 'انقطاع الكهرباء في غرفة النوم', daysAgo: 8, status: 'in_progress'
  });
  await maintenance({
    unit: unitOf(safa, '201'), buildingId: safa.id, tenant: { id: tenantAt(2).id, name: tenantAt(2).name },
    tenantPhone: '+96892011003', leaseId: l3.id, issueType: 'STRUCTURAL',
    description: 'تشقق في جدار الصالة', daysAgo: 4, status: 'scheduled'
  });
  await maintenance({
    unit: unitOf(noor, 'S1'), buildingId: noor.id, tenant: { id: tenantAt(7).id, name: tenantAt(7).name },
    tenantPhone: '+96892011008', leaseId: l8.id, issueType: 'PEST',
    description: 'وجود حشرات في المخزن', daysAgo: 1, status: 'new'
  });

  // --- Owner 2 (GRACE): small dataset -------------------------------------
  const amal = await db.building.create({
    data: {
      ownerId: owner2.id,
      name: 'بناية الأمل',
      wilayat: 'بركاء',
      address: 'شارع الباطنة',
      floors: 2,
      type: 'RESIDENTIAL'
    }
  });
  const o2tenant = await db.tenant.create({
    data: {
      ownerId: owner2.id,
      fullName: 'حمد بن سيف الفارسي',
      phone: '+96893334455',
      nationality: 'عُماني',
      idNumber: '20406080'
    }
  });
  const o2units: { id: string; rent: number }[] = [];
  for (let i = 1; i <= 4; i++) {
    const u = await db.unit.create({
      data: {
        buildingId: amal.id,
        unitNumber: String(i),
        floor: i <= 2 ? '1' : '2',
        type: 'BR1',
        monthlyRentBaisa: 150_000,
        status: i === 1 ? 'OCCUPIED' : 'VACANT'
      }
    });
    o2units.push({ id: u.id, rent: 150_000 });
  }
  const o2lease = await db.lease.create({
    data: {
      ownerId: owner2.id,
      unitId: o2units[0]!.id,
      tenantId: o2tenant.id,
      startDate: addMonths(today, -2),
      endDate: addMonths(today, 10),
      monthlyRentBaisa: 150_000,
      rentDueDay: 1,
      status: 'ACTIVE'
    }
  });
  await db.payment.create({
    data: {
      ownerId: owner2.id,
      leaseId: o2lease.id,
      amountBaisa: 150_000,
      ...period(addMonths(today, -1)),
      paidAt: addMonths(today, -1),
      method: 'CASH',
      status: 'PAID'
    }
  });

  // --- Sample notifications ------------------------------------------------
  await db.notification.create({
    data: {
      userId: owner1User.id,
      type: 'RENT_LATE',
      // Same key the lazy generator would use, so no duplicate appears
      dedupeKey: `RENT_LATE:${l2.id}:${today.getFullYear()}-${today.getMonth() + 1}`,
      params: JSON.stringify({
        unit: '102',
        building: 'بناية الصفا',
        tenant: tenantAt(1).name,
        amountBaisa: unitOf(safa, '102').rent,
        daysLate: 15
      })
    }
  });
  await db.notification.create({
    data: {
      userId: owner1User.id,
      type: 'LEASE_EXPIRING',
      dedupeKey: `LEASE_EXPIRING:${l6.id}`,
      params: JSON.stringify({
        unit: '2',
        building: 'بناية اللؤلؤة',
        tenant: tenantAt(5).name,
        amountBaisa: unitOf(lulua, '2').rent,
        date: addDays(today, 40).toISOString().slice(0, 10)
      })
    }
  });
  await db.notification.create({
    data: {
      userId: owner2User.id,
      type: 'SUBSCRIPTION_EXPIRING',
      dedupeKey: `seed:SUB_EXP:${owner2.id}`,
      params: JSON.stringify({ date: addDays(today, -2).toISOString().slice(0, 10), days: 0 }),
      readAt: addDays(today, -3)
    }
  });

  await db.auditLog.create({
    data: {
      actorUserId: admin.id,
      action: 'SEED_COMPLETED',
      targetType: 'System',
      targetId: 'seed',
      meta: JSON.stringify({ at: today.toISOString() })
    }
  });

  console.log('');
  console.log('==============================================================');
  console.log('  Seed complete. Demo credentials:');
  console.log('--------------------------------------------------------------');
  console.log(`  PLATFORM ADMIN   admin@amlaki.om   /  ${ADMIN_PASSWORD}`);
  console.log(`  OWNER (Active)   salim@example.om  /  ${OWNER_PASSWORD}`);
  console.log(`  OWNER (Grace)    muna@example.om   /  ${OWNER_PASSWORD}`);
  console.log('==============================================================');
  console.log('');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
