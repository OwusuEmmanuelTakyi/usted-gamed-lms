import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/src/lib/supabase/server";

function getSafeNextPath(next: string | null): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return "/dashboard";
  }

  return next;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    redirect("/login");
  }

  const nextPath = getSafeNextPath(request.nextUrl.searchParams.get("next"));

  redirect(nextPath);
}
