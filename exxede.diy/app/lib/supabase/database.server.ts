import { createServerClient } from '@supabase/auth-helpers-remix';

export const createInvitation = async ({
  projectId,
  toEmail,
  fromUserId,
}: {
  projectId: string;
  toEmail: string;
  fromUserId: string;
}) => {
  const supabase = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {});
  const { data, error } = await supabase
    .from('invitations')
    .insert([{ project_id: projectId, to_email: toEmail, from_user_id: fromUserId }])
    .select();

  if (error) {
    console.error('Error creating invitation:', error);
    return null;
  }

  return data ? data[0] : null;
};

export const isProjectOwner = async (projectId: string, userId: string): Promise<boolean> => {
  const supabase = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {});
  const { data, error } = await supabase
    .from('projects') // Assuming a 'projects' table exists with an 'owner_id' column
    .select('id')
    .eq('id', projectId)
    .eq('owner_id', userId)
    .single();

  if (error) {
    console.error('Error checking project ownership:', error);
    return false;
  }

  return !!data;
};
