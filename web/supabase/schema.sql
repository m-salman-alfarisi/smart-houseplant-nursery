-- ============================================================================
-- SMART ORCHID NURSERY — SUPABASE SCHEMA & ROW LEVEL SECURITY (RLS)
-- Jalankan script ini sekali di Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Tabel Preset Tanaman Hias (Bawaan Sistem, bisa dibaca semua user)
create table if not exists public.plant_presets (
  id text primary key,
  name text not null,
  scientific_name text not null,
  description text not null,
  rh_low_on numeric(5,2) not null default 70.0,
  rh_high_off numeric(5,2) not null default 85.0,
  temp_high_on numeric(5,2) not null default 30.0,
  lux_dark_threshold numeric(8,2) not null default 300.0,
  lux_bright_warning numeric(8,2) not null default 15000.0,
  soil_dry_on numeric(5,2) not null default 45.0,
  soil_wet_off numeric(5,2) not null default 70.0,
  accent_color text not null default '#059669'
);

insert into public.plant_presets (
  id, name, scientific_name, description,
  rh_low_on, rh_high_off, temp_high_on, lux_dark_threshold, lux_bright_warning,
  soil_dry_on, soil_wet_off, accent_color
) values
  ('orchid-phalaenopsis', 'Anggrek Bulan', 'Phalaenopsis amabilis', 'Keiki & anggrek bulan menyukai kelembapan tinggi (70–90%) dengan sirkulasi udara sejuk.', 70, 85, 30, 300, 15000, 45, 70, '#059669'),
  ('monstera-aroid', 'Monstera / Aroid', 'Monstera deliciosa', 'Tanaman daun tropis yang menyukai cahaya tidak langsung sedang dan kelembapan 60–78%.', 60, 78, 31, 400, 20000, 40, 70, '#10B981'),
  ('aglonema', 'Aglonema', 'Aglaonema sp.', 'Tahan cahaya ruangan redup, ideal pada kelembapan 60–75% dan suhu di bawah 30°C.', 60, 75, 30, 250, 12000, 40, 68, '#16A34A'),
  ('calathea', 'Calathea', 'Goeppertia / Calathea', 'Sensitif terhadap udara kering & panas; butuh kelembapan stabil 65–82% dan teduh.', 65, 82, 29, 200, 10000, 55, 80, '#0D9488'),
  ('succulent-cactus', 'Sukulen / Kaktus', 'Cactaceae / Crassulaceae', 'Menyukai udara kering (35–50%), tahan suhu hangat, dan membutuhkan cahaya terang.', 35, 50, 35, 1000, 40000, 15, 38, '#D97706'),
  ('sirih-gading', 'Sirih Gading', 'Epipremnum aureum', 'Tanaman rambat indoor favorit rumah Indonesia; adaptif di cahaya redup dengan kelembapan 50–70%.', 50, 70, 31, 200, 15000, 35, 65, '#22C55E'),
  ('lidah-mertua', 'Lidah Mertua', 'Sansevieria / Dracaena trifasciata', 'Tanaman pembersih udara ruangan yang tangguh; menyukai kelembapan rendah–sedang (35–55%).', 35, 55, 34, 250, 30000, 18, 40, '#15803D'),
  ('janda-bolong', 'Janda Bolong', 'Monstera adansonii', 'Tanaman daun berlubang populer; membutuhkan kelembapan tropis 65–82% dan udara sejuk.', 65, 82, 30, 350, 18000, 45, 72, '#059669'),
  ('kuping-gajah', 'Kuping Gajah', 'Anthurium crystallinum', 'Tanaman daun beludru favorit kolektor Indonesia; butuh kelembapan tinggi (70–88%) dan teduh.', 70, 88, 29, 250, 12000, 50, 78, '#047857'),
  ('keladi-hias', 'Keladi Hias', 'Caladium bicolor', 'Daun bercorak cerah khas teras rumah Indonesia; menyukai lembap 65–82% dan cahaya cukup terang.', 65, 82, 31, 600, 22000, 50, 78, '#E11D48'),
  ('adenium-kamboja', 'Adenium / Kamboja Jepang', 'Adenium obesum', 'Tanaman hias berbunga & bonsai teras; tahan panas, suka udara kering dan sinar terang.', 40, 55, 35, 1200, 45000, 20, 42, '#DB2777'),
  ('peace-lily', 'Peace Lily', 'Spathiphyllum wallisii', 'Tanaman berbunga putih untuk ruang tamu indoor; menyukai kelembapan 60–80% dan cahaya lembut.', 60, 80, 30, 200, 12000, 48, 75, '#0EA5E9'),
  ('pakis-boston', 'Pakis Boston', 'Nephrolepis exaltata', 'Tanaman gantung klasik teras teduh Indonesia; sangat menyukai kabut halus & kelembapan 70–88%.', 70, 88, 29, 250, 12000, 55, 82, '#16A34A'),
  ('custom', 'Custom (Atur Sendiri)', 'Tanaman Hias Pilihan', 'Atur batas kelembapan, suhu, dan cahaya sesuai kebutuhan tanaman hias Anda.', 65, 80, 30, 300, 15000, 45, 70, '#2563EB')
on conflict (id) do nothing;

-- 2. Tabel Perangkat / Rak Tanaman (Multi-Device per Akun Pengguna)
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  location text default 'Rak Indoor',
  plant_preset_id text not null default 'orchid-phalaenopsis' references public.plant_presets(id),
  plant_name text not null default 'Anggrek Bulan',
  blynk_auth_token text not null,
  blynk_server text not null default 'blynk.cloud',
  rh_low_on numeric(5,2) not null default 70.0,
  rh_high_off numeric(5,2) not null default 85.0,
  temp_high_on numeric(5,2) not null default 30.0,
  lux_dark_threshold numeric(8,2) not null default 300.0,
  lux_bright_warning numeric(8,2) not null default 15000.0,
  soil_dry_on numeric(5,2) not null default 45.0,
  soil_wet_off numeric(5,2) not null default 70.0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_devices_user_id on public.devices(user_id);

-- 3. Tabel Riwayat Pembacaan Sensor (Untuk Grafik Tren)
create table if not exists public.sensor_logs (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  temperature numeric(5,2),
  humidity numeric(5,2),
  soil_moisture numeric(5,2),
  lux numeric(10,2),
  tank_ok boolean not null default true,
  pump_on boolean not null default false,
  fan_on boolean not null default false,
  lamp_on boolean not null default false,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_sensor_logs_device_time on public.sensor_logs(device_id, recorded_at desc);

-- 4. Tabel Log Alarm & Aktivitas (Fail-Safe Air Habis, Kontrol Manual, Perubahan Preset)
create table if not exists public.alert_logs (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  severity text not null check (severity in ('info', 'warning', 'critical')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_alert_logs_device_time on public.alert_logs(device_id, created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — ISOLASI DATA ANTAR AKUN PENGGUNA
-- ============================================================================
alter table public.plant_presets enable row level security;
alter table public.devices enable row level security;
alter table public.sensor_logs enable row level security;
alter table public.alert_logs enable row level security;

-- plant_presets: dapat dibaca siapa saja yang login (maupun anon)
drop policy if exists "Plant presets readable by all" on public.plant_presets;
create policy "Plant presets readable by all"
  on public.plant_presets for select
  using (true);

-- devices: hanya pemilik akun yang bisa membaca, menambah, mengubah, & menghapus
drop policy if exists "Users manage own devices" on public.devices;
create policy "Users manage own devices"
  on public.devices for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- sensor_logs: hanya pemilik device yang bisa membaca & menulis
drop policy if exists "Users read own sensor logs" on public.sensor_logs;
create policy "Users read own sensor logs"
  on public.sensor_logs for select
  using (
    exists (
      select 1 from public.devices d
      where d.id = sensor_logs.device_id and d.user_id = auth.uid()
    )
  );

drop policy if exists "Users insert own sensor logs" on public.sensor_logs;
create policy "Users insert own sensor logs"
  on public.sensor_logs for insert
  with check (
    exists (
      select 1 from public.devices d
      where d.id = sensor_logs.device_id and d.user_id = auth.uid()
    )
  );

-- alert_logs: hanya pemilik device yang bisa membaca & menulis
drop policy if exists "Users read own alert logs" on public.alert_logs;
create policy "Users read own alert logs"
  on public.alert_logs for select
  using (
    exists (
      select 1 from public.devices d
      where d.id = alert_logs.device_id and d.user_id = auth.uid()
    )
  );

drop policy if exists "Users insert own alert logs" on public.alert_logs;
create policy "Users insert own alert logs"
  on public.alert_logs for insert
  with check (
    exists (
      select 1 from public.devices d
      where d.id = alert_logs.device_id and d.user_id = auth.uid()
    )
  );
