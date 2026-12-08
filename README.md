# Simulasi Wokwi — Smart Orchid Nursery (ESP32)

Folder ini berisi seluruh file yang dibutuhkan untuk mensimulasikan sistem **Smart Orchid Nursery** di **Wokwi Simulator** (Web maupun VS Code) sekaligus siap diunggah ke perangkat keras fisik melalui **Arduino IDE**.

## Daftar File
- `sketch.ino` — Kode program utama ESP32 (mendukung mode simulasi & mode hardware fisik).
- `diagram.json` — Skema rangkaian Wokwi lengkap (ESP32, DHT22, RTC, Sensor Cahaya, Float Switch, 3 Relay + LED Indikator).
- `libraries.txt` — Daftar library untuk Wokwi Library Manager.
- `wokwi.toml` — Konfigurasi opsional untuk ekstensi Wokwi for VS Code.

## Penyesuaian Komponen di Wokwi Simulator
Karena Wokwi belum menyediakan komponen bawaan untuk beberapa modul fisik, digunakan padanan yang fungsionalnya identik:

| Komponen Fisik (Laporan) | Komponen di Wokwi (`diagram.json`) | Keterangan |
| :--- | :--- | :--- |
| ESP32 DevKit WROOM-32 | `board-esp32-devkit-c-v4` | Pin GPIO identik |
| Sensor DHT22 | `wokwi-dht22` | GPIO 4 |
| Modul RTC DS3231 | `wokwi-ds1307` | I2C GPIO 21 (SDA) & 22 (SCL), alamat sama `0x68` |
| Sensor Cahaya BH1750 | `wokwi-photoresistor-sensor` (LDR) | GPIO 34 (dikonversi ke nilai **Lux** secara otomatis di kode) |
| Water Level Float Switch | `wokwi-slide-switch` | GPIO 32 (`INPUT_PULLUP`): **Kiri = Air Aman**, **Kanan = Air Habis** |
| Relay 4-Channel + Pompa/Kipas/Lampu | 3x `wokwi-relay-module` + LED Biru/Hijau/Kuning | Ch-1 GPIO 26 (Pompa), Ch-2 GPIO 27 (Kipas), Ch-3 GPIO 25 (Lampu) |
| Indikator Darurat (Bonus) | LED Merah (`led_alarm`) | GPIO 33 — menyala saat air tangki habis |

## Cara Menjalankan Simulasi di Wokwi Web
1. Buka [wokwi.com/projects/new/esp32](https://wokwi.com/projects/new/esp32).
2. Salin isi `sketch.ino` ke tab **`sketch.ino`**.
3. Salin isi `diagram.json` ke tab **`diagram.json`**.
4. Klik tab **Library Manager** (atau buat tab **`libraries.txt`**) lalu salin isi `libraries.txt`.
5. Klik tombol **Start Simulation (Play)**.

## Skenario Pengujian Saat Simulasi Berjalan
1. **Uji Kelembapan (Pompa Mist):** Klik komponen **DHT22**, turunkan slider *Humidity* di bawah `70%` → **Relay 1 & LED Biru (POMPA MIST)** menyala. Naikkan ke `≥ 85%` → pompa mati otomatis.
2. **Uji Suhu (Kipas DC):** Klik **DHT22**, naikkan slider *Temperature* di atas `30°C` → **Relay 2 & LED Hijau (KIPAS DC)** menyala. Turunkan ke `≤ 29°C` → kipas mati.
3. **Uji Dry-Run Protection (Air Habis):** Saat pompa menyala, geser **Slide Switch (`float_sw`)** ke kanan → **Pompa langsung dikunci mati**, **LED Merah (ALARM AIR HABIS)** menyala, dan pesan darurat muncul di Serial Monitor.
4. **Uji Sensor Cahaya (Lampu Tanam):** Klik **Photoresistor (`ldr1`)**, turunkan slider *Lux* di bawah `300` → **Relay 3 & LED Kuning (LAMPU TANAM)** menyala.
5. **Uji Jadwal RTC Instan:** Ketik `TEST_RTC` di **Serial Monitor** lalu tekan Enter → simulasi jadwal penyiraman 30 detik aktif tanpa harus menunggu pukul `07:00` atau `16:30`.

## Beralih ke Hardware Fisik / Blynk Cloud
Di bagian paling atas `sketch.ino`:
- Ubah `#define SIMULATION_MODE false` saat mengunggah ke ESP32 fisik (otomatis beralih ke `BH1750`, `RTC_DS3231`, dan logika Relay Active Low).
- Ubah `#define ENABLE_BLYNK true` dan isi `BLYNK_TEMPLATE_ID`, `BLYNK_TEMPLATE_NAME`, serta `BLYNK_AUTH_TOKEN` untuk terhubung ke aplikasi Blynk di smartphone.
