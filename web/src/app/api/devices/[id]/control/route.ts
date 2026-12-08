import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { fetchBlynkTelemetry, updateBlynkPin } from "@/lib/blynk";

const TARGET_TO_PIN: Record<string, { pin: string; label: string }> = {
  pump: { pin: "v5", label: "Pompa Mist" },
  fan: { pin: "v8", label: "Kipas DC" },
  lamp: { pin: "v9", label: "Lampu Tanam" },
  test_rtc: { pin: "v10", label: "Uji Jadwal 30 Detik" },
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: device, error: deviceErr } = await supabase
    .from("devices")
    .select("*")
    .eq("id", id)
    .single();

  if (deviceErr || !device) {
    return NextResponse.json({ error: "Perangkat tidak ditemukan." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const target = String(body?.target || "");
  const mapping = TARGET_TO_PIN[target];

  if (!mapping) {
    return NextResponse.json({ error: "Target kontrol tidak dikenali." }, { status: 400 });
  }

  const desiredValue = target === "test_rtc" ? 1 : body?.value ? 1 : 0;

  // Fail-Safe Server-Side: Tolak menyalakan pompa / uji jadwal jika air tangki habis
  if ((target === "pump" && desiredValue === 1) || target === "test_rtc") {
    const current = await fetchBlynkTelemetry(device.blynk_auth_token, device.blynk_server);
    if (!current.tankOk) {
      await supabase.from("alert_logs").insert({
        device_id: id,
        severity: "warning",
        message: `Perintah "${mapping.label}" ditolak oleh server: Air tangki sedang HABIS (Dry-Run Protection).`,
      });
      return NextResponse.json(
        { error: "Air tangki habis! Pompa dikunci mati oleh Dry-Run Protection." },
        { status: 409 }
      );
    }
  }

  const ok = await updateBlynkPin(
    device.blynk_auth_token,
    mapping.pin,
    desiredValue,
    device.blynk_server
  );

  if (!ok) {
    return NextResponse.json(
      { error: "Gagal mengirim perintah ke Blynk Cloud." },
      { status: 502 }
    );
  }

  await supabase.from("alert_logs").insert({
    device_id: id,
    severity: "info",
    message:
      target === "test_rtc"
        ? `Uji Jadwal Penyiraman 30 detik dipicu dari Dashboard Web.`
        : `Kontrol manual ${mapping.label} diubah ke ${desiredValue === 1 ? "ON" : "AUTO/OFF"}.`,
  });

  return NextResponse.json({ ok: true, target, pin: mapping.pin, value: desiredValue });
}
