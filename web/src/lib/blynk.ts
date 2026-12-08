import type { TelemetrySnapshot } from "@/types/nursery";

const DEFAULT_SERVER = "blynk.cloud";

function normalizeServer(server?: string): string {
  const clean = (server || DEFAULT_SERVER).trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return clean || DEFAULT_SERVER;
}

export function maskBlynkToken(token: string): string {
  if (!token || token.length <= 8) return "••••••••";
  return `${token.slice(0, 4)}••••••••${token.slice(-4)}`;
}

async function fetchJsonOrText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export async function fetchBlynkTelemetry(token: string, server?: string): Promise<TelemetrySnapshot> {
  const host = normalizeServer(server);
  const encodedToken = encodeURIComponent(token);

  const pinsQuery = "v0&v1&v2&v3&v4&v5&v6&v7&v8&v9&v15";
  const [batchRaw, onlineRaw] = await Promise.all([
    fetchJsonOrText(`https://${host}/external/api/get?token=${encodedToken}&${pinsQuery}`),
    fetchJsonOrText(`https://${host}/external/api/isHardwareConnected?token=${encodedToken}`),
  ]);

  const nowIso = new Date().toISOString();

  if (!batchRaw) {
    return {
      online: false,
      temperature: 0,
      humidity: 0,
      soilMoisture: 0,
      lux: 0,
      tankOk: true,
      tankPercent: 80,
      pumpOn: false,
      fanOn: false,
      lampOn: false,
      manualPump: false,
      manualFan: false,
      manualLamp: false,
      recordedAt: nowIso,
      source: "blynk",
      error: "Tidak dapat terhubung ke Blynk Cloud. Periksa Auth Token atau koneksi simulasi Wokwi.",
    };
  }

  let data: Record<string, string | number> = {};
  try {
    data = JSON.parse(batchRaw) as Record<string, string | number>;
  } catch {
    data = {};
  }

  const num = (key: string, fallback = 0): number => {
    const raw = data[key] ?? data[key.toUpperCase()];
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const flag = (key: string, fallback = false): boolean => {
    const raw = data[key] ?? data[key.toUpperCase()];
    if (raw === undefined || raw === null || raw === "") return fallback;
    return Number(raw) === 1;
  };

  const online = onlineRaw?.trim().toLowerCase() === "true";
  const tankOk = flag("v3", true);

  return {
    online,
    temperature: Number(num("v0", 0).toFixed(1)),
    humidity: Number(num("v1", 0).toFixed(1)),
    soilMoisture: Math.round(num("v15", 55)),
    lux: Math.round(num("v2", 0)),
    tankOk,
    tankPercent: tankOk ? 80 : 0,
    pumpOn: flag("v4", false),
    manualPump: flag("v5", false),
    fanOn: flag("v6", false),
    lampOn: flag("v7", false),
    manualFan: flag("v8", false),
    manualLamp: flag("v9", false),
    recordedAt: nowIso,
    source: "blynk",
  };
}

export async function updateBlynkPin(
  token: string,
  pin: string,
  value: number | string,
  server?: string
): Promise<boolean> {
  const host = normalizeServer(server);
  const url = `https://${host}/external/api/update?token=${encodeURIComponent(token)}&${encodeURIComponent(
    pin.toLowerCase()
  )}=${encodeURIComponent(String(value))}`;

  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncPlantThresholdsToBlynk(
  token: string,
  thresholds: {
    rhLowOn: number;
    rhHighOff: number;
    tempHighOn: number;
    luxDarkThreshold: number;
    soilDryOn?: number;
    soilWetOff?: number;
  },
  server?: string
): Promise<boolean> {
  const host = normalizeServer(server);
  const params = new URLSearchParams({
    token,
    v11: String(thresholds.rhLowOn),
    v12: String(thresholds.rhHighOff),
    v13: String(thresholds.tempHighOn),
    v14: String(thresholds.luxDarkThreshold),
    v16: String(thresholds.soilDryOn ?? 45),
    v17: String(thresholds.soilWetOff ?? 70),
  });

  try {
    const res = await fetch(`https://${host}/external/api/batch/update?${params.toString()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) return true;
  } catch {
    // Fallback ke update satuan jika endpoint batch tidak aktif
  }

  const results = await Promise.all([
    updateBlynkPin(token, "v11", thresholds.rhLowOn, host),
    updateBlynkPin(token, "v12", thresholds.rhHighOff, host),
    updateBlynkPin(token, "v13", thresholds.tempHighOn, host),
    updateBlynkPin(token, "v14", thresholds.luxDarkThreshold, host),
    updateBlynkPin(token, "v16", thresholds.soilDryOn ?? 45, host),
    updateBlynkPin(token, "v17", thresholds.soilWetOff ?? 70, host),
  ]);
  return results.every(Boolean);
}
