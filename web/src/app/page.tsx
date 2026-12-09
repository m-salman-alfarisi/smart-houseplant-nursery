import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  const params = await searchParams;

  // Fallback jika OAuth / email redirect masuk ke root (/?code=...) alih-alih /auth/callback
  if (params.code) {
    const next = params.next ? `&next=${encodeURIComponent(params.next)}` : "&next=/dashboard";
    redirect(`/auth/callback?code=${encodeURIComponent(params.code)}${next}`);
  }

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/dashboard");
    }
  }
  redirect("/login");
}
