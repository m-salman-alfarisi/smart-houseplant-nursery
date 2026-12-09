import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth-helpers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/dashboard");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=supabase_unconfigured`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const separator = next.includes("?") ? "&" : "?";
      const hasNotice =
        next.includes("verified=") || next.includes("welcome=") || next.includes("reset=");
      const target =
        next.startsWith("/dashboard") && !hasNotice
          ? `${origin}${next}${separator}welcome=1`
          : `${origin}${next}`;
      return NextResponse.redirect(target);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link_invalid`);
}
