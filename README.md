# OnaPK

[![Build APK](https://github.com/MMarufAwaludien/harness_OnaPK/actions/workflows/apk.yml/badge.svg)](https://github.com/MMarufAwaludien/harness_OnaPK/actions/workflows/apk.yml)

Klien chat Android untuk endpoint AI **OpenAI-compatible** (9Router, Groq, OpenRouter, Anthropic). Satu project Capacitor, satu file `www/index.html` — tanpa framework, tanpa server.

APK debug dibangun otomatis oleh GitHub Actions pada setiap push ke `main`.

---

## Fitur

**Koneksi**
- Tiga jenis provider: OpenAI-compatible, OpenRouter, Anthropic (Claude) — base URL terisi otomatis, masih bisa diubah
- Deteksi model dari `GET /models`; isi manual bila endpoint tidak menyediakannya
- Multi-profil koneksi dengan penyimpanan terpisah (`localStorage: onapk_profile`)
- HTTP lewat `CapacitorHttp` (native) — bebas CORS di WebView, fallback otomatis ke `fetch`

**Percakapan**
- Multi-sesi dengan riwayat tersimpan, drawer riwayat, hapus per sesi
- Lampiran gambar (dikompres sebelum kirim) dan dokumen: PDF, DOCX, XLSX, PPTX, ODT, CSV, teks
- Tanpa streaming; balasan tampil utuh dengan indikator mengetik
- Tampilan dark, ikon SVG, aman untuk `safe-area` perangkat berponi

**Agen**
- Loop multi-langkah dengan lima tool:

  | Tool | Fungsi |
  |---|---|
  | `calculate` | Evaluasi ekspresi aritmetika |
  | `web_fetch` | Ambil isi URL, dibersihkan jadi teks |
  | `notes` | Catatan kerja dalam sesi |
  | `remember` | Simpan fakta ke memori lintas sesi |
  | `save_skill` | Simpan prosedur sebagai skill |

- **Memori lintas sesi** (`onapk_brain`): tiap 3 pesan pengguna, asisten mengekstrak fakta tahan lama + profil, lalu disuntik ke system prompt sesi berikutnya. Dapat diedit/dihapus dari panel Otak.
- **Skill**: dibuat otomatis sekali per sesi (≥ 8 pesan) atau manual lewat tombol "Buat skill dari sesi ini"; bisa juga diimpor dari `SKILL.md` (raw.githubusercontent.com, github.com, gist). Hanya skill aktif yang masuk prompt, maks 40.000 karakter total untuk semua skill aktif.

---

## Mulai cepat

### APK siap pasang
1. Buka tab **Actions** → workflow **Build APK** pada commit terbaru.
2. Unduh artifact `onapk-debug`.
3. Ekstrak `app-debug.apk`, pasang di perangkat (izinkan "instal dari sumber tidak dikenal").

### Build lokal
```bash
npm install
npx cap add android
npx cap sync android
npm run apk            # android/gradlew.bat assembleDebug
```
Atau buka di Android Studio: `npm run open`, lalu **Build → Build APK(s)**.

Prasyarat: Node.js 22+, JDK 21, Android SDK (via Android Studio).
Hasil: `android/app/build/outputs/apk/debug/app-debug.apk`.

### Menjalankan di browser
`www/index.html` bisa dibuka langsung, tetapi `fetch` diblokir CORS. Untuk uji fungsional penuh, jalankan di APK/emulator.

---

## Konfigurasi

| Provider | Base URL |
|---|---|
| OpenAI-compatible | `https://9router-production-eb35.up.railway.app/v1` |
| OpenRouter | `https://openrouter.ai/api/v1` |
| Anthropic | `https://api.anthropic.com/v1` |

Isi **Base URL** dan **API Key**, lalu klik **Deteksi** untuk mengisi daftar model. Nama model harus persis seperti yang diterima endpoint — awalan `nvidia/` pada 9Router sering menjadi penyebab 403.

---

## Test

```bash
node test.js        # 30 cek — routing provider, header, konversi gambar, merge memori, slug skill
node test-agent.js  # 21 cek — loop agen, parsing tool call, guard langkah, format trace
```

Keduanya berjalan tanpa dependensi tambahan dan tanpa jaringan.

---

## Struktur repo

```
www/index.html              seluruh aplikasi (UI + logika + gaya)
www/vendor/                 pustaka dokumen: JSZip, mammoth, pdf.js, SheetJS
test.js, test-agent.js      cek regresi tanpa framework
capacitor.config.json       appId, webDir, CapacitorHttp
.github/workflows/apk.yml   build APK debug + upload artifact
android/                    dihasilkan saat build (tidak di-commit)
```

---

## Catatan teknis

- `android/` sengaja diabaikan git; CI membuatnya ulang lewat `npx cap add android`, jadi tidak ada file generated yang bentrok.
- APK saat ini **debug dan belum ditandatangani** — cukup untuk pemakaian pribadi dan pengujian. Untuk distribusi, tambahkan keystore lewat GitHub Secrets.
- `appId` masih `com.glennz.hermesclone` dari nama proyek lama; mengganti `appId` membuat perangkat memasangnya sebagai paket baru.
- Endpoint harus mengizinkan permintaan dari WebView. Bila ditolak, periksa Base URL (`/v1` sering terlewat) dan validitas API key.
