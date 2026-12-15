# RULES — BTLB (Brotowali The Last Boss)

Panduan utama arsitektur dan aturan pengembangan lengkap proyek tersedia di [`docs/RULES.md`](docs/RULES.md). Bagian di bawah ini menetapkan aturan baku deployment web ke Cloudflare Workers yang wajib dipatuhi pada setiap modifikasi website atau aplikasi web.

## Aturan Baku Deployment Cloudflare (Wrangler CLI Only)

1. **Struktur Direktori Publik (`./site`) & Sinkronisasi `www/`**
   - Seluruh aset website publik berada di folder `site/` (`index.html`, `style.css`, `terms.html`, `privacy.html`, `refund.html`), sedangkan versi web aplikasi BTLB berada di subpath `site/app/`.
   - Setiap kali ada perubahan pada `www/`, salin **hanya file web yang valid** dari `www/` (`index.html`, `style.css`, `sw.js`, folder `js/`, dan folder `assets/`) ke `site/app/`.
   - **Larangan keras:** Jangan pernah menyalin file konfigurasi atau proyek dari root ke dalam `site/app/` (seperti `package.json`, `package-lock.json`, `capacitor.config.json`, `repomix.config.json`, `repomix-output.xml`, `tests.html`, atau `.gitignore`).

2. **Aturan Path & Redirect Autentikasi Web**
   - Semua pemanggilan aset di `site/app/index.html` wajib menggunakan path relatif (`./`).
   - Konfigurasi `redirectTo` pada `signInWithOAuth` Supabase untuk platform web wajib menggunakan `window.location.origin + window.location.pathname` agar pengguna kembali ke `/app/index.html` setelah login Google, tanpa merusak deep link native Capacitor (`Capacitor.isNativePlatform()`).

3. **Wajib Deploy Langsung via Wrangler CLI (Tanpa Auto-Build GitHub)**
   - Dilarang mengandalkan *Cloudflare Workers Builds* otomatis dari GitHub maupun *empty commit* karena sering gagal pada tahap upload aset statis (`code: 10013`) atau salah membaca branch.
   - Selalu gunakan `npx.cmd` (bukan `npx` biasa, untuk menghindari pemblokiran *PowerShell Execution Policy* di Windows) dengan perintah resmi berikut dari root `C:\BTLB-App`:
     ```powershell
     npx.cmd wrangler deploy --name brotowali-the-last-boss --assets=./site --compatibility-date=2026-12-01
     ```
   - Deployment dinyatakan berhasil hanya jika terminal menampilkan `Deployed brotowali-the-last-boss` beserta URL `https://brotowali-the-last-boss.btlbt.workers.dev` tanpa error.

4. **Sinkronisasi Repositori GitHub**
   - Setelah proses `npx.cmd wrangler deploy` selesai dan terverifikasi, tetap jalankan `git add`, `git commit`, dan `git push` ke branch kerja aktif agar kode di GitHub selalu sama dengan versi yang sedang tayang.
