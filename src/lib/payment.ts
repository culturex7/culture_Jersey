import { randomUUID } from 'node:crypto';

/**
 * PAYMENT SIMULATION (no real money, no real card data).
 * The card number is only inspected in memory to decide an outcome - only the last 4 digits are ever stored.
 *
 *  Card ...4242 -> SUCCESS      Card ...9999 -> DECLINED (E-402 insufficient funds)
 *  Card ...0002 -> DECLINED (3-D Secure failed)    Card ...0504 -> TIMEOUT (gateway 504)
 *  EcoCash number ending 000 -> DECLINED (PIN expired)   Any other valid input -> SUCCESS
 *  Marking aid: when PAYMENT_SANDBOX=true the form may force SUCCESS / FAILURE explicitly.
 */
export interface PaymentInput {
  paymentMethod: 'CARD' | 'ECOCASH' | 'TRANSFER';
  cardNumber?: string; ecocashNumber?: string; forceOutcome?: 'SUCCESS' | 'FAILURE';
}
export interface PaymentResult {
  status: 'SUCCESS' | 'DECLINED' | 'TIMEOUT';
  methodLabel: string; last4: string | null; transactionId: string | null; reason: string | null;
}

export function simulatePayment(input: PaymentInput, sandboxEnabled: boolean): PaymentResult {
  const digits = (input.cardNumber ?? '').replace(/\D/g, '');
  const eco = (input.ecocashNumber ?? '').replace(/\s/g, '');
  const methodLabel =
    input.paymentMethod === 'CARD' ? 'Visa / Mastercard (Test Gateway)'
    : input.paymentMethod === 'ECOCASH' ? 'EcoCash Mobile Money'
    : 'Bank Transfer (Simulated)';
  const last4 = input.paymentMethod === 'CARD' ? digits.slice(-4) : null;
  const ok = (): PaymentResult => ({
    status: 'SUCCESS', methodLabel, last4, reason: null,
    transactionId: `TXN-${input.paymentMethod === 'CARD' ? 'CARD' : input.paymentMethod === 'ECOCASH' ? 'ECO' : 'BANK'}-${randomUUID().slice(0, 8).toUpperCase()}`
  });
  const fail = (status: 'DECLINED' | 'TIMEOUT', reason: string): PaymentResult =>
    ({ status, methodLabel, last4, transactionId: null, reason });

  if (sandboxEnabled && input.forceOutcome === 'SUCCESS') return ok();
  if (sandboxEnabled && input.forceOutcome === 'FAILURE') return fail('DECLINED', 'Card Declined: Insufficient Funds (Code: E-402_DECLINED)');

  if (input.paymentMethod === 'CARD') {
    if (digits.endsWith('9999')) return fail('DECLINED', 'Card Declined: Insufficient Funds (Code: E-402_DECLINED)');
    if (digits.endsWith('0002')) return fail('DECLINED', 'Card Declined: 3D Secure Authorization Failed');
    if (digits.endsWith('0504')) return fail('TIMEOUT', 'Payment Gateway Timeout: Bank Gateway Unreachable (504)');
  }
  if (input.paymentMethod === 'ECOCASH' && eco.endsWith('000'))
    return fail('DECLINED', 'EcoCash Transaction Cancelled by User (USSD PIN Expired)');
  return ok();
}
