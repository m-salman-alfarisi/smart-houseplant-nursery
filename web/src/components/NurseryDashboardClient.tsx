"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Clock,
  Cpu,
  Download,
  Droplets,
  Fan,
  FlaskConical,
  History,
  LayoutDashboard,
  Lightbulb,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sprout,
  Sun,
  Thermometer,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WaterTankGauge } from "@/components/WaterTankGauge";
import { MicroclimateChart } from "@/components/MicroclimateChart";
import { PlantPresetModal } from "@/components/PlantPresetModal";
import { DeviceFormModal } from "@/components/DeviceFormModal";
import {
  DEMO_DEVICES,
  createInitialDemoAlerts,
  createInitialDemoHistory,
  createInitialDemoTelemetry,
  formatTimeLabel,
} from "@/lib/demo-simulator";
import { assessMicroclimateHealth, getPresetById } from "@/lib/plant-presets";
import { createClient } from "@/lib/supabase/client";
import type {
  AlertLogItem,
  DeviceRecord,
  SensorLogPoint,
  TelemetrySnapshot,
} from "@/types/nursery";

interface NurseryDashboardClientProps {
  initialDemoMode: boolean;
  userEmail: string | null;
  supabaseReady: boolean;
  initialNotice?: string | null;
}

type ActiveTab = "dashboard" | "devices" | "logs";

export function NurseryDashboardClient({
  initialDemoMode,
  userEmail,
  supabaseReady,
  initialNotice = null,
}: NurseryDashboardClientProps) {
  const router = useRouter();
  const [isDemo] = useState(initialDemoMode);
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");

  const [devices, setDevices] = useState<DeviceRecord[]>(() =>
    initialDemoMode ? DEMO_DEVICES : []
  );
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() =>
    initialDemoMode ? DEMO_DEVICES[0].id : ""
  );
  const [loadingDevices, setLoadingDevices] = useState(!initialDemoMode);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? devices[0] ?? null,
    [devices, selectedDeviceId]
  );

  // Telemetry, History, & Alerts state
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(() =>
    createInitialDemoTelemetry(DEMO_DEVICES[0])
  );
  const [history, setHistory] = useState<SensorLogPoint[]>(() =>
    initialDemoMode ? createInitialDemoHistory(DEMO_DEVICES[0]) : []
  );
  const [alerts, setAlerts] = useState<AlertLogItem[]>(() =>
    initialDemoMode ? createInitialDemoAlerts(DEMO_DEVICES[0].name) : []
  );

  // UI feedback states
  const [refreshing, setRefreshing] = useState(false);
  const [busyControl, setBusyControl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [showAddDeviceModal, setShowAddDeviceModal] = useState(false);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => {
    if (initialNotice) {
      showToast("ok", initialNotice);
    }
  }, [initialNotice, showToast]);

  // Load real devices from Supabase via API Proxy
  const loadRealDevices = useCallback(async () => {
    if (isDemo) return;
    setLoadingDevices(true);
    try {
      const res = await fetch("/api/devices", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data.devices)) {
        setDevices(data.devices);
        setSelectedDeviceId((prev) =>
          data.devices.some((d: DeviceRecord) => d.id === prev)
            ? prev
            : data.devices[0]?.id ?? ""
        );
      }
    } finally {
      setLoadingDevices(false);
    }
  }, [isDemo, router]);

  useEffect(() => {
    if (!isDemo) {
      loadRealDevices();
    }
  }, [isDemo, loadRealDevices]);

  // Fetch telemetry from Vercel Proxy -> Blynk Cloud
  const fetchRealTelemetry = useCallback(
    async (deviceId: string, silent = false) => {
      if (isDemo || !deviceId) return;
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/devices/${deviceId}/telemetry`, { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.telemetry) {
          setTelemetry(data.telemetry);
          setHistory(data.history ?? []);
          setAlerts(data.alerts ?? []);
        }
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [isDemo]
  );

  // Polling real device telemetry every 5 seconds
  useEffect(() => {
    if (isDemo || !selectedDevice?.id) return;
    fetchRealTelemetry(selectedDevice.id);
    const interval = setInterval(() => {
      fetchRealTelemetry(selectedDevice.id, true);
    }, 5000);
    return () => clearInterval(interval);
  }, [isDemo, selectedDevice?.id, fetchRealTelemetry]);

  // Demo mode: reset simulated data when switching demo device
  useEffect(() => {
    if (!isDemo || !selectedDevice) return;
    setTelemetry(createInitialDemoTelemetry(selectedDevice));
    setHistory(createInitialDemoHistory(selectedDevice));
    setAlerts(createInitialDemoAlerts(selectedDevice.name));
  }, [isDemo, selectedDevice?.id]);

  // Demo mode: gentle realistic drift every 4 seconds
  useEffect(() => {
    if (!isDemo || !selectedDevice) return;
    const timer = setInterval(() => {
      setTelemetry((prev) => {
        const nextTemp = Number(
          Math.max(22, Math.min(38, prev.temperature + (Math.random() - 0.48) * 0.4)).toFixed(1)
        );
        const rhDelta = prev.pumpOn ? 1.8 : (Math.random() - 0.52) * 0.9;
        const nextRh = Number(Math.max(25, Math.min(96, prev.humidity + rhDelta)).toFixed(1));
        const soilDelta = prev.pumpOn ? 2.4 : (Math.random() - 0.56) * 0.8;
        const nextSoil = Math.round(Math.max(10, Math.min(95, prev.soilMoisture + soilDelta)));
        const nextLux = Math.max(50, Math.round(prev.lux + (Math.random() - 0.5) * 160));

        const overwateringLock = nextSoil >= selectedDevice.soil_wet_off;
        const autoSoilPump = prev.tankOk && nextSoil < selectedDevice.soil_dry_on;
        const autoRhPump =
          prev.tankOk &&
          !overwateringLock &&
          (nextRh < selectedDevice.rh_low_on ||
            (prev.pumpOn && nextRh < selectedDevice.rh_high_off));
        const pumpOn = prev.tankOk && (autoSoilPump || autoRhPump || prev.manualPump);
        const fanOn = nextTemp > selectedDevice.temp_high_on || prev.manualFan;
        const lampOn = nextLux < selectedDevice.lux_dark_threshold || prev.manualLamp;

        const now = new Date();
        const updated: TelemetrySnapshot = {
          ...prev,
          temperature: nextTemp,
          humidity: nextRh,
          soilMoisture: nextSoil,
          lux: nextLux,
          pumpOn,
          fanOn,
          lampOn,
          recordedAt: now.toISOString(),
        };

        setHistory((h) => [
          ...h.slice(-23),
          {
            timeLabel: formatTimeLabel(now).slice(0, 5),
            recordedAt: now.toISOString(),
            temperature: nextTemp,
            humidity: nextRh,
            soilMoisture: nextSoil,
            lux: nextLux,
            tankOk: prev.tankOk,
            pumpOn,
            fanOn,
            lampOn,
          },
        ]);

        return updated;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [isDemo, selectedDevice]);

  // Actuator Control Handler
  const handleControl = async (
    target: "pump" | "fan" | "lamp" | "test_rtc",
    value?: boolean
  ) => {
    if (!selectedDevice) return;

    if ((target === "pump" && value) || target === "test_rtc") {
      if (!telemetry.tankOk) {
        showToast("err", "Air tangki habis! Pompa dikunci oleh Dry-Run Protection.");
        return;
      }
    }

    if (isDemo) {
      const nowIso = new Date().toISOString();
      if (target === "test_rtc") {
        setTelemetry((prev) => ({ ...prev, pumpOn: true }));
        setAlerts((prev) => [
          {
            id: `demo-${Date.now()}`,
            severity: "info",
            message: "Simulasi Uji Jadwal Penyiraman RTC aktif selama 30 detik (Mode Demo).",
            createdAt: nowIso,
          },
          ...prev,
        ]);
        showToast("ok", "Uji Jadwal 30 detik aktif!");
        return;
      }

      setTelemetry((prev) => {
        if (target === "pump") {
          return { ...prev, manualPump: Boolean(value), pumpOn: Boolean(value) && prev.tankOk };
        }
        if (target === "fan") {
          return { ...prev, manualFan: Boolean(value), fanOn: Boolean(value) };
        }
        return { ...prev, manualLamp: Boolean(value), lampOn: Boolean(value) };
      });
      setAlerts((prev) => [
        {
          id: `demo-${Date.now()}`,
          severity: "info",
          message: `Kontrol manual ${target.toUpperCase()} diubah ke ${value ? "ON" : "AUTO/OFF"}.`,
          createdAt: nowIso,
        },
        ...prev,
      ]);
      showToast("ok", `Perintah ${target.toUpperCase()} diterapkan.`);
      return;
    }

    setBusyControl(target);
    try {
      const res = await fetch(`/api/devices/${selectedDevice.id}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, value }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Gagal mengirim kontrol ke ESP32.");
        return;
      }
      showToast(
        "ok",
        target === "test_rtc"
          ? "Perintah Uji Jadwal 30 detik terkirim ke Wokwi/ESP32!"
          : "Perintah berhasil dikirim ke Blynk/ESP32."
      );
      await fetchRealTelemetry(selectedDevice.id, true);
    } finally {
      setBusyControl(null);
    }
  };

  // Save Plant Preset & Thresholds
  const handleSavePreset = async (payload: {
    plant_preset_id: string;
    plant_name: string;
    rh_low_on: number;
    rh_high_off: number;
    temp_high_on: number;
    lux_dark_threshold: number;
    lux_bright_warning: number;
    soil_dry_on: number;
    soil_wet_off: number;
  }) => {
    if (!selectedDevice) return;

    if (isDemo) {
      setDevices((prev) =>
        prev.map((d) => (d.id === selectedDevice.id ? { ...d, ...payload } : d))
      );
      setAlerts((prev) => [
        {
          id: `demo-${Date.now()}`,
          severity: "info",
          message: `Profil tanaman diubah ke ${payload.plant_name} (RH ${payload.rh_low_on}-${payload.rh_high_off}%, Suhu >${payload.temp_high_on}°C).`,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast("ok", `Profil ${payload.plant_name} aktif (Mode Demo)!`);
      return;
    }

    const res = await fetch(`/api/devices/${selectedDevice.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.error || "Gagal memperbarui preset tanaman.");
      return;
    }

    setDevices((prev) => prev.map((d) => (d.id === selectedDevice.id ? data.device : d)));
    showToast(
      "ok",
      data.synced
        ? `Preset ${payload.plant_name} tersimpan & disinkronkan ke ESP32 (V11–V14)!`
        : `Preset ${payload.plant_name} tersimpan di database.`
    );
    await fetchRealTelemetry(selectedDevice.id, true);
  };

  // Create New Device
  const handleCreateDevice = async (payload: {
    name: string;
    location: string;
    plant_preset_id: string;
    blynk_auth_token: string;
    blynk_server: string;
  }) => {
    if (isDemo) {
      const preset = getPresetById(payload.plant_preset_id);
      const newDevice: DeviceRecord = {
        id: `demo-${Date.now()}`,
        name: payload.name,
        location: payload.location,
        plant_preset_id: preset.id,
        plant_name: preset.name,
        blynk_token_masked: "DEMO••••••••NEW1",
        blynk_server: payload.blynk_server,
        rh_low_on: preset.rhLowOn,
        rh_high_off: preset.rhHighOff,
        temp_high_on: preset.tempHighOn,
        lux_dark_threshold: preset.luxDarkThreshold,
        lux_bright_warning: preset.luxBrightWarning,
        soil_dry_on: preset.soilDryOn,
        soil_wet_off: preset.soilWetOff,
      };
      setDevices((prev) => [...prev, newDevice]);
      setSelectedDeviceId(newDevice.id);
      showToast("ok", `Perangkat demo "${newDevice.name}" ditambahkan!`);
      return;
    }

    const res = await fetch("/api/devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Gagal menambahkan perangkat.");
    }
    setDevices((prev) => [...prev, data.device]);
    setSelectedDeviceId(data.device.id);
    showToast("ok", `Perangkat "${data.device.name}" berhasil dihubungkan!`);
  };

  // Delete Device
  const handleDeleteDevice = async (device: DeviceRecord) => {
    if (!confirm(`Hapus perangkat "${device.name}" beserta riwayat lognya?`)) return;

    if (isDemo) {
      const remaining = devices.filter((d) => d.id !== device.id);
      setDevices(remaining);
      if (selectedDeviceId === device.id) {
        setSelectedDeviceId(remaining[0]?.id ?? "");
      }
      showToast("ok", `Perangkat "${device.name}" dihapus.`);
      return;
    }

    const res = await fetch(`/api/devices/${device.id}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = devices.filter((d) => d.id !== device.id);
      setDevices(remaining);
      if (selectedDeviceId === device.id) {
        setSelectedDeviceId(remaining[0]?.id ?? "");
      }
      showToast("ok", `Perangkat "${device.name}" dihapus.`);
    } else {
      showToast("err", "Gagal menghapus perangkat.");
    }
  };

  // Demo quick scenario triggers
  const triggerDemoScenario = (scenario: "empty" | "refill" | "hot" | "dry" | "soil_dry" | "dark") => {
    const nowIso = new Date().toISOString();
    if (scenario === "empty") {
      setTelemetry((prev) => ({
        ...prev,
        tankOk: false,
        tankPercent: 0,
        pumpOn: false,
        manualPump: false,
      }));
      setAlerts((prev) => [
        {
          id: `demo-${Date.now()}`,
          severity: "critical",
          message: "DARURAT: Air tangki habis! Pompa dikunci mati (Dry-Run Protection Aktif).",
          createdAt: nowIso,
        },
        ...prev,
      ]);
      showToast("err", "Simulasi: Air Tangki Habis! Pompa otomatis dikunci.");
    } else if (scenario === "refill") {
      setTelemetry((prev) => ({ ...prev, tankOk: true, tankPercent: 80 }));
      setAlerts((prev) => [
        {
          id: `demo-${Date.now()}`,
          severity: "info",
          message: "Air tangki telah diisi ulang (80%). Proteksi pompa dibuka kembali.",
          createdAt: nowIso,
        },
        ...prev,
      ]);
      showToast("ok", "Simulasi: Air tangki kembali aman (80%).");
    } else if (scenario === "hot") {
      setTelemetry((prev) => ({ ...prev, temperature: 33.4, fanOn: true }));
      showToast("ok", "Simulasi: Suhu naik ke 33.4°C → Kipas DC ON.");
    } else if (scenario === "dry") {
      setTelemetry((prev) => ({
        ...prev,
        humidity: 55.0,
        pumpOn: prev.tankOk,
      }));
      showToast("ok", "Simulasi: Kelembapan udara turun ke 55% → Pompa Mist ON.");
    } else if (scenario === "soil_dry") {
      setTelemetry((prev) => ({
        ...prev,
        soilMoisture: 25,
        pumpOn: prev.tankOk,
      }));
      showToast("ok", "Simulasi: Media tanam kering (25%) → Pompa ON.");
    } else if (scenario === "dark") {
      setTelemetry((prev) => ({ ...prev, lux: 120, lampOn: true }));
      showToast("ok", "Simulasi: Ruangan gelap (120 Lux) → Lampu Tanam ON.");
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    if (!history.length) return;
    const header = "Waktu,Suhu(C),KelembapanUdara(%),KelembapanMedia(%),Cahaya(Lux),Tangki,Pompa,Kipas,Lampu\n";
    const rows = history
      .map(
        (h) =>
          `${h.recordedAt},${h.temperature},${h.humidity},${h.soilMoisture},${h.lux},${h.tankOk ? "AMAN" : "HABIS"},${
            h.pumpOn ? "ON" : "OFF"
          },${h.fanOn ? "ON" : "OFF"},${h.lampOn ? "ON" : "OFF"}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(selectedDevice?.name || "nursery").replace(/\s+/g, "_")}_logs.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Logout
  const handleLogout = async () => {
    if (!isDemo && supabaseReady) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  const health = selectedDevice
    ? assessMicroclimateHealth(telemetry, selectedDevice)
    : null;

  const activePreset = selectedDevice
    ? getPresetById(selectedDevice.plant_preset_id)
    : null;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-20 right-4 z-50 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg lg:bottom-6 ${
            toast.type === "ok"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#E1ECE4] bg-white p-5 dark:border-[#1E352F] dark:bg-[#11201C] lg:flex">
        <div>
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-slate-900 dark:text-white">
                Smart Houseplant
              </div>
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Nursery IoT
              </div>
            </div>
          </div>

          <nav className="mt-7 space-y-1.5">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "devices", label: "Perangkat Saya", icon: Cpu },
              { id: "logs", label: "Riwayat & Alarm", icon: History },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as ActiveTab)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[#E8F5EE] text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {isDemo && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-1.5 font-bold">
                <FlaskConical className="h-3.5 w-3.5" />
                Mode Demo Aktif
              </div>
              <p className="mt-1 leading-relaxed opacity-90">
                Data berjalan lokal tanpa perlu token Blynk. Daftar akun untuk menghubungkan Wokwi
                asli Anda.
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-[#E1ECE4] pt-4 dark:border-[#1E352F]">
          <div className="flex items-center justify-between gap-2 px-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {isDemo ? "Akun Presentasi Demo" : userEmail || "Pengguna"}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {devices.length} Perangkat Terdaftar
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="rounded-xl p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pb-24 lg:pb-8">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E1ECE4] bg-[#F6FAF7]/90 px-4 py-3.5 backdrop-blur-md dark:border-[#1E352F] dark:bg-[#0A1412]/90 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            {/* Device Switcher */}
            <div className="flex flex-wrap items-center gap-2.5">
              {devices.length > 0 ? (
                <div className="flex items-center gap-2 rounded-2xl border border-[#D4E6DA] bg-white px-3 py-1.5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      telemetry.online ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  <select
                    value={selectedDevice?.id || ""}
                    onChange={(e) => setSelectedDeviceId(e.target.value)}
                    className="bg-transparent pr-2 text-sm font-semibold text-slate-900 focus:outline-none dark:text-white"
                  >
                    {devices.map((d) => (
                      <option key={d.id} value={d.id} className="dark:bg-[#11201C]">
                        {d.name} ({isDemo ? "Demo" : telemetry.online ? "Online" : "Blynk"})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Smart Houseplant Nursery
                </div>
              )}

              {selectedDevice && (
                <button
                  type="button"
                  onClick={() => setShowPresetModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  <span>{activePreset?.emoji || "🌱"}</span>
                  <span>{selectedDevice.plant_name}</span>
                  <span className="opacity-60">• Ubah</span>
                </button>
              )}
            </div>

            {/* Health Badge + Refresh + Theme Toggle */}
            <div className="flex items-center gap-2.5">
              {health && (
                <div
                  className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                    health.status === "ideal"
                      ? "bg-[#E8F5EE] text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : health.status === "warning"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                      : "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {health.label}
                </div>
              )}

              {!isDemo && selectedDevice && (
                <button
                  type="button"
                  onClick={() => fetchRealTelemetry(selectedDevice.id)}
                  className="rounded-xl border border-[#D4E6DA] bg-white p-2 text-slate-600 hover:text-emerald-600 dark:border-[#1E352F] dark:bg-[#11201C] dark:text-slate-300"
                  title="Sinkronkan sekarang"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>
              )}

              <ThemeToggle />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
          {/* Empty State if Real User Has No Devices Yet */}
          {!loadingDevices && devices.length === 0 && (
            <div className="rounded-3xl border border-dashed border-emerald-300 bg-white p-10 text-center dark:border-emerald-800 dark:bg-[#11201C]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                <Sprout className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                Belum Ada Perangkat Terhubung
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
                Tambahkan rak tanaman pertama Anda dengan menempelkan{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                  BLYNK_AUTH_TOKEN
                </code>{" "}
                dari simulasi Wokwi atau ESP32 fisik.
              </p>
              <button
                type="button"
                onClick={() => setShowAddDeviceModal(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Tambah Perangkat Pertama
              </button>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && selectedDevice && (
            <>
              {/* Emergency Fail-Safe Banner */}
              {!telemetry.tankOk && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-300 bg-red-600 p-4 text-white shadow-md sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 animate-bounce" />
                    <div>
                      <div className="text-sm font-bold">
                        DARURAT: Air Tangki Habis! (Dry-Run Protection Aktif)
                      </div>
                      <p className="text-xs text-red-100">
                        Pompa Mist dikunci mati secara otomatis untuk mencegah kerusakan pompa.
                        Segera isi ulang wadah air 2 liter.
                      </p>
                    </div>
                  </div>
                  {isDemo && (
                    <button
                      type="button"
                      onClick={() => triggerDemoScenario("refill")}
                      className="shrink-0 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                    >
                      Simulasikan Isi Ulang Air
                    </button>
                  )}
                </div>
              )}

              {/* Blynk Connection Warning (Non-demo) */}
              {!isDemo && telemetry.error && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <WifiOff className="h-4 w-4 shrink-0" />
                  <span>{telemetry.error}</span>
                </div>
              )}

              {/* Demo Quick Simulator Strip */}
              {isDemo && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-white px-4 py-3 dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    <FlaskConical className="h-4 w-4" />
                    Panel Uji Cepat (Mode Demo Presentasi):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerDemoScenario(telemetry.tankOk ? "empty" : "refill")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        telemetry.tankOk
                          ? "bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-950 dark:text-red-300"
                          : "bg-sky-100 text-sky-700 hover:bg-sky-200"
                      }`}
                    >
                      {telemetry.tankOk ? "Uji Air Habis" : "Isi Ulang Air"}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerDemoScenario("dry")}
                      className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-200 dark:bg-sky-950 dark:text-sky-300"
                    >
                      Udara Kering (55%)
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerDemoScenario("soil_dry")}
                      className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
                    >
                      Media Kering (25%)
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerDemoScenario("hot")}
                      className="rounded-lg bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-200 dark:bg-orange-950 dark:text-orange-300"
                    >
                      Suhu Panas (33.4°C)
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerDemoScenario("dark")}
                      className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
                    >
                      Gelap (120 Lux)
                    </button>
                  </div>
                </div>
              )}

              {/* Row 1: 5 Sensor KPI Cards */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {/* Card 1: Suhu */}
                <div className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                      <Thermometer className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Suhu Udara
                    </span>
                  </div>
                  <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {telemetry.temperature.toFixed(1)}°C
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-1">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        telemetry.temperature > selectedDevice.temp_high_on
                          ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "bg-[#E8F5EE] text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      }`}
                    >
                      {telemetry.temperature > selectedDevice.temp_high_on
                        ? "Panas"
                        : "Normal"}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      &le;{selectedDevice.temp_high_on}°C
                    </span>
                  </div>
                </div>

                {/* Card 2: Kelembapan Udara */}
                <div className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                      <Droplets className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Kelembapan Udara
                    </span>
                  </div>
                  <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {telemetry.humidity.toFixed(0)}%
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-1">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        telemetry.humidity < selectedDevice.rh_low_on
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-[#E8F5EE] text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      }`}
                    >
                      Target {selectedDevice.rh_low_on}–{selectedDevice.rh_high_off}%
                    </span>
                    <span className="text-[11px] text-slate-400">DHT22</span>
                  </div>
                </div>

                {/* Card 3: Kelembapan Media Tanam */}
                <div className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      <Sprout className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Kelembapan Media
                    </span>
                  </div>
                  <div className="mt-3.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {telemetry.soilMoisture}%
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      style={{ width: `${Math.max(0, Math.min(100, telemetry.soilMoisture))}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        telemetry.soilMoisture < selectedDevice.soil_dry_on
                          ? "bg-orange-500"
                          : telemetry.soilMoisture >= selectedDevice.soil_wet_off
                          ? "bg-sky-500"
                          : "bg-emerald-600"
                      }`}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        telemetry.soilMoisture < selectedDevice.soil_dry_on
                          ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : telemetry.soilMoisture >= selectedDevice.soil_wet_off
                          ? "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                          : "bg-[#E8F5EE] text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      }`}
                    >
                      {telemetry.soilMoisture < selectedDevice.soil_dry_on
                        ? "Kering"
                        : telemetry.soilMoisture >= selectedDevice.soil_wet_off
                        ? "Basah"
                        : "Lembap Ideal"}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {selectedDevice.soil_dry_on}–{selectedDevice.soil_wet_off}%
                    </span>
                  </div>
                </div>

                {/* Card 4: Cahaya */}
                <div className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300">
                      <Sun className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Cahaya
                    </span>
                  </div>
                  <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {telemetry.lux.toLocaleString("id-ID")}{" "}
                    <span className="text-base font-semibold text-slate-500">Lux</span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-1">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        telemetry.lux < selectedDevice.lux_dark_threshold
                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                          : telemetry.lux > selectedDevice.lux_bright_warning
                          ? "bg-orange-100 text-orange-700"
                          : "bg-[#E8F5EE] text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      }`}
                    >
                      {telemetry.lux < selectedDevice.lux_dark_threshold
                        ? "Gelap"
                        : telemetry.lux > selectedDevice.lux_bright_warning
                        ? "Terik"
                        : "Ideal"}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Min {selectedDevice.lux_dark_threshold}
                    </span>
                  </div>
                </div>

                {/* Card 5: Visual Water Tank Gauge + Persentase */}
                <div className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Level Air Tangki
                    </span>
                    <span className="text-[11px] text-slate-400">Float Sw</span>
                  </div>
                  <WaterTankGauge tankOk={telemetry.tankOk} tankPercent={telemetry.tankPercent} />
                </div>
              </section>

              {/* Row 2: Trend Chart + Actuator Control Panel */}
              <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* Left (2 cols): Chart */}
                <div className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C] lg:col-span-2">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Tren Iklim Mikro &amp; Media Tanam
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {health?.summary}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                      <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                        Suhu (°C)
                      </span>
                      <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                        Udara (%)
                      </span>
                      <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-700" />
                        Media (%)
                      </span>
                    </div>
                  </div>
                  <MicroclimateChart data={history} />
                </div>

                {/* Right (1 col): Actuator Control Panel */}
                <div className="flex flex-col justify-between rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Kontrol Aktuator
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                        {isDemo ? "Simulasi" : "Blynk V5–V10"}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {/* Pompa Mist */}
                      <div className="flex items-center justify-between rounded-2xl border border-[#E1ECE4] bg-[#F9FCFA] p-3.5 dark:border-[#1E352F] dark:bg-[#0C1815]">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
                            {telemetry.tankOk ? (
                              <Droplets className="h-4 w-4" />
                            ) : (
                              <Lock className="h-4 w-4 text-red-600" />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              Pompa Mist
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {!telemetry.tankOk
                                ? "Terkunci (Air Habis)"
                                : telemetry.pumpOn
                                ? telemetry.manualPump
                                  ? "Manual ON"
                                  : "Auto ON"
                                : "Standby (Auto)"}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!telemetry.tankOk || busyControl === "pump"}
                          onClick={() => handleControl("pump", !telemetry.manualPump)}
                          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                            telemetry.pumpOn ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              telemetry.pumpOn ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Kipas DC */}
                      <div className="flex items-center justify-between rounded-2xl border border-[#E1ECE4] bg-[#F9FCFA] p-3.5 dark:border-[#1E352F] dark:bg-[#0C1815]">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                            <Fan className={`h-4 w-4 ${telemetry.fanOn ? "animate-spin" : ""}`} />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              Kipas DC 12V
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {telemetry.fanOn
                                ? telemetry.manualFan
                                  ? "Manual ON"
                                  : "Auto Pendinginan"
                                : "Off"}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyControl === "fan"}
                          onClick={() => handleControl("fan", !telemetry.manualFan)}
                          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                            telemetry.fanOn ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              telemetry.fanOn ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Lampu Tanam */}
                      <div className="flex items-center justify-between rounded-2xl border border-[#E1ECE4] bg-[#F9FCFA] p-3.5 dark:border-[#1E352F] dark:bg-[#0C1815]">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                            <Lightbulb className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              Lampu Tanam
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {telemetry.lampOn
                                ? telemetry.manualLamp
                                  ? "Manual ON"
                                  : "Auto (Gelap)"
                                : "Off"}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyControl === "lamp"}
                          onClick={() => handleControl("lamp", !telemetry.manualLamp)}
                          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                            telemetry.lampOn ? "bg-amber-500" : "bg-slate-300 dark:bg-slate-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              telemetry.lampOn ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Proteksi Anti-Busuk Akar Info */}
                  <div className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    Proteksi Anti-Busuk Akar Aktif (Stop otomatis ≥{selectedDevice.soil_wet_off}%)
                  </div>

                  {/* Uji Jadwal 30 Detik Button */}
                  <button
                    type="button"
                    disabled={!telemetry.tankOk || busyControl === "test_rtc"}
                    onClick={() => handleControl("test_rtc")}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    <Clock className="h-4 w-4" />
                    {busyControl === "test_rtc" ? "Mengirim..." : "Uji Jadwal 30 Detik"}
                  </button>
                </div>
              </section>

              {/* Row 3: Recent Alert Timeline */}
              <section className="rounded-3xl border border-[#E1ECE4] bg-white p-5 shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Aktivitas &amp; Notifikasi Terbaru
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("logs")}
                    className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    Lihat Semua
                  </button>
                </div>
                <div className="space-y-2">
                  {alerts.slice(0, 4).map((a) => (
                    <div
                      key={a.id}
                      className={`flex items-start justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-xs ${
                        a.severity === "critical"
                          ? "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
                          : a.severity === "warning"
                          ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                          : "bg-[#F6FAF7] text-slate-700 dark:bg-[#0B1613] dark:text-slate-300"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {a.severity === "critical" && (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                        )}
                        <span>{a.message}</span>
                      </div>
                      <span className="shrink-0 text-[11px] opacity-65">
                        {new Date(a.createdAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                  {alerts.length === 0 && (
                    <p className="text-xs text-slate-500">Belum ada catatan aktivitas.</p>
                  )}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: PERANGKAT SAYA (MULTI-DEVICE) */}
          {activeTab === "devices" && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Perangkat &amp; Rak Tanaman Saya
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kelola beberapa rak tanaman hias berbeda dalam satu akun. Tiap perangkat
                    memiliki profil tanaman &amp; token Blynk sendiri.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddDeviceModal(true)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Perangkat
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {devices.map((dev) => {
                  const preset = getPresetById(dev.plant_preset_id);
                  const isSelected = dev.id === selectedDevice?.id;
                  return (
                    <div
                      key={dev.id}
                      className={`rounded-3xl border bg-white p-5 shadow-sm transition dark:bg-[#11201C] ${
                        isSelected
                          ? "border-emerald-500 ring-2 ring-emerald-500/15"
                          : "border-[#E1ECE4] dark:border-[#1E352F]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-base font-bold text-slate-900 dark:text-white">
                            {dev.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {dev.location}
                          </div>
                        </div>
                        <span className="rounded-full bg-[#E8F5EE] px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          {preset.emoji} {dev.plant_name}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#F6FAF7] p-3 text-center text-xs dark:bg-[#0B1613]">
                        <div>
                          <div className="text-[11px] text-slate-500">Target RH</div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {dev.rh_low_on}–{dev.rh_high_off}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">Batas Suhu</div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            &le;{dev.temp_high_on}°C
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">Min Cahaya</div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {dev.lux_dark_threshold} Lux
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono">
                          Token: {dev.blynk_token_masked || "••••••••"}
                        </span>
                        <span>Server: {dev.blynk_server}</span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDeviceId(dev.id);
                            setActiveTab("dashboard");
                          }}
                          className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Buka Dashboard
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDeviceId(dev.id);
                            setShowPresetModal(true);
                          }}
                          className="rounded-xl border border-[#D4E6DA] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#1E352F] dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Ubah Tanaman
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDevice(dev)}
                          className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/40"
                          title="Hapus perangkat"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 3: RIWAYAT & ALARM */}
          {activeTab === "logs" && selectedDevice && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Riwayat Sensor &amp; Log Alarm — {selectedDevice.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rekaman pembacaan iklim mikro terakhir dan kejadian pengaman tangki air.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={!history.length}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#D4E6DA] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-[#1E352F] dark:bg-[#11201C] dark:text-slate-200"
                >
                  <Download className="h-4 w-4" />
                  Ekspor CSV
                </button>
              </div>

              <div className="overflow-x-auto rounded-3xl border border-[#E1ECE4] bg-white shadow-sm dark:border-[#1E352F] dark:bg-[#11201C]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E1ECE4] bg-[#F6FAF7] text-slate-600 dark:border-[#1E352F] dark:bg-[#0B1613] dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Waktu</th>
                      <th className="px-4 py-3 font-semibold">Suhu</th>
                      <th className="px-4 py-3 font-semibold">Udara</th>
                      <th className="px-4 py-3 font-semibold">Media</th>
                      <th className="px-4 py-3 font-semibold">Cahaya</th>
                      <th className="px-4 py-3 font-semibold">Air Tangki</th>
                      <th className="px-4 py-3 font-semibold">Aktuator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1ECE4] dark:divide-[#1E352F]">
                    {[...history].reverse().map((row, idx) => (
                      <tr key={row.id ?? idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                          {new Date(row.recordedAt).toLocaleTimeString("id-ID")}
                        </td>
                        <td className="px-4 py-2.5 font-semibold">{row.temperature.toFixed(1)}°C</td>
                        <td className="px-4 py-2.5 font-semibold">{row.humidity.toFixed(1)}%</td>
                        <td className="px-4 py-2.5 font-semibold">{row.soilMoisture}%</td>
                        <td className="px-4 py-2.5">{row.lux.toLocaleString("id-ID")} Lux</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              row.tankOk
                                ? "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                                : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            }`}
                          >
                            {row.tankOk ? "Aman" : "Habis"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-[11px] text-slate-500">
                          Pompa: {row.pumpOn ? "ON" : "OFF"} • Kipas: {row.fanOn ? "ON" : "OFF"} •
                          Lampu: {row.lampOn ? "ON" : "OFF"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[#E1ECE4] bg-white/95 py-2 backdrop-blur-md dark:border-[#1E352F] dark:bg-[#11201C]/95 lg:hidden">
        {[
          { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "devices", label: "Perangkat", icon: Cpu },
          { id: "logs", label: "Riwayat", icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as ActiveTab)}
              className={`flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-semibold ${
                active ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-semibold text-slate-500"
        >
          <LogOut className="h-5 w-5" />
          Keluar
        </button>
      </nav>

      {/* Modals */}
      {showPresetModal && selectedDevice && (
        <PlantPresetModal
          device={selectedDevice}
          onClose={() => setShowPresetModal(false)}
          onSave={handleSavePreset}
        />
      )}

      {showAddDeviceModal && (
        <DeviceFormModal
          onClose={() => setShowAddDeviceModal(false)}
          onCreate={handleCreateDevice}
        />
      )}
    </div>
  );
}
