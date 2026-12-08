"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SensorLogPoint } from "@/types/nursery";

interface MicroclimateChartProps {
  data: SensorLogPoint[];
}

export function MicroclimateChart({ data }: MicroclimateChartProps) {
  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#D4E6DA] text-sm text-slate-500 dark:border-[#1E352F] dark:text-slate-400">
        Belum ada data histori sensor. Mulai simulasi Wokwi untuk merekam tren.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#059669" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="rhGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="soilGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#B45309" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#B45309" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.22} />
          <XAxis
            dataKey="timeLabel"
            tick={{ fontSize: 11, fill: "#64748B" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="temp"
            domain={[15, 45]}
            tick={{ fontSize: 11, fill: "#059669" }}
            axisLine={false}
            tickLine={false}
            unit="°"
          />
          <YAxis
            yAxisId="rh"
            orientation="right"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: "#0EA5E9" }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              borderRadius: "14px",
              border: "1px solid #D4E6DA",
              backgroundColor: "rgba(255,255,255,0.96)",
              color: "#0F172A",
              fontSize: "12px",
              boxShadow: "0 10px 25px -5px rgba(0,0,0,0.08)",
            }}
          />
          <Area
            yAxisId="temp"
            type="monotone"
            dataKey="temperature"
            name="Suhu (°C)"
            stroke="#059669"
            strokeWidth={2.5}
            fill="url(#tempGrad)"
          />
          <Area
            yAxisId="rh"
            type="monotone"
            dataKey="humidity"
            name="Kelembapan Udara (%)"
            stroke="#0EA5E9"
            strokeWidth={2.3}
            fill="url(#rhGrad)"
          />
          <Area
            yAxisId="rh"
            type="monotone"
            dataKey="soilMoisture"
            name="Kelembapan Media (%)"
            stroke="#B45309"
            strokeWidth={2.3}
            fill="url(#soilGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
