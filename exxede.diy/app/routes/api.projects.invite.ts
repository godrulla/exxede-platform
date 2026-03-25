import { json, type ActionFunctionArgs } from '@remix-run/cloudflare';
import { protect } from '~/lib/supabase/auth.server';
import { sendInvitationEmail } from '~/lib/email/send';
import { createInvitation, isProjectOwner } from '~/lib/supabase/database.server';

export const action = async ({ request }: ActionFunctionArgs) => {
  const session = await protect(request);

  if (!session) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { projectId, toEmail } = await request.json();

  if (!projectId || !toEmail) {
    return json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Critical business logic check: Ensure the inviting user owns the project
  const ownerId = session.user.id;
  const isOwner = await isProjectOwner(projectId, ownerId);

  if (!isOwner) {
    return json({ error: 'Forbidden: You do not have permission to invite members to this project.' }, { status: 403 });
  }

  const invitation = await createInvitation({
    projectId,
    toEmail,
    fromUserId: ownerId,
  });

  if (!invitation) {
    return json({ error: 'Failed to create invitation' }, { status: 500 });
  }

  await sendInvitationEmail({
    to: toEmail,
    invitationId: invitation.id,
  });

  return json({ success: true });
};
