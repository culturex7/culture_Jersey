import { handler, json, parseBody, requireUser } from '@/lib/http';
import { checkoutSchema } from '@/lib/validation';
import { placeOrder } from '@/lib/checkout';

/** Creates the order from the server-side cart, then runs the simulated payment (success or failure). */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const data = await parseBody(req, checkoutSchema);
  const outcome = await placeOrder(user, {
    ...data, couponCode: data.couponCode || undefined
  });
  return json(outcome, outcome.ok ? 201 : 402); // 402 Payment Required = simulated payment declined
});
