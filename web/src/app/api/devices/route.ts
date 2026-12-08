import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { maskBlynkToken, syncPlantThresholdsToBlynk } from "@/lib/blynk";
import { getPresetById } from "@/lib/plant-presets";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const sanitized = (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    location: row.location ?? "Rak Indoor",
    plant_preset_id: row.plant_preset_id,
    plant_name: row.plant_name,
    blynk_token_masked: maskBlynkToken(row.blynk_auth_token),
    blynk_server: row.blynk_server,
    rh_low_on: Number(row.rh_low_on),
    rh_high_off: Number(row.rh_high_off),
    temp_high_on: Number(row.temp_high_on),
    lux_dark_threshold: Number(row.lux_dark_threshold),
    lux_bright_warning: Number(row.lux_bright_warning),
    soil_dry_on: Number(row.soil_dry_on ?? 45),
    soil_wet_off: Number(row.soil_wet_off ?? 70),
    created_at: row.created_at,
  }));

  return NextResponse.json({ devices: sanitized });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !body.name || !body.blynk_auth_token) {
    return NextResponse.json(
      { error: "Nama perangkat dan Blynk Auth Token wajib diisi." },
      { status: 400 }
    );
  }

  const preset = getPresetById(body.plant_preset_id || "orchid-phalaenopsis");
  const rhLowOn = Number(body.rh_low_on ?? preset.rhLowOn);
  const rhHighOff = Number(body.rh_high_off ?? preset.rhHighOff);
  const tempHighOn = Number(body.temp_high_on ?? preset.tempHighOn);
  const luxDarkThreshold = Number(body.lux_dark_threshold ?? preset.luxDarkThreshold);
  const luxBrightWarning = Number(body.lux_bright_warning ?? preset.luxBrightWarning);
  const soilDryOn = Number(body.soil_dry_on ?? preset.soilDryOn);
  const soilWetOff = Number(body.soil_wet_off ?? preset.soilWetOff);
  const blynkServer = String(body.blynk_server || "blynk.cloud").trim();
  const blynkToken = String(body.blynk_auth_token).trim();

  const { data, error } = await supabase
    .from("devices")
    .insert({
      user_id: user.id,
      name: String(body.name).trim(),
      location: String(body.location || "Rak Indoor").trim(),
      plant_preset_id: preset.id,
      plant_name: String(body.plant_name || preset.name).trim(),
      blynk_auth_token: blynkToken,
      blynk_server: blynkServer,
      rh_low_on: rhLowOn,
      rh_high_off: rhHighOff,
      temp_high_on: tempHighOn,
      lux_dark_threshold: luxDarkThreshold,
      lux_bright_warning: luxBrightWarning,
      soil_dry_on: soilDryOn,
      soil_wet_off: soilWetOff,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Gagal menambah perangkat." }, { status: 500 });
  }

  // Sinkronkan threshold preset tanaman awal ke Blynk Cloud (V11-V14, V16-V17)
  const synced = await syncPlantThresholdsToBlynk(
    blynkToken,
    { rhLowOn, rhHighOff, tempHighOn, luxDarkThreshold, soilDryOn, soilWetOff },
    blynkServer
  );

  await supabase.from("alert_logs").insert({
    device_id: data.id,
    severity: "info",
    message: `Perangkat "${data.name}" ditambahkan dengan profil ${data.plant_name}.${
      synced ? " Threshold tersinkronisasi ke Blynk/ESP32." : ""
    }`,
  });

  return NextResponse.json(
    {
      device: {
        id: data.id,
        name: data.name,
        location: data.location,
        plant_preset_id: data.plant_preset_id,
        plant_name: data.plant_name,
        blynk_token_masked: maskBlynkToken(data.blynk_auth_token),
        blynk_server: data.blynk_server,
        rh_low_on: Number(data.rh_low_on),
        rh_high_off: Number(data.rh_high_off),
        temp_high_on: Number(data.temp_high_on),
        lux_dark_threshold: Number(data.lux_dark_threshold),
        lux_bright_warning: Number(data.lux_bright_warning),
        soil_dry_on: Number(data.soil_dry_on ?? 45),
        soil_wet_off: Number(data.soil_wet_off ?? 70),
        created_at: data.created_at,
      },
      synced,
    },
    { status: 201 }
  );
}
