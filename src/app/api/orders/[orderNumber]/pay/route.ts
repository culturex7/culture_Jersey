import { handler, json, parseBody, requireUser } from '@/lib/http';
import { payRetrySchema } from '@/lib/validation';
import { retryPayment } from '@/lib/checkout';

export const POST = handler(async (req: Request, ctx: { params: Promise<{ orderNumber: string }> }) => {
  const user = await requireUser();
  const { orderNumber } = await ctx.params;
  const { payment } = await parseBody(req, payRetrySchema);
  const outcome = await retryPayment(user, orderNumber, payment);
  return json(outcome, outcome.ok ? 200 : 402);
});
