import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

let authClient: SupabaseClient | null = null;

export function getAuthClient() {
  if (authClient) return authClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  authClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "newsbloom-isolated-auth",
      flowType: "implicit",
    },
  });

  return authClient;
}
