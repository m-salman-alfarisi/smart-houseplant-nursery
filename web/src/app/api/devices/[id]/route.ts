import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { maskBlynkToken, syncPlantThresholdsToBlynk } from "@/lib/blynk";

export async function PATCH(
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

  const { data: existing, error: findErr } = await supabase
    .from("devices")
    .select("*")
    .eq("id", id)
    .single();

  if (findErr || !existing) {
    return NextResponse.json({ error: "Perangkat tidak ditemukan." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const updates = {
    name: body.name !== undefined ? String(body.name).trim() : existing.name,
    location: body.location !== undefined ? String(body.location).trim() : existing.location,
    plant_preset_id: body.plant_preset_id ?? existing.plant_preset_id,
    plant_name: body.plant_name !== undefined ? String(body.plant_name).trim() : existing.plant_name,
    blynk_auth_token:
      body.blynk_auth_token && String(body.blynk_auth_token).trim().length > 0
        ? String(body.blynk_auth_token).trim()
        : existing.blynk_auth_token,
    blynk_server:
      body.blynk_server !== undefined
        ? String(body.blynk_server).trim() || "blynk.cloud"
        : existing.blynk_server,
    rh_low_on: body.rh_low_on !== undefined ? Number(body.rh_low_on) : Number(existing.rh_low_on),
    rh_high_off:
      body.rh_high_off !== undefined ? Number(body.rh_high_off) : Number(existing.rh_high_off),
    temp_high_on:
      body.temp_high_on !== undefined ? Number(body.temp_high_on) : Number(existing.temp_high_on),
    lux_dark_threshold:
      body.lux_dark_threshold !== undefined
        ? Number(body.lux_dark_threshold)
        : Number(existing.lux_dark_threshold),
    lux_bright_warning:
      body.lux_bright_warning !== undefined
        ? Number(body.lux_bright_warning)
        : Number(existing.lux_bright_warning),
    soil_dry_on:
      body.soil_dry_on !== undefined
        ? Number(body.soil_dry_on)
        : Number(existing.soil_dry_on ?? 45),
    soil_wet_off:
      body.soil_wet_off !== undefined
        ? Number(body.soil_wet_off)
        : Number(existing.soil_wet_off ?? 70),
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error: updateErr } = await supabase
    .from("devices")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (updateErr || !updated) {
    return NextResponse.json({ error: updateErr?.message || "Gagal memperbarui perangkat." }, { status: 500 });
  }

  const synced = await syncPlantThresholdsToBlynk(
    updated.blynk_auth_token,
    {
      rhLowOn: Number(updated.rh_low_on),
      rhHighOff: Number(updated.rh_high_off),
      tempHighOn: Number(updated.temp_high_on),
      luxDarkThreshold: Number(updated.lux_dark_threshold),
      soilDryOn: Number(updated.soil_dry_on ?? 45),
      soilWetOff: Number(updated.soil_wet_off ?? 70),
    },
    updated.blynk_server
  );

  await supabase.from("alert_logs").insert({
    device_id: id,
    severity: "info",
    message: `Profil tanaman diubah ke ${updated.plant_name} (RH ${updated.rh_low_on}-${updated.rh_high_off}%, Suhu >${updated.temp_high_on}°C, Lux <${updated.lux_dark_threshold}). ${
      synced ? "Tersinkronisasi ke ESP32/Blynk." : "Menunggu sinkronisasi ESP32."
    }`,
  });

  return NextResponse.json({
    device: {
      id: updated.id,
      name: updated.name,
      location: updated.location,
      plant_preset_id: updated.plant_preset_id,
      plant_name: updated.plant_name,
      blynk_token_masked: maskBlynkToken(updated.blynk_auth_token),
      blynk_server: updated.blynk_server,
      rh_low_on: Number(updated.rh_low_on),
      rh_high_off: Number(updated.rh_high_off),
      temp_high_on: Number(updated.temp_high_on),
      lux_dark_threshold: Number(updated.lux_dark_threshold),
      lux_bright_warning: Number(updated.lux_bright_warning),
      soil_dry_on: Number(updated.soil_dry_on ?? 45),
      soil_wet_off: Number(updated.soil_wet_off ?? 70),
    },
    synced,
  });
}

export async function DELETE(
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

  const { error } = await supabase.from("devices").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
