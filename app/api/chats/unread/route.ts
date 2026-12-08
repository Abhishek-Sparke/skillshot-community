import { requirePrincipal } from '../../../../lib/authz';
import { getUnreadChatCount, updateLastSeen } from '../../../../lib/chat';

export async function GET() {
  const auth = await requirePrincipal();
  if ('error' in auth) return auth.error;

  const [, unread] = await Promise.all([
    updateLastSeen(auth.principal.id),
    getUnreadChatCount(auth.principal.id),
  ]);
  return Response.json({ unread }, { headers: { 'Cache-Control': 'private, no-store' } });
}
