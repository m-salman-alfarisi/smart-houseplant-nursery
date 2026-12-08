import type { AlertLogItem, DeviceRecord, SensorLogPoint, TelemetrySnapshot } from "@/types/nursery";

export const DEMO_DEVICES: DeviceRecord[] = [
  {
    id: "demo-orchid-1",
    name: "Rak Anggrek Bulan #1",
    location: "Teras Teduh • Rak 2 Tingkat",
    plant_preset_id: "orchid-phalaenopsis",
    plant_name: "Anggrek Bulan",
    blynk_token_masked: "DEMO••••••••WOKW",
    blynk_server: "blynk.cloud",
    rh_low_on: 70,
    rh_high_off: 85,
    temp_high_on: 30,
    lux_dark_threshold: 300,
    lux_bright_warning: 15000,
    soil_dry_on: 45,
    soil_wet_off: 70,
  },
  {
    id: "demo-monstera-2",
    name: "Rak Monstera Ruang Tamu",
    location: "Indoor Dekat Jendela",
    plant_preset_id: "monstera-aroid",
    plant_name: "Monstera / Aroid",
    blynk_token_masked: "DEMO••••••••AROD",
    blynk_server: "blynk.cloud",
    rh_low_on: 60,
    rh_high_off: 78,
    temp_high_on: 31,
    lux_dark_threshold: 400,
    lux_bright_warning: 20000,
    soil_dry_on: 40,
    soil_wet_off: 70,
  },
];

export function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function createInitialDemoHistory(device: DeviceRecord): SensorLogPoint[] {
  const now = Date.now();
  const baseTemp = device.plant_preset_id === "succulent-cactus" ? 31.2 : 28.1;
  const baseRh = device.rh_low_on + 6;
  const baseSoil = Math.round((device.soil_dry_on + device.soil_wet_off) / 2);
  const points: SensorLogPoint[] = [];

  for (let i = 11; i >= 0; i--) {
    const dt = new Date(now - i * 15 * 60 * 1000);
    const wave = Math.sin(i * 0.65);
    const temp = Number((baseTemp + wave * 1.4).toFixed(1));
    const hum = Number(Math.max(25, Math.min(96, baseRh - wave * 5.2)).toFixed(1));
    const soil = Math.round(Math.max(15, Math.min(90, baseSoil - wave * 6.5)));
    const lux = Math.round(3800 + Math.cos(i * 0.5) * 1400);

    points.push({
      id: 100 - i,
      timeLabel: dt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }),
      recordedAt: dt.toISOString(),
      temperature: temp,
      humidity: hum,
      soilMoisture: soil,
      lux,
      tankOk: true,
      pumpOn: hum < device.rh_low_on || soil < device.soil_dry_on,
      fanOn: temp > device.temp_high_on,
      lampOn: lux < device.lux_dark_threshold,
    });
  }

  return points;
}

export function createInitialDemoTelemetry(device: DeviceRecord): TelemetrySnapshot {
  const isOrchid = device.plant_preset_id === "orchid-phalaenopsis";
  return {
    online: true,
    temperature: isOrchid ? 28.5 : 27.9,
    humidity: isOrchid ? 76.0 : 68.5,
    soilMoisture: isOrchid ? 58 : 54,
    lux: isOrchid ? 4200 : 5100,
    tankOk: true,
    tankPercent: 80,
    pumpOn: false,
    fanOn: false,
    lampOn: false,
    manualPump: false,
    manualFan: false,
    manualLamp: false,
    recordedAt: new Date().toISOString(),
    source: "demo",
  };
}

export function createInitialDemoAlerts(deviceName: string): AlertLogItem[] {
  const now = Date.now();
  return [
    {
      id: "demo-a1",
      severity: "info",
      message: `Jadwal penyiraman RTC 07:00 pada ${deviceName} selesai (30 detik).`,
      createdAt: new Date(now - 35 * 60 * 1000).toISOString(),
    },
    {
      id: "demo-a2",
      severity: "info",
      message: `Mode Demo aktif — Anda dapat menguji simulasi Tangki Habis, Preset Tanaman, dan Kontrol Aktuator.`,
      createdAt: new Date(now - 2 * 60 * 1000).toISOString(),
    },
  ];
}
