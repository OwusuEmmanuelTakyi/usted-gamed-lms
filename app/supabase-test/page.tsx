import { createClient } from "@/src/lib/supabase/server";

// This Server Component checks that Supabase can be reached.
export default async function SupabaseTestPage() {
  const supabase = await createClient();
  const { error } = await supabase.auth.getSession();

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      {error ? (
        <p className="rounded-lg bg-red-100 px-6 py-4 font-medium text-red-800">
          Supabase connection error: {error.message}
        </p>
      ) : (
        <p className="rounded-lg bg-green-100 px-6 py-4 font-medium text-green-800">
          Connected to Supabase
        </p>
      )}
    </main>
  );
}
