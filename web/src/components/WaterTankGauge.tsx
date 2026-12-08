"use client";

import { ShieldAlert, ShieldCheck } from "lucide-react";

interface WaterTankGaugeProps {
  tankOk: boolean;
  tankPercent: number;
}

export function WaterTankGauge({ tankOk, tankPercent }: WaterTankGaugeProps) {
  const clampedPct = Math.max(0, Math.min(100, Math.round(tankOk ? tankPercent : 0)));
  const fillHeight = tankOk ? Math.max(20, clampedPct) : 14;

  return (
    <div className="flex items-center gap-3.5">
      {/* Visual SVG Tangki Air Vertikal (Tetap seperti sebelumnya + indikator persentase) */}
      <div
        className={`relative h-20 w-14 shrink-0 overflow-hidden rounded-2xl border-2 transition-colors ${
          tankOk
            ? "border-sky-300 bg-sky-50/70 dark:border-sky-700/80 dark:bg-sky-950/40"
            : "border-red-400 bg-red-50/80 dark:border-red-700 dark:bg-red-950/40"
        }`}
      >
        {/* Tutup tangki atas */}
        <div className="absolute inset-x-3 top-1 z-10 h-1 rounded-full bg-slate-300/70 dark:bg-slate-600/70" />

        {tankOk ? (
          <div
            style={{ height: `${fillHeight}%` }}
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-sky-500 to-cyan-400/90 transition-all duration-500"
          >
            <svg
              className="animate-wave absolute -top-2 left-0 h-3 w-[200%] fill-cyan-400/90"
              viewBox="0 0 120 12"
              preserveAspectRatio="none"
            >
              <path d="M0,6 C15,12 30,0 45,6 C60,12 75,0 90,6 C105,12 120,0 120,6 L120,12 L0,12 Z" />
            </svg>
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-0 h-[14%] animate-pulse bg-red-500/80" />
        )}
      </div>

      {/* Status teks + Persentase */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`text-2xl font-bold tracking-tight ${
              tankOk ? "text-slate-900 dark:text-white" : "text-red-600 dark:text-red-400"
            }`}
          >
            {clampedPct}%
          </span>
          <span
            className={`text-xs font-bold ${
              tankOk ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
            }`}
          >
            {tankOk ? "Aman" : "HABIS!"}
          </span>
        </div>
        <div
          className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            tankOk
              ? "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300"
              : "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300"
          }`}
        >
          {tankOk ? (
            <>
              <ShieldCheck className="h-3.5 w-3.5" />
              Tangki Siap
            </>
          ) : (
            <>
              <ShieldAlert className="h-3.5 w-3.5" />
              Pompa Dikunci
            </>
          )}
        </div>
      </div>
    </div>
  );
}
