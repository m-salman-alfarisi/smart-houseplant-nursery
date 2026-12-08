import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { fetchBlynkTelemetry } from "@/lib/blynk";

export async function GET(
  _request: Request,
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

  // Ambil data real-time dari Blynk Cloud via Server-Side Proxy
  const telemetry = await fetchBlynkTelemetry(device.blynk_auth_token, device.blynk_server);

  // Simpan snapshot ke sensor_logs (throttle: minimal jeda 15 detik agar DB rapi)
  if (!telemetry.error) {
    const { data: latestLogs } = await supabase
      .from("sensor_logs")
      .select("recorded_at, tank_ok")
      .eq("device_id", id)
      .order("recorded_at", { ascending: false })
      .limit(1);

    const lastLog = latestLogs?.[0];
    const lastTs = lastLog ? new Date(lastLog.recorded_at).getTime() : 0;
    const elapsedMs = Date.now() - lastTs;

    if (elapsedMs >= 15000 || (lastLog && lastLog.tank_ok !== telemetry.tankOk)) {
      await supabase.from("sensor_logs").insert({
        device_id: id,
        temperature: telemetry.temperature,
        humidity: telemetry.humidity,
        soil_moisture: telemetry.soilMoisture,
        lux: telemetry.lux,
        tank_ok: telemetry.tankOk,
        pump_on: telemetry.pumpOn,
        fan_on: telemetry.fanOn,
        lamp_on: telemetry.lampOn,
      });
    }

    // Catat alarm darurat saat transisi tangki air menjadi habis
    if (!telemetry.tankOk && (!lastLog || lastLog.tank_ok === true)) {
      await supabase.from("alert_logs").insert({
        device_id: id,
        severity: "critical",
        message: `DARURAT: Air tangki pada "${device.name}" habis! Pompa dikunci mati (Dry-Run Protection).`,
      });
    }
  }

  // Ambil 24 titik histori terakhir untuk grafik
  const { data: historyRows } = await supabase
    .from("sensor_logs")
    .select("*")
    .eq("device_id", id)
    .order("recorded_at", { ascending: false })
    .limit(24);

  const history = (historyRows ?? []).reverse().map((row) => {
    const dt = new Date(row.recorded_at);
    return {
      id: row.id,
      timeLabel: dt.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      recordedAt: row.recorded_at,
      temperature: Number(row.temperature ?? 0),
      humidity: Number(row.humidity ?? 0),
      soilMoisture: Number(row.soil_moisture ?? 55),
      lux: Number(row.lux ?? 0),
      tankOk: Boolean(row.tank_ok),
      pumpOn: Boolean(row.pump_on),
      fanOn: Boolean(row.fan_on),
      lampOn: Boolean(row.lamp_on),
    };
  });

  // Ambil 20 log alarm/aktivitas terakhir
  const { data: alertRows } = await supabase
    .from("alert_logs")
    .select("*")
    .eq("device_id", id)
    .order("created_at", { ascending: false })
    .limit(20);

  const alerts = (alertRows ?? []).map((row) => ({
    id: row.id,
    severity: row.severity,
    message: row.message,
    createdAt: row.created_at,
  }));

  return NextResponse.json({ telemetry, history, alerts });
}
