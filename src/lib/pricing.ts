// Pure pricing rules - shared by the cart UI (preview) and the server (authoritative calculation).
export type ShippingMethod = 'standard' | 'express';

export const FREE_SHIPPING_THRESHOLD = 150;
export const COUPONS: Record<string, string> = {
  VINTAGE10: '10% Vintage Collector discount',
  CUT2026: '$15 CUT student discount'
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function shippingFor(subtotal: number, method: ShippingMethod) {
  if (method === 'express') return 25;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 10;
}

export function discountFor(subtotal: number, coupon?: string | null) {
  const code = (coupon ?? '').trim().toUpperCase();
  if (code === 'VINTAGE10') return round2(subtotal * 0.1);
  if (code === 'CUT2026') return Math.min(15, subtotal);
  return 0;
}

export function isValidCoupon(coupon?: string | null) {
  return !!coupon && (coupon.trim().toUpperCase() in COUPONS);
}

export function computeTotals(subtotal: number, method: ShippingMethod, coupon?: string | null) {
  const shippingFee = shippingFor(subtotal, method);
  const discount = discountFor(subtotal, coupon);
  return { subtotal: round2(subtotal), shippingFee, discount, total: round2(Math.max(0, subtotal + shippingFee - discount)) };
}
