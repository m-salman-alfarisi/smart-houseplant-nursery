import { redirect } from "next/navigation";
import { NurseryDashboardClient } from "@/components/NurseryDashboardClient";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const params = await searchParams;
  const requestedDemo = params.demo === "1";
  const supabaseReady = isSupabaseConfigured();

  if (requestedDemo) {
    return (
      <NurseryDashboardClient
        initialDemoMode={true}
        userEmail={null}
        supabaseReady={supabaseReady}
      />
    );
  }

  if (!supabaseReady) {
    return (
      <NurseryDashboardClient
        initialDemoMode={true}
        userEmail={null}
        supabaseReady={false}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <NurseryDashboardClient
      initialDemoMode={false}
      userEmail={user.email ?? null}
      supabaseReady={true}
    />
  );
}
