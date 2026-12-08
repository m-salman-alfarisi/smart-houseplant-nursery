/*
 * ============================================================================
 * SMART ORCHID NURSERY
 * Sistem Otomatisasi Iklim Mikro, Penyiraman, dan Keamanan Tangki Air
 * Berbasis IoT (ESP32 / Arduino IDE) untuk Pengembangbiakan Anggrek Bulan
 * ============================================================================
 * Universitas Bina Darma - Praktikum Pemrograman Platform Khusus (MID)
 *
 * Fitur Utama:
 * 1. Pemantauan Suhu & Kelembapan Udara (DHT22 - GPIO 4)
 * 2. Pemantauan Intensitas Cahaya (BH1750 I2C / LDR di Wokwi - GPIO 34)
 * 3. Deteksi Ketersediaan Air & Dry-Run Protection (Float Switch - GPIO 32)
 * 4. Penjadwalan Penyiraman Presisi (RTC DS3231 / DS1307 I2C - GPIO 21, 22)
 * 5. Kendali Otomatis Pompa Mist (Relay Ch-1 - GPIO 26), Kipas DC (Relay Ch-2
 *    - GPIO 27), dan Lampu Tanam Opsional (Relay Ch-3 - GPIO 25)
 * 6. Integrasi IoT Blynk (opsional, aktifkan ENABLE_BLYNK jika token siap)
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 1. KONFIGURASI MODE (UBAH SESUAI KEBUTUHAN)
// ----------------------------------------------------------------------------
#define SIMULATION_MODE true   // true = Wokwi Simulator | false = Hardware Fisik
#define ENABLE_BLYNK    false  // true = Hubungkan ke Blynk IoT Cloud

// Kredensial Blynk (isi jika ENABLE_BLYNK = true)
#define BLYNK_TEMPLATE_ID   "TMPLxxxxxx"
#define BLYNK_TEMPLATE_NAME "Smart Houseplant Nursery"
#define BLYNK_AUTH_TOKEN    "YourAuthTokenHere"

// Kredensial Wi-Fi
#if SIMULATION_MODE
  const char* WIFI_SSID = "Wokwi-GUEST";
  const char* WIFI_PASS = "";
#else
  const char* WIFI_SSID = "Nama_WiFi_Anda";
  const char* WIFI_PASS = "Password_WiFi_Anda";
#endif

// ----------------------------------------------------------------------------
// 2. LIBRARY
// ----------------------------------------------------------------------------
#include <Wire.h>
#include <WiFi.h>
#include <DHT.h>
#include <RTClib.h>

#if !SIMULATION_MODE
  #include <BH1750.h>
#endif

#if ENABLE_BLYNK
  #define BLYNK_PRINT Serial
  #include <BlynkSimpleEsp32.h>
#endif

// ----------------------------------------------------------------------------
// 3. ALOKASI PIN (SESUAI TABEL WIRING LAPORAN)
// ----------------------------------------------------------------------------
#define PIN_DHT        4   // Sensor DHT22 (Suhu & Kelembapan)
#define PIN_I2C_SDA    21  // Bus I2C (RTC & BH1750)
#define PIN_I2C_SCL    22  // Bus I2C (RTC & BH1750)
#define PIN_FLOAT_SW   32  // Water Level Float Switch (INPUT_PULLUP)
#define PIN_LDR_AO     34  // Pengganti BH1750 di Wokwi (Analog Input)
#define PIN_SOIL_AO    35  // Sensor Kelembapan Media/Tanah (Capacitive / Potentiometer Wokwi)

#define PIN_RELAY_PUMP 26  // Relay Kanal 1: Pompa Air Pengabutan (Mist)
#define PIN_RELAY_FAN  27  // Relay Kanal 2: Kipas DC 12V Sirkulasi
#define PIN_RELAY_LAMP 25  // Relay Kanal 3: Lampu Tanam / Grow Light (Opsional)
#define PIN_LED_ALARM  33  // LED Indikator Darurat (Air Tangki Habis)

// Logika Relay:
// - Modul Relay Wokwi (wokwi-relay-module) bersifat Active HIGH
// - Modul Relay 4-Channel fisik umumnya bersifat Active LOW
#if SIMULATION_MODE
  #define RELAY_ON  HIGH
  #define RELAY_OFF LOW
#else
  #define RELAY_ON  LOW
  #define RELAY_OFF HIGH
#endif

// ----------------------------------------------------------------------------
// 4. PARAMETER THRESHOLD OTOMATISASI (DINAMIS - BISA DISINKRONKAN DARI WEB)
// Default: Anggrek Bulan (Phalaenopsis)
// ----------------------------------------------------------------------------
float humidityLowOn     = 70.0;    // V11: Nyalakan pompa jika RH < threshold
float humidityHighOff   = 85.0;    // V12: Matikan pompa jika RH >= threshold

float tempHighOn        = 30.0;    // V13: Nyalakan kipas jika Suhu > threshold
float tempLowOff        = 29.0;    // Otomatis tempHighOn - 1.0 (hysteresis)

float luxDarkThreshold  = 300.0;   // V14: Terlalu gelap -> nyalakan Lampu Tanam
float luxBrightWarning  = 15000.0; // Terlalu terang -> peringatan cahaya berlebih

float soilDryOn         = 45.0;    // V16: Nyalakan pompa jika Kelembapan Media < threshold
float soilWetOff        = 70.0;    // V17: Stop/Tahan siram jika Kelembapan Media >= threshold (Anti-Busuk Akar)

// Kalibrasi Capacitive Soil Moisture Sensor v1.2/v2.0 (Mode Hardware Fisik)
const int SOIL_AIR_ADC   = 3200;   // Nilai ADC di udara kering (0%)
const int SOIL_WATER_ADC = 1450;   // Nilai ADC di air (100%)

// Jadwal penyiraman otomatis (RTC): 07:00 dan 16:30 selama 30 detik
const int SCHEDULE_1_HOUR   = 7;
const int SCHEDULE_1_MINUTE = 0;
const int SCHEDULE_2_HOUR   = 16;
const int SCHEDULE_2_MINUTE = 30;
const int SCHEDULE_DURATION_SEC = 30;

// Konstanta LDR Wokwi (sesuai atribut default wokwi-photoresistor-sensor)
const float LDR_GAMMA = 0.7;
const float LDR_RL10  = 50.0; // kOhm pada 10 lux

// ----------------------------------------------------------------------------
// 5. OBJEK SENSOR & VARIABEL GLOBAL
// ----------------------------------------------------------------------------
DHT dht(PIN_DHT, DHT22);

#if SIMULATION_MODE
  RTC_DS1307 rtc;
#else
  RTC_DS3231 rtc;
  BH1750 lightMeter;
#endif

bool rtcAvailable    = false;
bool bh1750Available = false;

// State Aktuator & Logika
bool tankEmpty          = false;
bool prevTankEmpty      = false;
bool pumpHumidityActive = false;
bool pumpSoilActive     = false;
bool pumpScheduleActive = false;
bool overwateringLock   = false;
bool manualPumpOverride = false;
bool manualFanOverride  = false;
bool manualLampOverride = false;
bool fanActive          = false;
bool lampActive         = false;

// Simulasi tes jadwal instan via Serial Monitor ("TEST_RTC")
bool testScheduleActive     = false;
unsigned long testSchedEnd  = 0;

unsigned long lastSampleMs  = 0;
const unsigned long SAMPLE_INTERVAL_MS = 2000; // Sampling tiap 2 detik

// ----------------------------------------------------------------------------
// 6. FUNGSI PEMBANTU (HELPER)
// ----------------------------------------------------------------------------
float readLightLux() {
#if SIMULATION_MODE
  // Konversi ADC ESP32 (12-bit: 0-4095) pada wokwi-photoresistor-sensor ke Lux
  int analogValue = analogRead(PIN_LDR_AO);
  float voltage = (analogValue / 4095.0) * 3.3;

  if (voltage <= 0.005) return 100000.0; // Sangat terang
  if (voltage >= 3.295) return 0.0;      // Gelap total

  float resistance = 10000.0 * voltage / (3.3 - voltage);
  float lux = pow((LDR_RL10 * 1000.0 * pow(10.0, LDR_GAMMA)) / resistance, (1.0 / LDR_GAMMA));
  return lux;
#else
  if (!bh1750Available) return -1.0;
  return lightMeter.readLightLevel();
#endif
}

String getLightStatus(float lux) {
  if (lux < 0) return "ERROR";
  if (lux < luxDarkThreshold) return "GELAP (Lampu ON)";
  if (lux > luxBrightWarning) return "TERLALU TERANG";
  return "IDEAL";
}

float readSoilMoisturePercent() {
  long sum = 0;
  const int samples = 10;
  for (int i = 0; i < samples; i++) {
    sum += analogRead(PIN_SOIL_AO);
    delay(2);
  }
  int avgAdc = sum / samples;

#if SIMULATION_MODE
  // Wokwi Potentiometer: 0..4095 dipetakan langsung ke 0..100%
  float pct = (avgAdc / 4095.0) * 100.0;
#else
  // Capacitive Soil Moisture Sensor bersifat terbalik (ADC tinggi = kering)
  float pct = map(avgAdc, SOIL_AIR_ADC, SOIL_WATER_ADC, 0, 100);
#endif
  if (pct < 0.0) pct = 0.0;
  if (pct > 100.0) pct = 100.0;
  return pct;
}

void setPump(bool state) {
  // Pengaman keras (Fail-Safe): Pompa TIDAK PERNAH boleh menyala saat air habis
  if (tankEmpty) {
    digitalWrite(PIN_RELAY_PUMP, RELAY_OFF);
    return;
  }
  digitalWrite(PIN_RELAY_PUMP, state ? RELAY_ON : RELAY_OFF);
}

void setFan(bool state) {
  digitalWrite(PIN_RELAY_FAN, state ? RELAY_ON : RELAY_OFF);
}

void setLamp(bool state) {
  digitalWrite(PIN_RELAY_LAMP, state ? RELAY_ON : RELAY_OFF);
}

void sendEmergencyNotification() {
  Serial.println(F("============================================================"));
  Serial.println(F("[DARURAT / FAIL-SAFE] AIR TANGKI HABIS!"));
  Serial.println(F("-> Pompa Air DIKUNCI MATI (Dry-Run Protection Aktif)."));
  Serial.println(F("-> Segera isi ulang wadah penampungan air 2 Liter!"));
  Serial.println(F("============================================================"));

#if ENABLE_BLYNK
  if (Blynk.connected()) {
    Blynk.logEvent("tank_empty", "DARURAT: Air Tangki Habis! Pompa dikunci mati.");
  }
#endif
}

void handleSerialCommands() {
  if (!Serial.available()) return;

  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  cmd.toUpperCase();

  if (cmd == "TEST_RTC") {
    testScheduleActive = true;
    testSchedEnd = millis() + (SCHEDULE_DURATION_SEC * 1000UL);
    Serial.println(F("[CMD] Simulasi Jadwal Penyiraman RTC aktif selama 30 detik!"));
  } else if (cmd == "PUMP_ON") {
    manualPumpOverride = true;
    Serial.println(F("[CMD] Override Manual Pompa: ON (tunduk pada proteksi air)."));
  } else if (cmd == "PUMP_OFF" || cmd == "AUTO") {
    manualPumpOverride = false;
    testScheduleActive = false;
    Serial.println(F("[CMD] Kembali ke mode OTOMATIS penuh."));
  } else if (cmd == "HELP") {
    Serial.println(F("Perintah Serial: TEST_RTC | PUMP_ON | PUMP_OFF | AUTO"));
  }
}

#if ENABLE_BLYNK
// Sinkronkan kontrol manual & threshold preset tanaman saat ESP32 terhubung
BLYNK_CONNECTED() {
  Serial.println(F("[BLYNK] Terhubung! Menyinkronkan Virtual Pins V5, V8, V9, V11-V14, V16-V17..."));
  Blynk.syncVirtual(V5, V8, V9, V11, V12, V13, V14, V16, V17);
}

// V5: Override Manual Pompa Mist (tetap tunduk pada fail-safe tangki air)
BLYNK_WRITE(V5) {
  manualPumpOverride = (param.asInt() == 1);
  Serial.print(F("[BLYNK] Override Pompa: "));
  Serial.println(manualPumpOverride ? F("ON") : F("AUTO/OFF"));
}

// V8: Override Manual Kipas DC
BLYNK_WRITE(V8) {
  manualFanOverride = (param.asInt() == 1);
  Serial.print(F("[BLYNK] Override Kipas: "));
  Serial.println(manualFanOverride ? F("ON") : F("AUTO/OFF"));
}

// V9: Override Manual Lampu Tanam
BLYNK_WRITE(V9) {
  manualLampOverride = (param.asInt() == 1);
  Serial.print(F("[BLYNK] Override Lampu: "));
  Serial.println(manualLampOverride ? F("ON") : F("AUTO/OFF"));
}

// V10: Pemicu Uji Jadwal Penyiraman 30 Detik dari Dashboard Web
BLYNK_WRITE(V10) {
  if (param.asInt() == 1) {
    testScheduleActive = true;
    testSchedEnd = millis() + (SCHEDULE_DURATION_SEC * 1000UL);
    Serial.println(F("[BLYNK] Uji Jadwal Penyiraman 30 detik dipicu dari Web!"));
    Blynk.virtualWrite(V10, 0);
  }
}

// V11-V14: Sinkronisasi Threshold Dinamis dari Preset Tanaman Hias di Web
BLYNK_WRITE(V11) {
  float val = param.asFloat();
  if (val >= 10.0 && val <= 95.0) {
    humidityLowOn = val;
    Serial.print(F("[BLYNK] Threshold RH ON diperbarui: < "));
    Serial.print(humidityLowOn);
    Serial.println(F("%"));
  }
}

BLYNK_WRITE(V12) {
  float val = param.asFloat();
  if (val >= 15.0 && val <= 100.0) {
    humidityHighOff = val;
    Serial.print(F("[BLYNK] Threshold RH OFF diperbarui: >= "));
    Serial.print(humidityHighOff);
    Serial.println(F("%"));
  }
}

BLYNK_WRITE(V13) {
  float val = param.asFloat();
  if (val >= 15.0 && val <= 50.0) {
    tempHighOn = val;
    tempLowOff = tempHighOn - 1.0;
    Serial.print(F("[BLYNK] Threshold Suhu Kipas diperbarui: > "));
    Serial.print(tempHighOn);
    Serial.println(F(" C"));
  }
}

BLYNK_WRITE(V14) {
  float val = param.asFloat();
  if (val >= 0.0 && val <= 50000.0) {
    luxDarkThreshold = val;
    Serial.print(F("[BLYNK] Threshold Cahaya Gelap diperbarui: < "));
    Serial.print(luxDarkThreshold);
    Serial.println(F(" Lux"));
  }
}

BLYNK_WRITE(V16) {
  float val = param.asFloat();
  if (val >= 5.0 && val <= 90.0) {
    soilDryOn = val;
    Serial.print(F("[BLYNK] Threshold Media Kering diperbarui: < "));
    Serial.print(soilDryOn);
    Serial.println(F("%"));
  }
}

BLYNK_WRITE(V17) {
  float val = param.asFloat();
  if (val >= 15.0 && val <= 100.0) {
    soilWetOff = val;
    Serial.print(F("[BLYNK] Proteksi Anti-Busuk Akar diperbarui: >= "));
    Serial.print(soilWetOff);
    Serial.println(F("%"));
  }
}
#endif

// ----------------------------------------------------------------------------
// 7. SETUP
// ----------------------------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(200);

  Serial.println(F("\n============================================================"));
  Serial.println(F("  SMART HOUSEPLANT NURSERY - ESP32 IoT MICROCLIMATE SYSTEM"));
  Serial.println(F("============================================================"));
  Serial.print(F("Mode: "));
  Serial.println(SIMULATION_MODE ? F("WOKWI SIMULATOR") : F("HARDWARE FISIK"));

  // Inisialisasi Pin Input & Output
  pinMode(PIN_FLOAT_SW, INPUT_PULLUP);
  pinMode(PIN_SOIL_AO, INPUT);
  pinMode(PIN_RELAY_PUMP, OUTPUT);
  pinMode(PIN_RELAY_FAN, OUTPUT);
  pinMode(PIN_RELAY_LAMP, OUTPUT);
  pinMode(PIN_LED_ALARM, OUTPUT);

  // Pastikan seluruh aktuator mati saat awal booting
  digitalWrite(PIN_RELAY_PUMP, RELAY_OFF);
  digitalWrite(PIN_RELAY_FAN, RELAY_OFF);
  digitalWrite(PIN_RELAY_LAMP, RELAY_OFF);
  digitalWrite(PIN_LED_ALARM, LOW);

  // Inisialisasi Sensor DHT22
  dht.begin();
  Serial.println(F("[OK] Sensor DHT22 siap (GPIO 4)."));

  // Inisialisasi Bus I2C
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);

  // Inisialisasi RTC
  if (rtc.begin()) {
    rtcAvailable = true;
    Serial.println(F("[OK] Modul RTC I2C terdeteksi (0x68)."));
#if SIMULATION_MODE
    if (!rtc.isrunning()) {
      rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
    }
#else
    if (rtc.lostPower()) {
      rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
    }
#endif
  } else {
    Serial.println(F("[WARN] Modul RTC tidak terdeteksi! Penjadwalan dinonaktifkan."));
  }

  // Inisialisasi Sensor Cahaya
#if SIMULATION_MODE
  pinMode(PIN_LDR_AO, INPUT);
  Serial.println(F("[OK] Sensor Cahaya LDR Simulasi siap (GPIO 34 -> pengganti BH1750)."));
#else
  if (lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE)) {
    bh1750Available = true;
    Serial.println(F("[OK] Sensor BH1750 I2C terdeteksi (0x23)."));
  } else {
    Serial.println(F("[WARN] Sensor BH1750 tidak terdeteksi!"));
  }
#endif

  // Inisialisasi Wi-Fi / Blynk (Non-blocking jika Wi-Fi lambat agar sistem tetap jalan)
#if ENABLE_BLYNK
  Serial.println(F("[INFO] Menghubungkan ke Wi-Fi & Blynk IoT..."));
  Blynk.begin(BLYNK_AUTH_TOKEN, WIFI_SSID, WIFI_PASS);
#else
  Serial.print(F("[INFO] Menghubungkan Wi-Fi ("));
  Serial.print(WIFI_SSID);
  Serial.print(F(")"));
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 4000) {
    delay(250);
    Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print(F(" TERHUBUNG! IP: "));
    Serial.println(WiFi.localIP());
  } else {
    Serial.println(F(" OFFLINE (Mode Lokal + RTC tetap aktif)."));
  }
#endif

  Serial.println(F("Ketik 'HELP' di Serial Monitor untuk perintah uji cepat.\n"));
}

// ----------------------------------------------------------------------------
// 8. LOOP UTAMA
// ----------------------------------------------------------------------------
void loop() {
#if ENABLE_BLYNK
  Blynk.run();
#endif

  handleSerialCommands();

  unsigned long nowMs = millis();
  if (nowMs - lastSampleMs < SAMPLE_INTERVAL_MS) {
    return;
  }
  lastSampleMs = nowMs;

  // --- A. BACA SELURUH SENSOR ---
  float humidity     = dht.readHumidity();
  float temperature  = dht.readTemperature();
  float lux          = readLightLux();
  float soilMoisture = readSoilMoisturePercent();

  // Float Switch (INPUT_PULLUP):
  // LOW  (sakelar terhubung ke GND) -> Air Cukup / Aman
  // HIGH (sakelar terbuka)          -> Air Habis / Rendah
  tankEmpty = (digitalRead(PIN_FLOAT_SW) == HIGH);

  // Baca Waktu RTC
  int curHour = 0, curMin = 0, curSec = 0;
  char timeStr[16] = "--:--:--";
  if (rtcAvailable) {
    DateTime now = rtc.now();
    curHour = now.hour();
    curMin  = now.minute();
    curSec  = now.second();
    snprintf(timeStr, sizeof(timeStr), "%02d:%02d:%02d", curHour, curMin, curSec);
  }

  // Cek validitas DHT22
  bool dhtValid = (!isnan(humidity) && !isnan(temperature));
  if (!dhtValid) {
    Serial.println(F("[ERR] Gagal membaca sensor DHT22!"));
  }

  // --- B. LOGIKA KEAMANAN TANGKI AIR (DRY-RUN PROTECTION) ---
  if (tankEmpty) {
    digitalWrite(PIN_LED_ALARM, HIGH);
    pumpHumidityActive = false;
    pumpSoilActive = false;
    pumpScheduleActive = false;
    overwateringLock = false;
    setPump(false);

    if (!prevTankEmpty) {
      sendEmergencyNotification();
    }
  } else {
    digitalWrite(PIN_LED_ALARM, LOW);
    if (prevTankEmpty) {
      Serial.println(F("[INFO] Air tangki kembali AMAN. Proteksi pompa dibuka."));
    }

    // --- C. LOGIKA KELEMBAPAN UDARA & MEDIA TANAM (ANTI-BUSUK AKAR) ---
    overwateringLock = (soilMoisture >= soilWetOff);

    if (soilMoisture < soilDryOn) {
      pumpSoilActive = true;
    } else if (soilMoisture >= soilWetOff) {
      pumpSoilActive = false;
    }

    if (dhtValid) {
      if (humidity < humidityLowOn && !overwateringLock) {
        pumpHumidityActive = true;
      } else if (humidity >= humidityHighOff || overwateringLock) {
        pumpHumidityActive = false;
      }
    }

    // --- D. LOGIKA PENJADWALAN RTC (07:00 & 16:30 SELAMA 30 DETIK) ---
    bool onSchedule1 = (curHour == SCHEDULE_1_HOUR && curMin == SCHEDULE_1_MINUTE && curSec < SCHEDULE_DURATION_SEC);
    bool onSchedule2 = (curHour == SCHEDULE_2_HOUR && curMin == SCHEDULE_2_MINUTE && curSec < SCHEDULE_DURATION_SEC);

    if (testScheduleActive && nowMs >= testSchedEnd) {
      testScheduleActive = false;
      Serial.println(F("[CMD] Simulasi Jadwal Penyiraman RTC selesai (30 detik)."));
    }

    pumpScheduleActive = (rtcAvailable && (onSchedule1 || onSchedule2) && !overwateringLock) || testScheduleActive;

    // Eksekusi Pompa Air (Relay Ch-1)
    bool pumpState = (pumpHumidityActive || pumpSoilActive || pumpScheduleActive || manualPumpOverride);
    setPump(pumpState);
  }
  prevTankEmpty = tankEmpty;

  // --- E. LOGIKA SUHU & KIPAS DC 12V (RELAY CH-2) ---
  if (dhtValid) {
    if (temperature > tempHighOn) {
      fanActive = true;
    } else if (temperature <= tempLowOff) {
      fanActive = false;
    }
  }
  bool actualFanOn = fanActive || manualFanOverride;
  setFan(actualFanOn);

  // --- F. LOGIKA CAHAYA & LAMPU TANAM OPSIONAL (RELAY CH-3) ---
  if (lux >= 0 && lux < luxDarkThreshold) {
    lampActive = true;
  } else {
    lampActive = false;
  }
  bool actualLampOn = lampActive || manualLampOverride;
  setLamp(actualLampOn);

  // --- G. TELEMETRI KE SERIAL MONITOR & BLYNK ---
  bool actualPumpOn = (!tankEmpty) && (pumpHumidityActive || pumpSoilActive || pumpScheduleActive || manualPumpOverride);

  Serial.print(F("["));
  Serial.print(timeStr);
  Serial.print(F("] Suhu: "));
  Serial.print(dhtValid ? String(temperature, 1) : "ERR");
  Serial.print(F(" C | RH: "));
  Serial.print(dhtValid ? String(humidity, 1) : "ERR");
  Serial.print(F("% | Media: "));
  Serial.print(soilMoisture, 0);
  Serial.print(F("% | Cahaya: "));
  Serial.print(lux, 0);
  Serial.print(F(" Lux ("));
  Serial.print(getLightStatus(lux));
  Serial.print(F(") | Air: "));
  Serial.print(tankEmpty ? F("HABIS!") : F("AMAN"));
  Serial.print(F(" || Pompa: "));
  Serial.print(actualPumpOn ? F("ON") : F("OFF"));
  Serial.print(F(" | Kipas: "));
  Serial.print(actualFanOn ? F("ON") : F("OFF"));
  Serial.print(F(" | Lampu: "));
  Serial.println(actualLampOn ? F("ON") : F("OFF"));

#if ENABLE_BLYNK
  if (Blynk.connected()) {
    if (dhtValid) {
      Blynk.virtualWrite(V0, temperature);
      Blynk.virtualWrite(V1, humidity);
    }
    Blynk.virtualWrite(V2, lux);
    Blynk.virtualWrite(V3, tankEmpty ? 0 : 1); // 1 = Aman, 0 = Habis
    Blynk.virtualWrite(V4, actualPumpOn ? 1 : 0);
    Blynk.virtualWrite(V6, actualFanOn ? 1 : 0);
    Blynk.virtualWrite(V7, actualLampOn ? 1 : 0);
    Blynk.virtualWrite(V15, soilMoisture);
  }
#endif
}
