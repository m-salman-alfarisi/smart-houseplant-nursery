# Smart Houseplant Nursery — Web Dashboard (Next.js + Vercel + Supabase + Blynk)

Aplikasi website multi-pengguna untuk memantau dan mengontrol sistem **Smart Houseplant Nursery** (Anggrek Bulan serta tanaman hias rumahan lain seperti *Monstera, Aglonema, Calathea, Sirih Gading, Lidah Mertua, Sukulen/Kaktus*, dan *Custom*) yang terhubung dengan simulasi **Wokwi ESP32** melalui **Blynk Cloud**.

## Fitur Utama
- **Multi-Akun & Multi-Perangkat (Supabase Auth + RLS):** Tiap akun pengguna hanya dapat melihat dan mengontrol rak tanaman miliknya sendiri.
- **Server-Side Proxy ke Blynk Cloud:** `BLYNK_AUTH_TOKEN` disimpan di database server dan tidak pernah terekspos ke browser.
- **Preset Tanaman Hias Dinamis:** Mengganti jenis tanaman di dashboard otomatis menyinkronkan batas RH, Suhu, dan Cahaya ke ESP32 melalui Virtual Pin `V11–V14`.
- **Fail-Safe Dry-Run Protection:** Banner darurat merah + tombol pompa terkunci otomatis (baik di ESP32 maupun di server/UI) saat air tangki habis.
- **Botanical Light + Dark Mode & Mode Demo Instan:** Siap digunakan presentasi walaupun tanpa akun Supabase/Blynk.

## Cara Setup & Deploy ke Vercel

### 1. Setup Database Supabase
1. Buat proyek gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, salin seluruh isi `supabase/schema.sql`, lalu klik **Run**.
3. Ambil `Project URL` dan `anon public key` dari **Project Settings → API**.

### 2. Setup Blynk Cloud & Wokwi
1. Buat Template di [blynk.cloud](https://blynk.cloud) dan tambahkan Datastream Virtual Pin:
   - `V0` (Double - Suhu), `V1` (Double - RH), `V2` (Double - Lux)
   - `V3` (Int 0/1 - Tangki Aman), `V4` (Int 0/1 - Pompa Status), `V5` (Int 0/1 - Pompa Manual)
   - `V6` (Int 0/1 - Kipas Status), `V7` (Int 0/1 - Lampu Status)
   - `V8` (Int 0/1 - Kipas Manual), `V9` (Int 0/1 - Lampu Manual), `V10` (Int 0/1 - Uji Jadwal 30s)
   - `V11` (Double - RH ON), `V12` (Double - RH OFF), `V13` (Double - Suhu Kipas), `V14` (Double - Lux Gelap)
2. Di `../sketch.ino`, ubah `#define ENABLE_BLYNK true` lalu isi `BLYNK_TEMPLATE_ID`, `BLYNK_TEMPLATE_NAME`, dan `BLYNK_AUTH_TOKEN`.

### 3. Jalankan Lokal / Deploy ke Vercel
```bash
cp .env.example .env.local
# Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```
Untuk deploy ke **Vercel**, import folder `Smart_Orchid_Nursery/web` sebagai *Root Directory*, masukkan kedua environment variable Supabase, lalu klik **Deploy**.
