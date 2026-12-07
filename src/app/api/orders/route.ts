import { handler, json, requireUser } from '@/lib/http';
import { listOrdersForUser } from '@/lib/queries';

export const GET = handler(async () => {
  const user = await requireUser();
  return json({ orders: await listOrdersForUser(user.id) });
});
