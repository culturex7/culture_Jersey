import { handler, json, currentUserOrNull } from '@/lib/http';

export const GET = handler(async () => {
  const user = await currentUserOrNull();
  return json({ user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null });
});
