import type { DeviceRecord, HealthAssessment, PlantPreset, TelemetrySnapshot } from "@/types/nursery";

export const PLANT_PRESETS: PlantPreset[] = [
  {
    id: "orchid-phalaenopsis",
    name: "Anggrek Bulan",
    scientificName: "Phalaenopsis amabilis",
    description: "Keiki & anggrek bulan menyukai kelembapan tinggi (70–90%) dengan sirkulasi udara sejuk.",
    rhLowOn: 70,
    rhHighOff: 85,
    tempHighOn: 30,
    luxDarkThreshold: 300,
    luxBrightWarning: 15000,
    soilDryOn: 45,
    soilWetOff: 70,
    accentColor: "#059669",
    emoji: "🌸",
  },
  {
    id: "monstera-aroid",
    name: "Monstera / Aroid",
    scientificName: "Monstera deliciosa",
    description: "Tanaman daun tropis yang menyukai cahaya tidak langsung sedang dan kelembapan 60–78%.",
    rhLowOn: 60,
    rhHighOff: 78,
    tempHighOn: 31,
    luxDarkThreshold: 400,
    luxBrightWarning: 20000,
    soilDryOn: 40,
    soilWetOff: 70,
    accentColor: "#10B981",
    emoji: "🌿",
  },
  {
    id: "aglonema",
    name: "Aglonema",
    scientificName: "Aglaonema sp.",
    description: "Tahan cahaya ruangan redup, ideal pada kelembapan 60–75% dan suhu di bawah 30°C.",
    rhLowOn: 60,
    rhHighOff: 75,
    tempHighOn: 30,
    luxDarkThreshold: 250,
    luxBrightWarning: 12000,
    soilDryOn: 40,
    soilWetOff: 68,
    accentColor: "#16A34A",
    emoji: "🪴",
  },
  {
    id: "calathea",
    name: "Calathea",
    scientificName: "Goeppertia / Calathea",
    description: "Sensitif terhadap udara kering & panas; butuh kelembapan stabil 65–82% dan pencahayaan teduh.",
    rhLowOn: 65,
    rhHighOff: 82,
    tempHighOn: 29,
    luxDarkThreshold: 200,
    luxBrightWarning: 10000,
    soilDryOn: 55,
    soilWetOff: 80,
    accentColor: "#0D9488",
    emoji: "🍃",
  },
  {
    id: "succulent-cactus",
    name: "Sukulen / Kaktus",
    scientificName: "Cactaceae / Crassulaceae",
    description: "Menyukai udara lebih kering (35–50%), tahan suhu hangat, dan membutuhkan cahaya terang.",
    rhLowOn: 35,
    rhHighOff: 50,
    tempHighOn: 35,
    luxDarkThreshold: 1000,
    luxBrightWarning: 40000,
    soilDryOn: 15,
    soilWetOff: 38,
    accentColor: "#D97706",
    emoji: "🌵",
  },
  {
    id: "sirih-gading",
    name: "Sirih Gading",
    scientificName: "Epipremnum aureum",
    description: "Tanaman rambat indoor favorit rumah Indonesia; adaptif di cahaya redup dengan kelembapan 50–70%.",
    rhLowOn: 50,
    rhHighOff: 70,
    tempHighOn: 31,
    luxDarkThreshold: 200,
    luxBrightWarning: 15000,
    soilDryOn: 35,
    soilWetOff: 65,
    accentColor: "#22C55E",
    emoji: "🌱",
  },
  {
    id: "lidah-mertua",
    name: "Lidah Mertua",
    scientificName: "Sansevieria / Dracaena trifasciata",
    description: "Tanaman pembersih udara ruangan yang tangguh; menyukai kelembapan rendah–sedang (35–55%).",
    rhLowOn: 35,
    rhHighOff: 55,
    tempHighOn: 34,
    luxDarkThreshold: 250,
    luxBrightWarning: 30000,
    soilDryOn: 18,
    soilWetOff: 40,
    accentColor: "#15803D",
    emoji: "🪴",
  },
  {
    id: "janda-bolong",
    name: "Janda Bolong",
    scientificName: "Monstera adansonii",
    description: "Tanaman daun berlubang populer; membutuhkan kelembapan tropis 65–82% dan udara sejuk.",
    rhLowOn: 65,
    rhHighOff: 82,
    tempHighOn: 30,
    luxDarkThreshold: 350,
    luxBrightWarning: 18000,
    soilDryOn: 45,
    soilWetOff: 72,
    accentColor: "#059669",
    emoji: "🌿",
  },
  {
    id: "kuping-gajah",
    name: "Kuping Gajah",
    scientificName: "Anthurium crystallinum",
    description: "Tanaman daun beludru favorit kolektor Indonesia; butuh kelembapan tinggi (70–88%) dan teduh.",
    rhLowOn: 70,
    rhHighOff: 88,
    tempHighOn: 29,
    luxDarkThreshold: 250,
    luxBrightWarning: 12000,
    soilDryOn: 50,
    soilWetOff: 78,
    accentColor: "#047857",
    emoji: "💚",
  },
  {
    id: "keladi-hias",
    name: "Keladi Hias",
    scientificName: "Caladium bicolor",
    description: "Daun bercorak cerah khas teras rumah Indonesia; menyukai lembap 65–82% dan cahaya cukup terang.",
    rhLowOn: 65,
    rhHighOff: 82,
    tempHighOn: 31,
    luxDarkThreshold: 600,
    luxBrightWarning: 22000,
    soilDryOn: 50,
    soilWetOff: 78,
    accentColor: "#E11D48",
    emoji: "🌺",
  },
  {
    id: "adenium-kamboja",
    name: "Adenium / Kamboja Jepang",
    scientificName: "Adenium obesum",
    description: "Tanaman hias berbunga & bonsai teras; tahan panas (≤35°C), suka udara kering dan sinar terang.",
    rhLowOn: 40,
    rhHighOff: 55,
    tempHighOn: 35,
    luxDarkThreshold: 1200,
    luxBrightWarning: 45000,
    soilDryOn: 20,
    soilWetOff: 42,
    accentColor: "#DB2777",
    emoji: "🌼",
  },
  {
    id: "peace-lily",
    name: "Peace Lily",
    scientificName: "Spathiphyllum wallisii",
    description: "Tanaman berbunga putih untuk ruang tamu indoor; menyukai kelembapan 60–80% dan cahaya lembut.",
    rhLowOn: 60,
    rhHighOff: 80,
    tempHighOn: 30,
    luxDarkThreshold: 200,
    luxBrightWarning: 12000,
    soilDryOn: 48,
    soilWetOff: 75,
    accentColor: "#0EA5E9",
    emoji: "🤍",
  },
  {
    id: "pakis-boston",
    name: "Pakis Boston",
    scientificName: "Nephrolepis exaltata",
    description: "Tanaman gantung klasik teras teduh Indonesia; sangat menyukai kabut halus & kelembapan 70–88%.",
    rhLowOn: 70,
    rhHighOff: 88,
    tempHighOn: 29,
    luxDarkThreshold: 250,
    luxBrightWarning: 12000,
    soilDryOn: 55,
    soilWetOff: 82,
    accentColor: "#16A34A",
    emoji: "🌿",
  },
  {
    id: "custom",
    name: "Custom (Atur Sendiri)",
    scientificName: "Tanaman Hias Pilihan",
    description: "Atur batas kelembapan, suhu, media tanam, dan cahaya sesuai karakter tanaman hias Anda.",
    rhLowOn: 65,
    rhHighOff: 80,
    tempHighOn: 30,
    luxDarkThreshold: 300,
    luxBrightWarning: 15000,
    soilDryOn: 45,
    soilWetOff: 70,
    accentColor: "#2563EB",
    emoji: "⚙️",
  },
];

export function getPresetById(id: string): PlantPreset {
  return PLANT_PRESETS.find((p) => p.id === id) ?? PLANT_PRESETS[0];
}

export function assessMicroclimateHealth(
  telemetry: TelemetrySnapshot,
  device: Pick<
    DeviceRecord,
    | "plant_name"
    | "rh_low_on"
    | "rh_high_off"
    | "temp_high_on"
    | "lux_dark_threshold"
    | "lux_bright_warning"
    | "soil_dry_on"
    | "soil_wet_off"
  >
): HealthAssessment {
  if (!telemetry.tankOk) {
    return {
      status: "critical",
      label: "Darurat: Tangki Air Habis",
      summary: "Pompa dikunci mati (Dry-Run Protection). Segera isi ulang wadah air.",
    };
  }

  const issues: string[] = [];
  if (telemetry.temperature > device.temp_high_on) {
    issues.push(`suhu tinggi (>${device.temp_high_on}°C)`);
  }
  if (telemetry.humidity < device.rh_low_on) {
    issues.push(`kelembapan udara rendah (<${device.rh_low_on}%)`);
  }
  if (telemetry.soilMoisture < device.soil_dry_on) {
    issues.push(`media tanam kering (<${device.soil_dry_on}%)`);
  } else if (telemetry.soilMoisture >= device.soil_wet_off) {
    issues.push(`media sangat basah (≥${device.soil_wet_off}%, proteksi anti-busuk akar)`);
  }
  if (telemetry.lux < device.lux_dark_threshold) {
    issues.push(`cahaya redup (<${device.lux_dark_threshold} Lux)`);
  } else if (telemetry.lux > device.lux_bright_warning) {
    issues.push(`cahaya terlalu terik (>${device.lux_bright_warning.toLocaleString("id-ID")} Lux)`);
  }

  if (issues.length > 0) {
    return {
      status: "warning",
      label: `Penyesuaian Otomatis (${device.plant_name})`,
      summary: `Terdeteksi ${issues.join(", ")}. Aktuator menyesuaikan iklim mikro.`,
    };
  }

  return {
    status: "ideal",
    label: `Kondisi Ideal • ${device.plant_name}`,
    summary: "Suhu, kelembapan udara, media tanam, cahaya, dan tangki air berada dalam rentang optimal.",
  };
}
