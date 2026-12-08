"use client";

import { useState } from "react";
import { Check, Search, Sprout, X } from "lucide-react";
import { PLANT_PRESETS } from "@/lib/plant-presets";
import type { DeviceRecord } from "@/types/nursery";

interface PlantPresetModalProps {
  device: DeviceRecord;
  onClose: () => void;
  onSave: (payload: {
    plant_preset_id: string;
    plant_name: string;
    rh_low_on: number;
    rh_high_off: number;
    temp_high_on: number;
    lux_dark_threshold: number;
    lux_bright_warning: number;
    soil_dry_on: number;
    soil_wet_off: number;
  }) => Promise<void>;
}

export function PlantPresetModal({ device, onClose, onSave }: PlantPresetModalProps) {
  const [selectedId, setSelectedId] = useState(device.plant_preset_id);
  const [plantName, setPlantName] = useState(device.plant_name);
  const [rhLowOn, setRhLowOn] = useState(device.rh_low_on);
  const [rhHighOff, setRhHighOff] = useState(device.rh_high_off);
  const [tempHighOn, setTempHighOn] = useState(device.temp_high_on);
  const [luxDark, setLuxDark] = useState(device.lux_dark_threshold);
  const [luxBright, setLuxBright] = useState(device.lux_bright_warning);
  const [soilDryOn, setSoilDryOn] = useState(device.soil_dry_on ?? 45);
  const [soilWetOff, setSoilWetOff] = useState(device.soil_wet_off ?? 70);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredPresets = PLANT_PRESETS.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.scientificName.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  const selectPreset = (presetId: string) => {
    const preset = PLANT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedId(preset.id);
    if (preset.id !== "custom") {
      setPlantName(preset.name);
      setRhLowOn(preset.rhLowOn);
      setRhHighOff(preset.rhHighOff);
      setTempHighOn(preset.tempHighOn);
      setLuxDark(preset.luxDarkThreshold);
      setLuxBright(preset.luxBrightWarning);
      setSoilDryOn(preset.soilDryOn);
      setSoilWetOff(preset.soilWetOff);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        plant_preset_id: selectedId,
        plant_name: plantName.trim() || "Tanaman Hias",
        rh_low_on: Number(rhLowOn),
        rh_high_off: Math.max(Number(rhHighOff), Number(rhLowOn) + 5),
        temp_high_on: Number(tempHighOn),
        lux_dark_threshold: Number(luxDark),
        lux_bright_warning: Number(luxBright),
        soil_dry_on: Number(soilDryOn),
        soil_wet_off: Math.max(Number(soilWetOff), Number(soilDryOn) + 10),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#DCEAE0] bg-white p-6 shadow-2xl dark:border-[#1E352F] dark:bg-[#11201C]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Profil & Preset Tanaman Hias
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perubahan threshold otomatis disinkronkan ke Dashboard &amp; ESP32/Blynk (V11–V17).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Pencarian Cepat Tanaman */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari tanaman hias (misal: Sirih Gading, Lidah Mertua, Kuping Gajah, Keladi...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-[#D4E6DA] bg-[#F6FAF7] py-2 pl-10 pr-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613] dark:text-white"
            />
          </div>

          {/* Pilihan Preset Grid */}
          <div className="grid max-h-64 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {filteredPresets.map((preset) => {
              const active = selectedId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id)}
                  className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                    active
                      ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/40"
                      : "border-[#E1ECE4] bg-white hover:border-emerald-300 dark:border-[#1E352F] dark:bg-[#0D1A17]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {preset.emoji} {preset.name}
                    </span>
                    {active && <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                  </div>
                  <span className="text-[11px] italic text-slate-500 dark:text-slate-400">
                    {preset.scientificName}
                  </span>
                  <span className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                    RH {preset.rhLowOn}–{preset.rhHighOff}% • Media {preset.soilDryOn}–{preset.soilWetOff}% • Suhu &lt;{preset.tempHighOn}°C
                  </span>
                </button>
              );
            })}
          </div>

          {/* Kustomisasi Threshold */}
          <div className="rounded-2xl border border-[#E1ECE4] bg-[#F6FAF7] p-4 dark:border-[#1E352F] dark:bg-[#0B1613]">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Parameter Otomatisasi ESP32 (Dapat Disesuaikan)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nama Tanaman pada Rak Ini
                </span>
                <input
                  type="text"
                  value={plantName}
                  onChange={(e) => setPlantName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#11201C] dark:text-white"
                  required
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pompa ON jika RH &lt; (%) [V11]
                </span>
                <input
                  type="number"
                  min={15}
                  max={90}
                  value={rhLowOn}
                  onChange={(e) => setRhLowOn(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm dark:border-[#1E352F] dark:bg-[#11201C]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pompa OFF jika RH ≥ (%) [V12]
                </span>
                <input
                  type="number"
                  min={20}
                  max={98}
                  value={rhHighOff}
                  onChange={(e) => setRhHighOff(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm dark:border-[#1E352F] dark:bg-[#11201C]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Kipas ON jika Suhu &gt; (°C) [V13]
                </span>
                <input
                  type="number"
                  min={18}
                  max={45}
                  step="0.5"
                  value={tempHighOn}
                  onChange={(e) => setTempHighOn(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm dark:border-[#1E352F] dark:bg-[#11201C]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Lampu ON jika Gelap &lt; (Lux) [V14]
                </span>
                <input
                  type="number"
                  min={0}
                  max={20000}
                  step="50"
                  value={luxDark}
                  onChange={(e) => setLuxDark(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm dark:border-[#1E352F] dark:bg-[#11201C]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Siram jika Media Kering &lt; (%) [V16]
                </span>
                <input
                  type="number"
                  min={5}
                  max={85}
                  value={soilDryOn}
                  onChange={(e) => setSoilDryOn(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm dark:border-[#1E352F] dark:bg-[#11201C]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Stop / Anti-Busuk Akar ≥ (%) [V17]
                </span>
                <input
                  type="number"
                  min={15}
                  max={98}
                  value={soilWetOff}
                  onChange={(e) => setSoilWetOff(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3 py-2 text-sm dark:border-[#1E352F] dark:bg-[#11201C]"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D4E6DA] px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#1E352F] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Menyinkronkan..." : "Simpan & Sinkronkan ke ESP32"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
