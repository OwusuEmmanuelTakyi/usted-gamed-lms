import "server-only";
import { createClient } from "@supabase/supabase-js";

// A Supabase client that uses the service-role key. It skips Row Level
// Security, so only call it from server code that has already checked the
// caller is an admin. Never import this file into a client component.
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
