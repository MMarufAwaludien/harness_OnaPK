# Hermes Clone APK

Chat client Android untuk 9Router (endpoint OpenAI-compatible). Tampung di satu project Capacitor (WebView), satu file `www/index.html`, offline-first.

## Fitur
- Setup provider: **OpenAI-compatible** (9Router, Groq, dll), **OpenRouter**, **Anthropic/Claude** — pilih provider, tempel API key, model dideteksi dari `GET /models`
- Chat via `POST /chat/completions` (OpenAI-compatible) atau `POST /messages` (Anthropic), dikonversi otomatis oleh `chatOnce()`
- Native HTTP via `CapacitorHttp` — bypass CORS
- Multi-profil koneksi, multi-sesi riwayat, lampiran gambar
- **Memori lintas sesi** (`localStorage: hermes_brain`): tiap 3 pesan user, asisten mengekstrak fakta tahan lama + profil pengguna, lalu disuntik ke system prompt sesi berikutnya
- **Skill buatan sendiri**: otomatis sekali per sesi (≥8 pesan) atau tombol "Buat skill dari sesi ini"; skill aktif ikut masuk system prompt. Tombol 🧠 Otak = kelola memori (edit/hapus) + skill

## Test
```
node test.js     # 28 cek: routing provider, header, konversi gambar, merge memori, slug skill
```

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
