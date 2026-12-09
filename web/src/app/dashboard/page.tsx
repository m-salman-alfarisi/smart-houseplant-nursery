import { redirect } from "next/navigation";
import { NurseryDashboardClient } from "@/components/NurseryDashboardClient";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; welcome?: string; verified?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const requestedDemo = params.demo === "1";
  const supabaseReady = isSupabaseConfigured();

  const initialNotice =
    params.verified === "1"
      ? "Akun & email berhasil diverifikasi! Selamat datang di Smart Houseplant Nursery."
      : params.reset === "1"
      ? "Password baru berhasil disimpan! Anda sudah masuk ke dashboard."
      : params.welcome === "1"
      ? "Berhasil masuk! Selamat datang kembali di Smart Houseplant Nursery."
      : null;

  if (requestedDemo) {
    return (
      <NurseryDashboardClient
        initialDemoMode={true}
        userEmail={null}
        supabaseReady={supabaseReady}
        initialNotice="Mode Demo aktif — silakan uji sensor, preset tanaman, dan kontrol aktuator."
      />
    );
  }

  if (!supabaseReady) {
    return (
      <NurseryDashboardClient
        initialDemoMode={true}
        userEmail={null}
        supabaseReady={false}
        initialNotice="Mode Demo aktif (Supabase belum dikonfigurasi)."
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
      initialNotice={initialNotice}
    />
  );
}
