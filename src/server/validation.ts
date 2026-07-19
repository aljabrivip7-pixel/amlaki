// Zod schemas for every form / server action input. Error messages are
// translation keys rendered by the UI.

import { z } from 'zod';
import {
  BUILDING_TYPES,
  LOCALES,
  PAYMENT_METHODS,
  UNIT_TYPES
} from '@/lib/enums';
import { parseOMRToBaisa } from '@/lib/money';
import { normalizePhone } from '@/lib/phone';

// --- primitives -----------------------------------------------------------

export const zRequired = z.string({ required_error: 'v.required' }).trim().min(1, 'v.required');

const zOptionalText = z
  .string()
  .trim()
  .max(2000, 'v.tooLong')
  .optional()
  .transform((s) => (s === '' ? undefined : s));

export const zEmail = zRequired.pipe(z.string().email('v.email').max(190, 'v.tooLong')).transform((s) => s.toLowerCase());

export const zPassword = z.string({ required_error: 'v.required' }).min(8, 'v.passwordMin');

export const zPhone = zRequired.transform((s, ctx) => {
  const normalized = normalizePhone(s);
  if (!normalized) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.phone' });
    return z.NEVER;
  }
  return normalized;
});

export const zOptionalPhone = z
  .string()
  .trim()
  .optional()
  .transform((s, ctx) => {
    if (!s) return undefined;
    const normalized = normalizePhone(s);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.phone' });
      return z.NEVER;
    }
    return normalized;
  });

/** Money input in OMR ("245.500") -> integer baisa. */
export const zMoney = zRequired.transform((s, ctx) => {
  const baisa = parseOMRToBaisa(s);
  if (baisa === null || baisa < 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.money' });
    return z.NEVER;
  }
  return baisa;
});

export const zOptionalMoney = z
  .string()
  .trim()
  .optional()
  .transform((s, ctx) => {
    if (!s) return undefined;
    const baisa = parseOMRToBaisa(s);
    if (baisa === null || baisa < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.money' });
      return z.NEVER;
    }
    return baisa;
  });

export const zDate = zRequired.transform((s, ctx) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.date' });
    return z.NEVER;
  }
  const d = new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.getTime())) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.date' });
    return z.NEVER;
  }
  return d;
});

export const zOptionalDate = z
  .string()
  .trim()
  .optional()
  .transform((s, ctx) => {
    if (!s) return undefined;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.date' });
      return z.NEVER;
    }
    const d = new Date(`${s}T00:00:00`);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.date' });
      return z.NEVER;
    }
    return d;
  });

const zId = z.string().trim().min(1, 'v.required').max(64, 'v.required');

// --- auth -----------------------------------------------------------------

export const signupSchema = z
  .object({
    name: zRequired.pipe(z.string().max(120, 'v.tooLong')),
    email: zEmail,
    phone: zPhone,
    password: zPassword,
    confirmPassword: z.string(),
    locale: z.enum(LOCALES).default('ar'),
    // Honeypot — must stay empty (bots fill every field)
    website: z.string().max(0, 'v.required').optional().or(z.literal(''))
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'v.passwordMatch'
  });

export const loginSchema = z.object({
  email: zEmail,
  password: z.string().min(1, 'v.required')
});

export const forgotPasswordSchema = z.object({ email: zEmail });

export const resetPasswordSchema = z
  .object({
    token: zId,
    password: zPassword,
    confirmPassword: z.string()
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'v.passwordMatch'
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'v.required'),
    password: zPassword,
    confirmPassword: z.string()
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'v.passwordMatch'
  });

export const profileSchema = z.object({
  name: zRequired.pipe(z.string().max(120, 'v.tooLong')),
  phone: zPhone
});

// --- owner domain ---------------------------------------------------------

export const buildingSchema = z.object({
  name: zRequired.pipe(z.string().max(120, 'v.tooLong')),
  wilayat: zRequired.pipe(z.string().max(120, 'v.tooLong')),
  address: zOptionalText,
  floors: z
    .string()
    .trim()
    .optional()
    .transform((s, ctx) => {
      if (!s) return undefined;
      const n = parseInt(s, 10);
      if (!Number.isInteger(n) || n < 1 || n > 200) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.number' });
        return z.NEVER;
      }
      return n;
    }),
  type: z.enum(BUILDING_TYPES),
  notes: zOptionalText
});

export const unitSchema = z.object({
  buildingId: zId,
  unitNumber: zRequired.pipe(z.string().max(30, 'v.tooLong')),
  floor: z.string().trim().max(30, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
  type: z.enum(UNIT_TYPES),
  monthlyRent: zMoney,
  electricityAccountNo: z.string().trim().max(60, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
  waterAccountNo: z.string().trim().max(60, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
  notes: zOptionalText
});

export const tenantSchema = z.object({
  fullName: zRequired.pipe(z.string().max(120, 'v.tooLong')),
  phone: zPhone,
  nationality: z.string().trim().max(60, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
  idNumber: z.string().trim().max(60, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
  email: z
    .string()
    .trim()
    .optional()
    .transform((s, ctx) => {
      if (!s) return undefined;
      const parsed = z.string().email('v.email').safeParse(s);
      if (!parsed.success) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.email' });
        return z.NEVER;
      }
      return parsed.data.toLowerCase();
    }),
  notes: zOptionalText
});

export const leaseSchema = z
  .object({
    unitId: zId,
    tenantId: zId,
    startDate: zDate,
    endDate: zDate,
    monthlyRent: zMoney,
    rentDueDay: zRequired.transform((s, ctx) => {
      const n = parseInt(s, 10);
      if (!Number.isInteger(n) || n < 1 || n > 28) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.dueDay' });
        return z.NEVER;
      }
      return n;
    }),
    securityDeposit: zOptionalMoney,
    muniRegistered: z.coerce.boolean().default(false),
    muniRegistrationNo: z.string().trim().max(60, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
    muniRegistrationDate: zOptionalDate,
    muniFee: zOptionalMoney,
    notes: zOptionalText
  })
  .refine((d) => d.endDate > d.startDate, { path: ['endDate'], message: 'v.endAfterStart' });

export const paymentSchema = z
  .object({
    leaseId: zId,
    amount: zMoney,
    periodYear: zRequired.transform((s, ctx) => {
      const n = parseInt(s, 10);
      if (!Number.isInteger(n) || n < 2000 || n > 2100) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.number' });
        return z.NEVER;
      }
      return n;
    }),
    periodMonth: zRequired.transform((s, ctx) => {
      const n = parseInt(s, 10);
      if (!Number.isInteger(n) || n < 1 || n > 12) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.number' });
        return z.NEVER;
      }
      return n;
    }),
    paidAt: zDate,
    method: z.enum(PAYMENT_METHODS),
    reference: z.string().trim().max(80, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
    chequeBank: z.string().trim().max(80, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
    chequeNumber: z.string().trim().max(40, 'v.tooLong').optional().transform((s) => (s === '' ? undefined : s)),
    chequeDate: zOptionalDate,
    notes: zOptionalText
  })
  .superRefine((d, ctx) => {
    if (d.method === 'CHEQUE') {
      if (!d.chequeNumber)
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['chequeNumber'], message: 'v.required' });
      if (!d.chequeDate)
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['chequeDate'], message: 'v.required' });
    }
  });

// --- admin ----------------------------------------------------------------

export const adminCreateOwnerSchema = z.object({
  name: zRequired.pipe(z.string().max(120, 'v.tooLong')),
  email: zEmail,
  phone: zPhone,
  planId: zId,
  endDate: zDate
});

export const adminUpdateOwnerSchema = z.object({
  ownerUserId: zId,
  name: zRequired.pipe(z.string().max(120, 'v.tooLong')),
  phone: zPhone
});

export const adminRenewSchema = z.object({
  ownerId: zId,
  planId: zId,
  endDate: zDate
});

export const planSchema = z.object({
  code: zRequired.pipe(z.string().max(30, 'v.tooLong')).transform((s) => s.toUpperCase()),
  nameAr: zRequired.pipe(z.string().max(80, 'v.tooLong')),
  nameEn: zRequired.pipe(z.string().max(80, 'v.tooLong')),
  monthlyPrice: zMoney,
  maxBuildings: z
    .string()
    .trim()
    .optional()
    .transform((s, ctx) => {
      if (!s) return null;
      const n = parseInt(s, 10);
      if (!Number.isInteger(n) || n < 1) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.number' });
        return z.NEVER;
      }
      return n;
    }),
  maxUnits: z
    .string()
    .trim()
    .optional()
    .transform((s, ctx) => {
      if (!s) return null;
      const n = parseInt(s, 10);
      if (!Number.isInteger(n) || n < 1) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.number' });
        return z.NEVER;
      }
      return n;
    }),
  active: z.coerce.boolean().default(true)
});

// --- helpers --------------------------------------------------------------

export type FieldErrors = Record<string, string>;

/** First error message (a translation key) per field. */
export function flattenFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form';
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
