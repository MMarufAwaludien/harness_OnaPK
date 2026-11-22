# Hermes Clone APK

Chat client Android untuk 9Router (endpoint OpenAI-compatible). Tampung di satu project Capacitor (WebView), satu file `www/index.html`, offline-first.

## Fitur
- Setup base URL, API Key, dan model (ditampilkan dari `GET /models`)
- Chat dikirim ke `POST /chat/completions` (OpenAI-compatible)
- Native HTTP via `CapacitorHttp` — bypass CORS agar 9Router (tanpa header CORS) tetap bisa diakses
- Simpan konfigurasi di `localStorage`

## Prasyarat build APK
- Node.js (sudah ada v24)
- JDK 17 (Android Studio / Adoptium)
- Android SDK (bangun via Android Studio)

## Cara build
```
cd "E:\Project APK chat bot"
npm install
npx cap add android
npx cap sync android
npx cap open android    # buka di Android Studio, lalu Build > Build Bundle(s)/APK(s) > Build APK(s)
```

Hasil APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## Catatan
- 9Router butuh API key valid; nama model harus sesuai apa yang diterima endpoint (perhatikan awalan `nvidia/` jika ada).
- `webview` WebView di Android bisa terblokir CORS oleh 9Router; `CapacitorHttp` (native) dipakai sebagai fallback otomatis.
