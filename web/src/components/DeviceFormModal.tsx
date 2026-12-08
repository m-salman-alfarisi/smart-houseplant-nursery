"use client";

import { useState } from "react";
import { Cpu, X } from "lucide-react";
import { PLANT_PRESETS } from "@/lib/plant-presets";

interface DeviceFormModalProps {
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    location: string;
    plant_preset_id: string;
    blynk_auth_token: string;
    blynk_server: string;
  }) => Promise<void>;
}

export function DeviceFormModal({ onClose, onCreate }: DeviceFormModalProps) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("Rak Indoor 2 Tingkat");
  const [plantPresetId, setPlantPresetId] = useState("orchid-phalaenopsis");
  const [blynkToken, setBlynkToken] = useState("");
  const [blynkServer, setBlynkServer] = useState("blynk.cloud");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !blynkToken.trim()) {
      setError("Nama perangkat dan Blynk Auth Token wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      await onCreate({
        name: name.trim(),
        location: location.trim(),
        plant_preset_id: plantPresetId,
        blynk_auth_token: blynkToken.trim(),
        blynk_server: blynkServer.trim() || "blynk.cloud",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan perangkat.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-[#DCEAE0] bg-white p-6 shadow-2xl dark:border-[#1E352F] dark:bg-[#11201C]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Tambah Perangkat / Rak Tanaman
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hubungkan simulasi Wokwi atau ESP32 fisik via Blynk Auth Token.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </div>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nama Rak / Perangkat
            </span>
            <input
              type="text"
              placeholder="Contoh: Rak Anggrek Bulan #1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Lokasi Penempatan
            </span>
            <input
              type="text"
              placeholder="Contoh: Teras Depan / Ruang Tamu"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Jenis Tanaman Hias (Preset Awal)
            </span>
            <select
              value={plantPresetId}
              onChange={(e) => setPlantPresetId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
            >
              {PLANT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.name} (RH {p.rhLowOn}-{p.rhHighOff}%, Suhu &lt;{p.tempHighOn}°C)
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Blynk Auth Token (dari Blynk.Cloud)
            </span>
            <input
              type="text"
              placeholder="Tempel BLYNK_AUTH_TOKEN milik perangkat Anda"
              value={blynkToken}
              onChange={(e) => setBlynkToken(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3.5 py-2.5 font-mono text-xs focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
              required
            />
            <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
              Token disimpan aman di database server dan tidak pernah diekspos ke browser.
            </span>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Server Region Blynk (Opsional)
            </span>
            <input
              type="text"
              value={blynkServer}
              onChange={(e) => setBlynkServer(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4E6DA] bg-white px-3.5 py-2 text-xs focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D4E6DA] px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#1E352F] dark:text-slate-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Hubungkan Perangkat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
