import { z } from 'zod';
import { CONDITIONS, ERAS, ORDER_STATUSES, SIZES } from './types';

// NOTE: zod's .uuid() rejects our seed ids (version nibble 0), so we use a plain format check.
export const idSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Invalid id');
export const isId = (v: string) => idSchema.safeParse(v).success;

const clean = (max: number, min = 1) => z.string().trim().min(min, 'Required').max(max);

export const registerSchema = z.object({
  name: clean(100, 2),
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(255),
  password: z.string().min(8, 'At least 8 characters').max(72)
    .regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
  phone: z.string().trim().max(30).optional().or(z.literal(''))
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(1).max(72)
});

export const cartAddSchema = z.object({
  productId: idSchema,
  quantity: z.coerce.number().int().min(1).max(10).default(1)
});
export const cartSetSchema = z.object({
  productId: idSchema,
  quantity: z.coerce.number().int().min(0).max(10)
});

const phone = z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, 'Enter a valid phone number');

export const paymentSchema = z.object({
  paymentMethod: z.enum(['CARD', 'ECOCASH', 'TRANSFER']),
  cardNumber: z.string().optional(),
  cardExpiry: z.string().optional(),
  cardCvv: z.string().optional(),
  ecocashNumber: z.string().optional(),
  forceOutcome: z.enum(['SUCCESS', 'FAILURE']).optional()
}).superRefine((v, ctx) => {
  if (v.paymentMethod === 'CARD') {
    const digits = (v.cardNumber ?? '').replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19)
      ctx.addIssue({ code: 'custom', path: ['cardNumber'], message: 'Enter a 13-19 digit card number' });
    const m = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec((v.cardExpiry ?? '').trim());
    if (!m) ctx.addIssue({ code: 'custom', path: ['cardExpiry'], message: 'Use MM/YY' });
    else {
      const exp = new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59, 59);
      if (exp < new Date()) ctx.addIssue({ code: 'custom', path: ['cardExpiry'], message: 'Card has expired' });
    }
    if (!/^\d{3,4}$/.test((v.cardCvv ?? '').trim()))
      ctx.addIssue({ code: 'custom', path: ['cardCvv'], message: 'CVV must be 3-4 digits' });
  }
  if (v.paymentMethod === 'ECOCASH' && !/^(\+?263|0)7[1-9]\d{7}$/.test((v.ecocashNumber ?? '').replace(/\s/g, '')))
    ctx.addIssue({ code: 'custom', path: ['ecocashNumber'], message: 'Enter a valid Zimbabwe mobile (e.g. 0771234567)' });
});

export const checkoutSchema = z.object({
  customerName: clean(100, 2),
  customerEmail: z.string().trim().toLowerCase().email().max(255),
  customerPhone: phone,
  street: clean(200, 5),
  city: clean(100, 2),
  country: clean(100, 2),
  postalCode: clean(20, 2),
  shippingMethod: z.enum(['standard', 'express']),
  couponCode: z.string().trim().max(30).optional().or(z.literal('')),
  payment: paymentSchema
});

const imageUrl = z.string().trim().max(500).refine(
  v => /^\/images\/[\w./-]+$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v),
  'Use a /images/... path or an https:// URL'
);

export const productSchema = z.object({
  name: clean(255, 3),
  team: clean(120, 2),
  categoryId: idSchema,
  era: z.enum(ERAS),
  year: z.coerce.number().int().min(1970).max(2010),
  size: z.enum(SIZES),
  condition: z.enum(CONDITIONS),
  price: z.coerce.number().min(0).max(100000),
  originalPrice: z.preprocess(v => (v === '' || v === null || v === undefined ? null : v),
    z.coerce.number().min(0).max(100000).nullable()),
  stock: z.coerce.number().int().min(0).max(10000),
  description: clean(2000, 10),
  image: imageUrl,
  featured: z.coerce.boolean().default(false),
  isGrail: z.coerce.boolean().default(false),
  playerTribute: z.preprocess(v => (v === '' ? null : v), clean(100).nullable().optional())
});

export const categorySchema = z.object({
  name: clean(80, 2),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lowercase letters, numbers and hyphens only').max(80),
  description: z.string().trim().max(500).default(''),
  highlightEra: z.string().trim().max(50).default('')
});

export const orderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES as [string, ...string[]]) });

export const payRetrySchema = z.object({ payment: paymentSchema });

/** Flatten zod errors into { field: message } for forms. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
