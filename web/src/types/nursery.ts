export interface PlantPreset {
  id: string;
  name: string;
  scientificName: string;
  description: string;
  rhLowOn: number;
  rhHighOff: number;
  tempHighOn: number;
  luxDarkThreshold: number;
  luxBrightWarning: number;
  soilDryOn: number;
  soilWetOff: number;
  accentColor: string;
  emoji: string;
}

export interface DeviceRecord {
  id: string;
  user_id?: string;
  name: string;
  location: string;
  plant_preset_id: string;
  plant_name: string;
  blynk_auth_token?: string;
  blynk_token_masked?: string;
  blynk_server: string;
  rh_low_on: number;
  rh_high_off: number;
  temp_high_on: number;
  lux_dark_threshold: number;
  lux_bright_warning: number;
  soil_dry_on: number;
  soil_wet_off: number;
  created_at?: string;
}

export interface TelemetrySnapshot {
  online: boolean;
  temperature: number;
  humidity: number;
  soilMoisture: number;
  lux: number;
  tankOk: boolean;
  tankPercent: number;
  pumpOn: boolean;
  fanOn: boolean;
  lampOn: boolean;
  manualPump: boolean;
  manualFan: boolean;
  manualLamp: boolean;
  recordedAt: string;
  source: "blynk" | "demo";
  error?: string;
}

export interface SensorLogPoint {
  id?: number;
  timeLabel: string;
  recordedAt: string;
  temperature: number;
  humidity: number;
  soilMoisture: number;
  lux: number;
  tankOk: boolean;
  pumpOn: boolean;
  fanOn: boolean;
  lampOn: boolean;
}

export interface AlertLogItem {
  id: string | number;
  severity: "info" | "warning" | "critical";
  message: string;
  createdAt: string;
}

export interface HealthAssessment {
  status: "ideal" | "warning" | "critical";
  label: string;
  summary: string;
}
