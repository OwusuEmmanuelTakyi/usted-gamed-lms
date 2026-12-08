import { createBrowserClient } from "@supabase/ssr";

// This client is for Supabase requests made in the browser.
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase URL and anonymous key must be set in the environment.");
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
