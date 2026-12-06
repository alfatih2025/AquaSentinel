# AquaSentinel

**AquaSentinel AI — Sistem Filtrasi & Pemantauan Kualitas Air Cerdas (AIoT)**

Platform web riset dan pemantauan kualitas air berbasis Artificial Intelligence of Things (AIoT) untuk sistem filtrasi air 4 tahap, komunikasi perangkat IoT melalui MQTT WebSocket, visualisasi data telemetri real-time, serta analisis cerdas berbasis Google Gemini API (dengan fallback deterministik berbasis aturan/simulasi).

## Fitur Utama

- **Dashboard Intelijen Air**: Ringkasan parameter Kekeruhan (NTU), pH, TDS (ppm), dan Suhu (°C) inlet & outlet beserta grafik perbandingan dan tren waktu.
- **Pemantauan Air (Inlet vs Outlet)**: Komparasi langsung air baku dan air hasil filtrasi lengkap dengan perhitungan otomatis efisiensi penurunan kekeruhan.
- **Sistem Filtrasi 4 Tahap Interaktif**: Visualisasi aliran air dan status media filtrasi (Spons Kasar + Kerikil, Pasir Silika, Kartrid Sedimen Polipropilena, dan Karbon Aktif Granular / GAC) serta kontrol mode otomatis/manual.
- **Kecerdasan AI**: Evaluasi telemetri melalui backend serverless Google Gemini API dengan fallback transparan apabila kunci API belum tersedia.
- **Analitik, Riwayat & Manajemen Perangkat**: Grafik tren historis, ekspor CSV, manajemen perangkat MQTT WebSocket, dan preferensi ambang batas notifikasi.

## Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu isi `GEMINI_API_KEY` jika ingin mengaktifkan analisis Google Gemini di server.
3. Jalankan server pengembangan (Express + Vite pada port 3000):
   ```bash
   npm run dev
   ```

## Variabel Lingkungan (Environment Variables)

- `GEMINI_API_KEY` *(opsional, sisi server)*: Kunci Google Gemini API untuk endpoint `/api/analyze`.
- `VITE_MQTT_BROKER_URL` *(opsional, sisi klien)*: URL broker MQTT WebSocket default (dapat juga diatur langsung di halaman Pengaturan).

## Deploy ke Netlify

Proyek ini sudah dilengkapi `netlify.toml` dan `netlify/functions/` (`health.ts` & `analyze.ts`) sehingga endpoint `/api/health` dan `/api/analyze` berjalan langsung di Netlify Functions:

1. Hubungkan repositori GitHub ini ke Netlify (**Add new site -> Import an existing project**).
2. Konfigurasi build otomatis terbaca dari `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
3. (Opsional) Tambahkan `GEMINI_API_KEY` di **Site configuration -> Environment variables** pada dashboard Netlify agar fitur AI Intelligence menggunakan model Gemini secara penuh.
4. Deploy situs.
