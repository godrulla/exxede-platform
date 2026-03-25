import { createServerClient } from '@supabase/auth-helpers-remix';

export const protect = async (request: Request) => {
  const response = new Response();
  const supabase = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { request, response });
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return session;
};
