# RULES — BTLB / LABOS (Brotowali The Last Boss) v0.2.3

Sumber tunggal aturan pengembangan, arsitektur, deployment Cloudflare, prosedur APK, protokol hemat token, dan template prompt untuk Cline.

> **Versi saat ini:** `APP_VERSION` = `0.2.3` (label/cache) · `SCHEMA_VERSION` = `2` (struktur state IndexedDB) · Versi IndexedDB `BTLB_Database` = **`1` (JANGAN dinaikkan)**. Keduanya tidak boleh saling menggantikan.

---

## 1. Protokol Hemat Token (WAJIB Sebelum Kirim Prompt)

### A. Langkah 0-Token di Terminal (Jalankan sendiri sebelum buka Cline)
1. **Pastikan folder kerja root** `C:\BTLB-App` dan cek status:
   ```cmd
   git status --short
   ```
2. **Cari lokasi kode dengan `git grep`** (selalu kecualikan `vendor/` agar tidak membanjiri output dengan `supabase.min.js`):
   ```cmd
   git --no-pager grep -n -e "kata_kunci" -- js/ ":!js/vendor/"
   ```
3. **Cek perubahan spesifik tanpa Cline:**
   ```cmd
   git --no-pager diff -- <path_file>
   git --no-pager show <commit> -- <path_file>
   ```
4. **Validasi sintaks lokal gratis setelah edit JS:**
   ```cmd
   node --check <path_file.js>
   ```

### B. Aturan Lampiran & Konteks (Anti-Boros)
- **Satu prompt = satu tugas kecil (1–3 file).** Pecah pekerjaan besar menjadi Batch A / B / C; jangan gabung audit + redesign + edit + deploy dalam satu sesi.
- **Sesi Cline baru per topik/batch.** Setelah satu batch selesai dan di-commit, mulai sesi Cline baru agar histori lama tidak ikut terkirim ulang.
- **Jangan lampirkan `repomix-output.xml` untuk edit kecil.** Gunakan `repomix-output.xml` hanya saat: (1) merancang fitur lintas modul, (2) audit arsitektur, atau (3) memperbarui `RULES.md` di akhir fase/rilis.
- **Jangan tempel seluruh file besar** (`lang.js`, `mesin.js`, `style.css`). Kirim nama file + nama fungsi/nomor baris relevan saja.
- **Cukup lampirkan 1 file aturan (`RULES.md` ini).** Jangan lampirkan file duplikat (`rules.md` + `RULES.md` + `PROMT.md` sekaligus).
- **Fokus eksekusi terarah di Cline:** minta Cline membaca hanya baris/fungsi target dan melakukan edit minimal *in-place* langsung di root `C:\BTLB-App`.
- **Larang Cline menjalankan perintah berat/boros** (`repomix`, `tests.html` berulang, `build-apk.ps1`, `wrangler deploy`, atau memindai `www/`, `site/app/`, `android/`, `js/vendor/`). Jalankan sendiri lewat CMD.
- **Batasi output Cline:** wajib edit *in-place* (tanpa menyalin ulang isi file ke chat) dan lapor maksimal 6–8 baris.
- **Commit per batch kecil** (`git add <file spesifik>`, bukan `git add .`) agar mudah rollback bila ada regresi.
- **Perbarui `repomix-output.xml` & `RULES.md` hanya di akhir fase/rilis**, dan kecualikan `js/vendor/**` di `repomix.config.json`.

---

## 2. Aturan Utama Saat Mengubah Kode

1. **Edit Eksklusif di Root (`C:\BTLB-App`):** Jangan pernah mengedit `www/`, `site/app/`, atau `android/` secara langsung saat pengembangan. Sinkronisasi hanya dilakukan saat tahap build/deploy.
2. **Fokus Tugas:** Ubah hanya yang diminta. Jangan merapikan, memformat ulang, atau mengganti nama kode di luar cakupan.
3. **Format Output Kode (Cline):** Edit minimal *in-place* langsung di file target; jangan tempel ulang seluruh isi file ke chat.
4. **Kontrak Global & Tanpa Bundler:** Semua file di `js/` adalah `<script>` biasa dalam lingkup global (**jangan gunakan `import`/`export`**).
5. **Lokalisasi Teks:** Semua teks UI wajib memakai `tx('kunci')` dan ditambahkan ke `LANG.id` **dan** `LANG.en` di `js/bahasa/lang.js`.
6. **Aturan Ekonomi:** Jangan *hardcode* angka ekonomi di UI/logika; baca dari `Economy.RULES` / fungsi `Economy.*` (`js/ekonomi/economy.js`).
7. **Penyimpanan Data:** Jangan pakai `localStorage` untuk data baru. Lewatkan semua akses baca/tulis lewat `BTLBDB` dan simpan perubahan lewat `save()` / `saveSoon()` / `commit()`.
8. **File & Pola Terlarang:**
   - Jangan sentuh `js/inti/db.js` tanpa instruksi eksplisit (versi IndexedDB tetap `1`).
   - Jangan ubah pola event `data-a` di `js/logika/aksi.js` tanpa diminta.
   - Jangan baca/ubah `js/vendor/supabase.min.js`.
9. **File JS Baru:** Wajib didaftarkan ke `index.html` (sesuai urutan dependensi) **dan** `SHELL_FILES` di `sw.js` (naikkan versi `CACHE_NAME`).
10. **Komentar Ringkas untuk `repomix --compress`:**
    - Baris 1 tiap file `.js` baru/diedit: `// @tugas: <ringkasan 1 baris>`.
    - Tepat di atas deklarasi fungsi tingkat atas baru/diedit: komentar 1 baris (tujuan, input utama, efek samping). Hindari komentar panjang di dalam blok `{ ... }`.
11. **Standar Selesai:** Jalankan `node --check <file>` untuk file JS yang berubah dan uji alur terkait di browser (Console bersih tanpa error; `capacitor.js 404` di versi web adalah normal). Pada akhir fase/rilis, pastikan `tests.html` hijau.

---

## 3. Arsitektur, Urutan Muat Script & Model Data (`v0.2.3`)

- **Visi:** SPA produktivitas bergaya game (*offline-first*, Vanilla JS, tanpa build tool) siap lintas platform (Capacitor Android/iOS), integrasi AI, dan sinkronisasi cloud/sosial.
- **Prinsip:** Logika inti (`Economy`) wajib *pure functions* tanpa ketergantungan DOM. `BTLBDB` memakai store `state` (`app_state`, `snapshot-migrasi`, kunci lama `main`, `account-state:<uid>`) dan store `photos` (ID lama untuk tamu, namespace UID untuk akun).
- **Aset Font & Transisi (`index.html` & `style.css`):** Google Fonts (`Lora`, `Nunito`, `Plus Jakarta Sans`, `Quicksand`, dipilih lewat `S.prefs.font` / `body[data-font]`). Efek tekan tombol (`:active` `scale(0.96)`), animasi modal/overlay (`dlgEnter`, `ovEnter`, `#cdlg.tut[open]`), dan dukungan `prefers-reduced-motion` sudah aktif.

### Urutan Muat Script (`index.html` dan `sw.js` harus sinkron)
`js/inti/db.js` → `capacitor.js` *(disuntik runtime Android)* → `js/inti/capacitor-plugins.js` → `js/pet/pet.js` → `js/ekonomi/economy.js` → `js/inti/konfig.js` → `js/bahasa/lang.js` → `js/ikon/ikon.js` → `js/data/skema.js` → `js/data/migrasi.js` → `js/data/penyimpanan.js` → `js/inti/weekly-ws.js` → `js/inti/akun.js` → `js/vendor/supabase.min.js` → `js/inti/supabase-config.js` → `js/inti/supabase-adapter.js` → `js/inti/kalender-sync.js` → `js/inti/notifikasi.js` → `js/logika/mesin.js` → `js/tampilan/tampil-inti.js` → `js/tampilan/tampil-quest.js` → `js/tampilan/tampil-relik.js` → `js/tampilan/tampil-shop.js` → `js/tampilan/tampil-profil.js` → `js/tampilan/tampil-setelan.js` → `js/tampilan/dialog.js` → `js/data/import/cadangan.js` → `js/logika/aksi.js` → `js/inti/boot.js`

**Ketergantungan wajib:**
- `js/data/penyimpanan.js` menjalankan `let S=fix(DEF())` saat muat → harus setelah `js/data/skema.js`.
- `js/tampilan/dialog.js` memakai `PAGE` (`skema.js`) dan memasang listener `<dialog>`.
- `js/tampilan/tampil-setelan.js` memanggil `tx()` saat muat.
- `js/inti/boot.js` selalu paling akhir.

### Konstanta & Peta File Inti
- `js/inti/konfig.js`: `KEY = 'labos.v1'`, `OLD_KEY = 'rasagame.v1'`, `LOCK_DAYS = 14`.
- `js/data/skema.js`: `LOG_MAX = 2500`, `PAGE = 25`, `STORY_MAX = 12000`, `BK_DAYS = 14`, `RLV = 3`, `INDUK_BOLEH`, `NOTE_MOODS`, `defaultRules()`, `normItems()`, `normQuest()`, `normYearStats()`, `normDeadline()`, `normRecurrence()`, `normExcludedDates()`, `normRemMin()`.
- `js/vendor/supabase.min.js`: `@supabase/supabase-js@2.120.0` (bundel lokal untuk offline-first; jangan diubah dan jangan dimasukkan ke Repomix).
- Layar & fitur utama:
  - `tampil-inti.js`: Beranda (`vHome`, `vMonsterActionRow`), overlay `#pomo-ov` & wake lock (`syncPomoSession`, `tickPomoOverlay`), pemilih bahasa awal `#lang-ov`.
  - `tampil-quest.js`: form layar penuh (`vFsLabos`, `vFsEvent`, `vFsQuest`, `vFsQuestSchedule`), daftar tingkat atas (`vQList`), detail hierarki (`vQuestDetail`), modal mulai Monster (`openMonsterStartModal`), Kalender Premium (`vCalendar`, `vCalendarLocked`).
  - `tampil-relik.js`: `vFsReliks` (3 slot), `vFsRelik`, `vFsRitual`, `vFsExamples`.
  - `tampil-shop.js`: `vShop`, `vJourney` (7 sub-tab), `story()` (Cerita Bulanku).
  - `tampil-profil.js`: Catatan bebas (`vNotesList`, `vFsNotes`) dan Profil (`vProfile`, editor ikon & baris).
  - `tampil-setelan.js`: `vAccountSettings`, `vContactSettings`, `vSettings`, `applyTheme`, `askNext`.
  - `dialog.js` / `aksi.js`: navigasi riwayat `<dialog>`, tutorial kontekstual (`maybeShowTutorial`, `maybeShowElementTutorial`), `shareBackupWithWeb`, penghapusan wadah (`containerDeleteChoicesMarkup`).

### Model Data Tersimpan (`S`, `SCHEMA_VERSION = 2`)
- **Identitas & Akun:** `v` (=2), `ownerUid`, `account{uid, email, displayName, isPremium, premiumType, bestWeeklyWs, currentWeeklyWs, lastSyncAt, gcalConnected, weeklyWsEvaluatedThrough}`, `lang`.
- **Progres & Konten:** `coins`, `quests[]`, `events[]` (acara kalender & perulangan), `relik[]` (maks 3, foto di `foto[]`), `chapters[]` (sumber tunggal LABOS: `aktif|completed|archived`, maks 1 `aktif`, berisi `bosIds[]`, `miniBosIds[]`, `relikIds[]`), `labos`/`labosArchive[]` (hanya untuk pra-migrasi v1 → v2), `notes[]` (`tags[]` dari `NOTE_MOODS`, `linkedQuestId` — catatan baru disimpan murni tanpa menaut otomatis ke quest), `profile{}`.
- **Ekonomi & Riwayat:** `shop[]`, `coinLog[]`, `buyLog[]`, `ledger[]`, `menunggu[]`, `dayLog{}` (maks 730 hari), `yearlyStats{}` (per tahun `YYYY` via `normYearStats()`), `lastDaily`, `lastBackup`.
- **Preferensi & Tampilan Tersimpan:** `theme{bg, pri}`, `prefs{petMode, petVariant, font}`, `pet`.
- **`economy`:** `kursGM`, `gmLockUntil`, `firstUsedAt`, `currentInflationPct`, `lastMondayEval`, `lastRL`, `rlv`, `actDay`, `dailyBalanceHistory[]`, `streak{last, n}`, `escrowCoins`, `escrowLogs[]`, `maxSeen`, `hariAktif`, `siklusEval`, `saranBeruntun`, `migrasiV1Selesai` (`pendingGmConfig` sudah dihapus; `pinId`/`pinGantiAt` otomatis direset ke `''` oleh `fix()` untuk kompatibilitas cadangan lama).
- **Hierarki Quest (`INDUK_BOLEH`):** `bos` (akar), `mini` (`bos`), `elite` (`bos`/`mini`), `monster` (`bos`/`mini`/`elite`), `daily` (akar; satu-satunya yang memakai `items[]`). Wajib bebas siklus & yatim.
- **Jadwal, Kalender & Sesi Monster:** Field jadwal/pengulangan (`reminderTime`, `gcalEventId`, `deadline`, `recurrence`, `excludedDates`, `remMin`), plus khusus `monster`: `sisaDetik`, `waktuSelesai`, `statusSesi` (`'idle'|'running'|'paused'`), serta mode timer hitung mundur / hitung naik (`durasiAktifMonster`).
- **State Tampilan (tidak disimpan):** `tab`, `setTab`, `filter`, `open`, `aturS`, `draft`, `nd`, `jTab/mo/yr/cbDay`, `qTab/calMo/calYr/calSel`, `shTab`, `bioOpen`, `pcq`, `ask`, `curQ`, `lbd`, `fs`, `fsStack`, `fsDepth`, `navStack`, `fokusMonsterId`, `noteEdit`.

---

## 4. Alur Sistem, Integrasi & Status Pengembangan

- **Alur Inti:** `boot()` → `BTLBDB.open/loadState` → migrasi atomik `migrasiState()` bila `v < SCHEMA_VERSION` (merekam `snapshot-migrasi` & cek invarian `cekInvarianState()`) → `S = fix(mg(stored))` → `dailyReset()` → `render()`. Mutasi UI selalu melalui `render()` atau `commit()`.
- **Navigasi & Fokus Monster:** Tab Quest menampilkan quest tingkat atas saja (`vQList`). Mengetuk wadah mendorong ID ke `navStack` (`vQuestDetail`). Form dari dalam induk mengunci tipe 1 tingkat di bawahnya dan mewarisi `tautanInfo()`. Monster diselesaikan lewat modal mulai → `#pomo-ov` (`mulaiMonster`, `jedaMonster`, `lanjutkanMonster`, `lanjutNantiMonster`, `selesaikanMonster` → `payMonster` + `Pet.markProud()`).
- **Ekonomi v2 Aktif:** Durasi Monster `5–60` menit (kelipatan 5, bayar sekali penuh tanpa plafon 600 menit/kuota Sulit); bonus Mini Bos (`bonusMini` / `bonusMiniLama`) & dividen Bos (`dividenBos`); Daily otomatis `20` (maks 5 prioritas ★) / `1` (non-prioritas), termasuk klaim kemarin H-1 (`payDailyYesterday`/`toggleDailyYesterday`); streak `rasioStreak`/`hitungBonusStreak`; Shop tanpa kuota mingguan/`pinId` (`hargaItemShop`); inflasi RL tiap 2 hari aktif + Saran Kurs (`evaluasiInflasi`, `cekSaranKurs`, `RLV=3`); `gmSave()` langsung mengunci 14 hari.
- **Akun, Pembayaran, Kalender & Notifikasi:**
  - *Supabase & Akun (`akun.js`, `supabase-adapter.js`):* isolasi state `account-state:<uid>` & foto per UID, debounce sync 800 ms + flush saat `visibilitychange`/`pagehide`, Web Lock refresh token, resolusi konflik merge/replace, logout aman tanpa menghapus progres lokal.
  - *Weekly WS & Lifetime Premium (`weekly-ws.js`):* ≥ 5 Daily & semua selesai per minggu Senin–Minggu; harga dasar USD 3, diskon 10% per rekor `bestWeeklyWs` (maks 50% / $1.50). Quote via RPC Supabase; checkout via Edge Function `create-polar-checkout`.
  - *Google Calendar (`kalender-sync.js`):* khusus Premium, OAuth **server-side** via Edge Function `google-calendar` (tanpa menyimpan token akses di klien; callback sementara lewat `btlb_gcal_callback` di `sessionStorage`), sinkronisasi idempoten dua arah (`syncCalendarIfReady`, `pullCalendarEvents`, `recordDeletedGcalId`), konversi dua arah Event ↔ Monster (tunggal/seri), edit/hapus seri, geser jadwal (`shiftSchedule`).
  - *Notifikasi (`notifikasi.js`):* multi-lapis khusus Premium — Android `LocalNotifications`, Web Notification API, Web Push (`PushManager`/VAPID + tabel Supabase `web_push_subscriptions` & `web_push_reminders`), dan toast dalam aplikasi.

### Ringkasan Progres Rilis
- `v0.3.1`: Ekonomi v2 (`economy.js` + `tests.html`), skema v2 + migrasi atomik, modularisasi `js/`, hierarki 4 tingkat, LABOS di `S.chapters`, Relik, tautan emosional, `story()`, mood Pet `care`.
- `v0.1.0`: Sesi fokus Monster (`sisaDetik`/`waktuSelesai`/`statusSesi`), `navStack` + `vQuestDetail`, `#pomo-ov`, kompatibilitas `v0.3.1`.
- `v0.1.1`: Ekonomi tanpa plafon 600 menit/kuota/pinId, Daily 20/1, catatan 8 mood multi-pilih (`NOTE_MOODS`), `S.yearlyStats`.
- `v0.1.2`: Tema kustom `bg`/`pri` + Hex, pemulihan simpan IndexedDB, rincian Daily di `story()`, edit hadiah GM reaktif, timer hitung naik & selesai awal.
- `v0.1.3` (fondasi cloud & kalender): Isolasi akun & foto, Supabase Google Sign-In, Weekly WS, quote/checkout Lifetime Premium (Polar), Google Calendar server-side, `S.events[]`, Monster berulang, `notifikasi.js` & Web Push, tutorial kontekstual.
- `v0.2.2`:
  - **Batch A (`4ef5bdb`, tag `0.2.2-ui-font-dan-penjelasan`):** pilihan font (`Lora`, `Nunito`, `Plus Jakarta Sans`, `Quicksand`), teks penjelasan UI, efek tekan tombol (`:active` `scale(0.96)`), transisi modal/overlay (`dlgEnter`, `ovEnter`, `#cdlg.tut[open]`), `prefers-reduced-motion`.
  - **Batch B (`c0194b4`, tag `0.2.2-batch-b`):** catatan baru murni (`linkedQuestId: ''`, tanpa auto-link), pembersihan ID di `bosIds`/`miniBosIds` saat quest dihapus (`delQuest`), pembaruan Cerita Bulanku (diganti "Hadiah dibeli", tombol Unduh `.md` & Bagikan/Kirim), dan penghapusan UI status quest (dropdown/label/filter diganti bar progres; logika inti & kompatibilitas data lama tetap utuh).
  - **Item tertunda:** (1) Perbaikan hitungan bos & tambah menu Edit/Hapus pada kartu **Arsip Babak Hidup (LABOS)**; (2) Transisi perpindahan antar layar/tab utama; (3) Penyeragaman awalan `./` di `site/app/index.html` — selesai di v0.2.3; (4) Regenerasi `repomix-output.xml` tanpa `js/vendor/**` — selesai di v0.2.3 (file sudah diregenerasi: 28 file, 20.395 token).
- `v0.2.3`: Revisi UI dan bahasa ID-EN, mode Solo/Tanpa tautan/ditebus, Shop default ID/EN, notifikasi lokal, nada mood berat di Journal, sapaan Home (`welcome_back`/`hisub` + catatan dukungan), pesan durasi Focus (`pomo_done_min`), pesan Pet (`pet_flow_note`/`pet_calm_note`), error tenang, serta penyeragaman path relatif `./`.

---

## 5. Aturan Baku Deployment Cloudflare (Wrangler CLI Only)

Wajib dipatuhi setiap kali memodifikasi website publik (`site/`) maupun versi web aplikasi (`root` → `www/` → `site/app/`):

1. **Struktur Direktori Publik (`./site`) & Sinkronisasi `www/`**
   - Aset website publik ada di `site/` (`index.html`, `style.css`, `terms.html`, `privacy.html`, `refund.html`), versi web aplikasi BTLB ada di subpath `site/app/`.
   - Karena `www/` ada di `.gitignore` dan `package.json` tidak memiliki skrip sync, lakukan salin bertahap **hanya file web yang valid** (`index.html`, `style.css`, `sw.js`, `manifest.json`, `gcal-callback.html`, folder `js/`, dan folder `assets/`) dari root → `www/` → `site/app/`.
   - **Larangan keras:** Jangan pernah menyalin file konfigurasi/proyek ke dalam `site/app/` (`package.json`, `package-lock.json`, `capacitor.config.json`, `repomix.config.json`, `repomix-output.xml`, `tests.html`, `.gitignore`) dan pastikan tidak ada folder duplikat bersarang (misal `site/app/js/js/`).
   ```cmd
   if exist www rmdir /s /q www
   mkdir www
   copy /Y index.html www\index.html
   copy /Y style.css www\style.css
   copy /Y sw.js www\sw.js
   copy /Y manifest.json www\manifest.json
   copy /Y gcal-callback.html www\gcal-callback.html
   robocopy js www\js /E /NFL /NDL /NJH /NJS /NC /NS /NP
   robocopy assets www\assets /E /XF .gitkeep /NFL /NDL /NJH /NJS /NC /NS /NP

   if not exist site\app mkdir site\app
   copy /Y www\index.html site\app\index.html
   copy /Y www\style.css site\app\style.css
   copy /Y www\sw.js site\app\sw.js
   copy /Y www\manifest.json site\app\manifest.json
   copy /Y www\gcal-callback.html site\app\gcal-callback.html
   robocopy www\js site\app\js /E /XD "C:\BTLB-App\www\js\js" /NFL /NDL /NJH /NJS /NC /NS /NP
   robocopy www\assets site\app\assets /E /NFL /NDL /NJH /NJS /NC /NS /NP
   if exist "site\app\js\js" rmdir /s /q "site\app\js\js"
   ```

2. **Aturan Path & Redirect Autentikasi Web**
   - Semua pemanggilan aset lokal di `site/app/index.html` wajib menggunakan path relatif (`./`).
   - `redirectTo` pada `signInWithOAuth` Supabase untuk platform web wajib menggunakan `window.location.origin + window.location.pathname` agar kembali ke `/app/index.html` setelah login Google, tanpa merusak deep link native Capacitor (`Capacitor.isNativePlatform()`).

3. **Wajib Deploy Langsung via Wrangler CLI (Tanpa Auto-Build GitHub)**
   - Dilarang mengandalkan *Cloudflare Workers Builds* otomatis dari GitHub maupun *empty commit* (sering gagal upload aset `code: 10013` atau salah branch).
   - Selalu gunakan `npx.cmd` (menghindari blokir *PowerShell Execution Policy* di Windows) dari root `C:\BTLB-App`:
     ```powershell
     npx.cmd wrangler deploy --name brotowali-the-last-boss --assets=./site --compatibility-date=2026-12-01
     ```
   - Deploy dianggap berhasil hanya jika terminal menampilkan `Deployed brotowali-the-last-boss` dan URL `https://brotowali-the-last-boss.btlbt.workers.dev` tanpa error.

4. **Sinkronisasi Repositori GitHub**
   - Setelah `npx.cmd wrangler deploy` sukses, jalankan `git add site/app` (hindari `git add .`), `git commit`, dan `git push` ke branch aktif agar GitHub selalu sama dengan versi tayang.

---

## 6. Prosedur Update Versi & Build APK Android

0. **Build otomatis:** Jalankan `.\build-apk.ps1` dari root (membersihkan `www/` terlebih dahulu, menyalin `index.html`, `style.css`, `sw.js`, `manifest.json`, `gcal-callback.html`, `js/`, dan `assets/` tanpa `.gitkeep` ke `www/`, menjalankan `npx.cmd cap sync android`, lalu `.\gradlew.bat assembleDebug`).
1. **Naikkan versi sebelum build:**
   - Di `android/app/build.gradle`: naikkan `versionCode` (`+1`) dan ubah `versionName` (misal `"0.2.2"`).
   - Samakan versi di `js/inti/konfig.js` (`APP_VERSION`), `sw.js` (`CACHE_NAME`), `package.json`, dan tampilan UI.
2. **Anti-Reset Data Pengguna:** Selalu gunakan *signing key* yang sama (`assembleDebug` untuk debug) dan **jangan pernah uninstall** APK lama di HP sebelum memasang versi baru agar IndexedDB tetap utuh.
3. **Manual & Rilis:** `npx cap sync android` di root → `.\gradlew.bat assembleDebug` di `android/` → output di `android/app/build/outputs/apk/debug/app-debug.apk`. Setelah teruji, perbarui `repomix-output.xml`, commit, dan beri tag rilis (`git tag -a vX.Y.Z -m "Rilis BTLB vX.Y.Z"`).

---

## 7. Template Prompt Siap-Pakai (Khusus Cline, Hemat Token)

> Ganti teks di `[...]`. Sebelum kirim, jalankan cek 0-token (`git grep`) sesuai Bagian 1.

### Template 1 — Audit / Diagnosa Bug Read-Only (Cline)
```text
Proyek BTLB v0.2.3 (root C:\BTLB-App). MODE AUDIT (JANGAN edit file).
Masalah: [jelaskan gejala singkat + file/baris dari git grep jika sudah ada].
Aturan: maks 2 pencarian, hanya baca folder js/ (abaikan www/, site/app/, android/, js/vendor/). Jangan jalankan perintah CLI/tes.
Output maks 8 baris: (1) file:baris penyebab, (2) akar masalah, (3) rencana perbaikan minimal & file yang perlu disentuh.
```

### Template 2 — Edit Kecil / Sub-Tugas (Cline, Default Harian)
```text
Proyek BTLB v0.2.3 (root C:\BTLB-App).
Kerjakan HANYA tugas ini: [1 tugas kecil spesifik].
Target file: [sebutkan 1-3 file + nama fungsi].
Aturan wajib:
- Edit minimal in-place HANYA di root; JANGAN sentuh www/, site/app/, android/, js/vendor/, js/inti/db.js, atau pola data-a (kecuali diminta).
- Tanpa import/export; teks UI via tx() ke LANG.id & LANG.en; angka ekonomi dari Economy.RULES; simpan via save()/saveSoon()/commit().
- Tambah komentar 1 baris di atas fungsi baru/diubah (dan pastikan @tugas ada di baris 1 file).
- Jangan jalankan repomix/build/deploy/tests.html. Cukup jalankan `node --check <file_diubah>`.
Laporan akhir maks 6 baris: daftar file, fungsi diubah, hasil node --check, dan catatan risiko (bila ada).
```

### Template 3 — Rencana Fitur Baru (Cline, Mode Rencana)
```text
Proyek BTLB v0.2.3 (root C:\BTLB-App). MODE RENCANA (JANGAN edit file).
Ide fitur: [jelaskan singkat].
Aturan: baca RULES.md [dan repomix-output.xml jika lintas modul]; abaikan www/, site/app/, android/, js/vendor/. Jangan jalankan perintah CLI/tes.
Output ringkas:
1. Pecah jadi batch kecil (1-3 file per batch: skema → logika → tampilan → bahasa/event).
2. Daftar file & nama fungsi yang ditambah/diubah per batch.
3. Risiko regresi dan kaitannya dengan arsitektur BTLB (offline-first, pure Economy, siap mobile/AI/sosial).
4. Draft prompt Template 2 untuk Batch 1.
```

### Template 4 — Sinkronisasi `RULES.md` Akhir Fase / Rilis (Cline)
```text
Proyek BTLB (root C:\BTLB-App).
Baru selesai rilis/fase [X] (ringkasan perubahan: [daftar singkat]).
Baca `RULES.md` (atau `docs/RULES.md`) dan `repomix-output.xml` terbaru (abaikan js/vendor/, www/, site/app/, android/).
Edit minimal in-place pada file RULES agar sinkron (versi, urutan muat script, model data, integrasi, status rilis, item tertunda) dan tetap ringkas (riwayat lama 1 baris per versi).
Jangan jalankan perintah CLI/build/deploy atau tempel ulang isi RULES ke chat. Laporan akhir maks 6 baris berisi daftar bagian yang diperbarui.
```