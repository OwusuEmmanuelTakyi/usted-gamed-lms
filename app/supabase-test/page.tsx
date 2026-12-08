import { createClient } from "@/src/lib/supabase/server";
import { Suspense } from "react";

// This Server Component checks that Supabase can be reached.
async function ConnectionStatus() {
  const supabase = await createClient();
  const { error } = await supabase.auth.getSession();

  return error ? (
    <p className="rounded-lg bg-red-100 px-6 py-4 font-medium text-red-800">
      Supabase connection error: {error.message}
    </p>
  ) : (
    <p className="rounded-lg bg-green-100 px-6 py-4 font-medium text-green-800">
      Connected to Supabase
    </p>
  );
}

export default function SupabaseTestPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <Suspense
        fallback={
          <p className="rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-600">
            Checking Supabase connection...
          </p>
        }
      >
        <ConnectionStatus />
      </Suspense>
    </main>
  );
}
