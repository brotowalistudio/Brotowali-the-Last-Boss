# RULES — BTLB / LABOS (Brotowali The Last Boss) v1.1.6

Satu sumber aturan pengembangan, arsitektur, deployment Cloudflare, prosedur APK, protokol hemat token, dan template prompt universal (berlaku untuk OpenCode, Cline, maupun tool AI coding lain).

> **Versi saat ini (stabil):** `APP_VERSION` = `1.1.6` (`versionCode` `12`, `CACHE_NAME` = `btlb-v1.1.6-pwa-1`, branch `BTLB-1.1.6`) · `SCHEMA_VERSION` = `2` (struktur state IndexedDB) · Versi IndexedDB `BTLB_Database` = **`1` (JANGAN dinaikkan)**. Ketiganya tidak boleh saling menggantikan.
> **Catatan hemat token untuk AI:** Untuk tugas bug/edit kode harian, cukup pakai **Bagian 1–3** dan lewati **Bagian 5–6** kecuali tugas menyangkut deploy, APK, rilis, atau file JS baru.

---

## 1. Alur Wajib Hemat Token (Cek Baris → Prompt Akurat → Eksekusi)

### A. Tahap 0 — Cek Baris Sendiri (0 Token, sebelum buka AI)
Jalankan dari root `C:\BTLB-App`:
1. Cek status repo:
   ```cmd
   git status --short
   ```
2. Cari file & nomor baris (selalu kecualikan `js/vendor/`):
   ```cmd
   git --no-pager grep -n -e "kata_kunci" -- js/ index.html ":!js/vendor/"
   ```
3. Ambil cuplikan baris target saja (contoh baris 110–145; jalan di CMD/PowerShell/Git Bash):
   ```cmd
   node -e "const fs=require('fs'),a=fs.readFileSync('js/path/file.js','utf8').split(/\r?\n/),s=110,e=145;for(let i=s;i<=Math.min(e,a.length);i++)console.log(i+': '+a[i-1])"
   ```
4. Cek perubahan spesifik / diff lokal:
   ```cmd
   git --no-pager diff -- <path_file>
   git --no-pager show <commit> -- <path_file>
   ```
5. Validasi sintaks gratis setelah AI selesai mengedit JS:
   ```cmd
   node --check <path_file.js>
   ```

### B. Tahap 1 — Susun Prompt Akurat
- **Satu prompt = satu tugas kecil (1–3 file).** Pecah kerja besar menjadi Batch A / B / C; jangan gabung audit + redesign + edit + deploy dalam satu sesi.
- Setiap prompt eksekusi wajib menyebut 4 hal: **(1) target `file:baris` / nama fungsi**, **(2) perilaku sekarang vs diinginkan**, **(3) batasan larangan**, **(4) batas panjang laporan**.
- Kalau cuplikan baris sudah ada tapi ragu merumuskan instruksi, jalankan **Template 0** dulu — jangan menyuruh agen menebak isi repo.

### C. Aturan Keras Context & Lampiran (Berlaku untuk User & AI Agent)
- **Sesi baru per topik/batch.** Setelah satu batch selesai dan di-commit, buka sesi baru agar histori lama tidak ikut terkirim ulang.
- **Wajib baca rentang baris (`±30–50` baris sekitar target).** Dilarang membaca penuh file besar (`lang.js`, `mesin.js`, `tampil-quest.js`, `style.css`) kecuali diminta eksplisit.
- **Maksimal 2 pencarian (`grep`/find)** per tugas; jangan membaca ulang file yang sama dalam satu sesi.
- **Jangan lampirkan `repomix-output.xml` untuk edit kecil.** Pakai hanya saat: (1) merancang fitur lintas modul, (2) audit arsitektur, atau (3) memperbarui `RULES.md` di akhir rilis. Catatan: `repomix-output.xml` terkompresi (`⋮----`) sehingga **tidak memuat nomor baris maupun isi fungsi** — verifikasi baris tetap ke file asli.
- **Cukup lampirkan 1 file aturan (`RULES.md` ini).** Jangan lampirkan file aturan duplikat.
- **Larang AI menjalankan perintah berat / memindai folder hasil build:** dilarang menjalankan `repomix`, `tests.html` berulang, `build-apk.ps1`, `wrangler deploy`, atau memindai `www/`, `site/app/`, `android/`, `js/vendor/`. Jalankan sendiri di terminal.
- **Edit minimal *in-place* (tanpa menyalin ulang isi file ke chat).** Laporan akhir maksimal 6–8 baris.
- **Commit per batch kecil** (`git add <file spesifik>`, bukan `git add .`).
- **Perbarui `repomix-output.xml` & `RULES.md` hanya di akhir fase/rilis** (kecualikan `js/vendor/**` di `repomix.config.json`).

---

## 2. Aturan Utama Saat Mengubah Kode

1. **Edit Eksklusif di Root (`C:\BTLB-App`):** Jangan pernah edit `www/`, `site/app/`, atau `android/` langsung. Sinkronisasi hanya dilakukan saat build/deploy (Bagian 5–6).
2. **Fokus Tugas:** Ubah hanya yang diminta. Jangan merapikan, memformat ulang, atau mengganti nama kode di luar cakupan.
3. **Format Output:** Edit minimal *in-place* di file target; jangan tempel ulang seluruh isi file ke chat.
4. **Kontrak Global & Tanpa Bundler:** Semua file di `js/` adalah `<script>` biasa dalam lingkup global (**jangan gunakan `import`/`export`**).
5. **Lokalisasi Teks:** Semua teks UI wajib memakai `tx('kunci')` dan ditambahkan ke `LANG.id` **dan** `LANG.en` di `js/bahasa/lang.js`.
6. **Aturan Ekonomi:** Jangan *hardcode* angka ekonomi di UI/logika; baca dari `Economy.RULES` / fungsi `Economy.*` (`js/ekonomi/economy.js`, wajib pure functions tanpa ketergantungan DOM).
7. **Penyimpanan Data:** Jangan pakai `localStorage` untuk data baru. Lewatkan semua akses baca/tulis lewat `BTLBDB` dan simpan perubahan lewat `save()` / `saveSoon()` / `commit()`.
8. **File & Pola Terlarang (tanpa instruksi eksplisit):**
   - `js/inti/db.js` (versi IndexedDB tetap `1`).
   - Pola event `data-a` di `js/logika/aksi.js`.
   - `js/vendor/supabase.min.js`.
9. **File JS Baru:** Wajib didaftarkan ke `index.html` (sesuai urutan dependensi di Bagian 3) **dan** `SHELL_FILES` di `sw.js` (naikkan `CACHE_NAME`).
10. **Aturan Standar Komentar (Wajib Dipatuhi):**
    - Baris 1 tiap file `.js`: `// @tugas: <ringkasan 1 baris peran file>`. (Kecuali file terlarang pada poin 8.)
    - Tepat di atas setiap fungsi tingkat atas: 1 baris tegas menjelaskan fungsi di bawahnya dengan format: `// <tujuan langsung fungsi> — input: <utama> — efek: <samping>` (tulis `input:` atau `efek:` hanya bila relevan; jangan mengarang).
    - Di dalam blok `{ ... }`: hapus komentar naratif/basa-basi; pertahankan hanya fakta guard/invarian teknis masa kini dalam 1 baris singkat.
    - Larangan mutlak di seluruh komentar kode: kata fase/batch/tahap/versi (`Fase`, `Batch`, `Tahap`, `v0.x.x`, dll.), narasi riwayat/perubahan (`sudah diubah`, `diperbaiki`, `sebelumnya`, `tadinya`, `diganti dari`, `baru ditambah`, `versi lama`, `revisi`, `refactor`, dll.), serta kalimat panjang/basa-basi. Semua riwayat perubahan hanya di Git commit log dan Bagian 6 `RULES.md`.
11. **Standar Selesai:** `node --check <file>` lolos dan uji alur terkait di browser (Console bersih; `capacitor.js 404` di versi web normal). Akhir fase/rilis: pastikan `tests.html` hijau.

---

## 3. Arsitektur, Urutan Muat Script & Model Data (`v1.1.6`)

- **Visi & Prinsip:** SPA produktivitas bergaya game (*offline-first*, Vanilla JS, tanpa build tool) siap lintas platform (Capacitor Android/iOS), AI, dan cloud/sosial. `Economy` wajib pure functions tanpa DOM. `BTLBDB` memakai store `state` (`app_state`, `snapshot-migrasi`, kunci lama `main`, `account-state:<uid>`) dan store `photos` (ID lama untuk tamu, namespace UID untuk akun).
- **Aset Font & Transisi (`index.html` & `style.css`):** Google Fonts (`Lora`, `Nunito`, `Plus Jakarta Sans`, `Quicksand` via `S.prefs.font` / `body[data-font]`). Efek tekan `:active` `scale(0.96)`, animasi modal/overlay (`dlgEnter`, `ovEnter`, `#cdlg.tut[open]`), transisi layar/tab utama, dan `prefers-reduced-motion` aktif.

### Urutan Muat Script (`index.html` & `sw.js` wajib sinkron)
`js/inti/db.js` → `capacitor.js` *(runtime Android)* → `js/inti/capacitor-plugins.js` → `js/pet/pet.js` → `js/ekonomi/economy.js` → `js/inti/konfig.js` → `js/bahasa/lang.js` → `js/ikon/ikon.js` → `js/data/skema.js` → `js/data/migrasi.js` → `js/data/penyimpanan.js` → `js/inti/weekly-ws.js` → `js/inti/akun.js` → `js/vendor/supabase.min.js` → `js/inti/supabase-config.js` → `js/inti/supabase-adapter.js` → `js/inti/kalender-sync.js` → `js/inti/notifikasi.js` → `js/logika/mesin.js` → `js/tampilan/tampil-inti.js` → `js/tampilan/tampil-quest.js` → `js/tampilan/tampil-relik.js` → `js/tampilan/tampil-shop.js` → `js/tampilan/tampil-profil.js` → `js/tampilan/tampil-setelan.js` → `js/tampilan/dialog.js` → `js/data/import/cadangan.js` → `js/logika/aksi.js` → `js/inti/boot.js`

**Ketergantungan wajib:** `penyimpanan.js` setelah `skema.js` (`let S=fix(DEF())`); `dialog.js` setelah `skema.js` (`PAGE` & listener `<dialog>`); `tampil-setelan.js` setelah `lang.js` (`tx()`); `boot.js` selalu paling akhir.

### Konstanta & Peta File Inti
- **Konfig, Skema & Data:** `js/inti/konfig.js` (`APP_VERSION = '1.1.6'`, `APP_VERSION_CODE = 12`, `VERSION_CHECK_URL`, `SCHEMA_VERSION = 2`, `KEY = 'labos.v1'`, `OLD_KEY = 'rasagame.v1'`, `LOCK_DAYS = 14`, `SPEC_FLAGS`) · `js/data/skema.js` (`LOG_MAX = 2500`, `PAGE = 25`, `STORY_MAX = 12000`, `BK_DAYS = 14`, `RLV = 3`, `INDUK_BOLEH`, `NOTE_MOODS`, `defaultRules()`, `normItems()`, `normQuest()`, `normYearStats()`, `normDeadline()`, `normRecurrence()`, `normExcludedDates()`, `normRemMin()`, `fix()`) · `js/data/migrasi.js` (`migrasiV1keV2`, `cekInvarianState`) · `js/data/penyimpanan.js` (`S`, `save`, `saveSoon`, foto) · `js/data/import/cadangan.js` (`imp`, `applyMerge`).
- **Vendor:** `js/vendor/supabase.min.js` (`@supabase/supabase-js@2.120.0`, bundel lokal — jangan diubah/diindeks).
- **Layar & Fitur Utama:**
  - `tampil-inti.js`: Beranda (`vHome`, `vMonsterActionRow`), overlay `#pomo-ov` & wake lock (`syncPomoSession`, `tickPomoOverlay`), pemilih bahasa `#lang-ov`.
  - `tampil-quest.js`: form layar penuh (`vFsLabos`, `vFsEvent`, `vFsQuest`, `vFsQuestSchedule`), `vQList`, `vQuestDetail`, `openMonsterStartModal`, Kalender (`vCalendar`).
  - `tampil-relik.js`: `vFsReliks` (3 slot), `vFsRelik`, `vFsRitual`, `vFsExamples`.
  - `tampil-shop.js`: `vShop` (tombol beli `.shop-buy` hanya ikon koin + angka, `min-width: 92px`, `aria-label` deskriptif), `vJourney` (7 sub-tab termasuk Arsip Babak Hidup LABOS), `story()` (Cerita Bulanku), `chapterStory()`.
  - `tampil-profil.js`: Catatan bebas (`vNotesList`, `vFsNotes`), Profil (`vProfile`, editor ikon & baris).
  - `tampil-setelan.js`: `vAccountSettings`, `vContactSettings`, `vSettings`, `applyTheme`, `askNext`.
  - `dialog.js` / `aksi.js`: riwayat `<dialog>`, tutorial (`openTutorialDeck` — 21 deck, 36 slide; `maybeShowTutorial`), `shareBackupWithWeb`, `containerDeleteChoicesMarkup`.
- **Peringatan Komentar Batas Bagian:** Baris paling akhir `ikon.js`, `mesin.js`, `tampil-inti.js`, `tampil-shop.js`, `tampil-profil.js`, dan `tampil-setelan.js` menyimpan komentar `/* ===== ... ===== */` yang merujuk ke **file berikutnya**, bukan file itu sendiri — jangan tertipu saat `grep`.

### Model Data Tersimpan (`S`, `SCHEMA_VERSION = 2`)
- **Identitas & Akun:** `v` (=2), `ownerUid`, `account{uid, email, displayName, avatarUrl, isPremium, premiumType, bestWeeklyWs, currentWeeklyWs, lastSyncAt, gcalConnected, weeklyWsEvaluatedThrough}`, `entitlementsCache`, `lang`.
- **Progres & Konten:** `coins`, `quests[]`, `events[]`, `relik[]` (maks 3, foto `foto[]`), `relikHistory[]` (maks 200 via `recordRelikHistory`), `chapters[]` (sumber tunggal LABOS: `aktif|completed|archived`, maks 1 `aktif`, `bosIds[]`/`miniBosIds[]`/`relikIds[]`), `labos`/`labosArchive[]` (pra-migrasi v1→v2 saja), `notes[]` (`tags[]` dari `NOTE_MOODS`, `linkedQuestId` — catatan baru tidak auto-taut), `profile{..., avatarMode}`.
- **Ekonomi & Riwayat:** `shop[]`, `coinLog[]`, `buyLog[]`, `ledger[]`, `menunggu[]`, `dayLog{}` (maks 730 hari), `yearlyStats{}` (via `normYearStats()`), `lastDaily`, `lastBackup`.
- **Tampilan Tersimpan:** `theme{bg, pri, pack}`, `prefs{petMode, petVariant, petBelt, petAcc, font, langChosen, onbHide, seenTips, tutSeen}`, `pet`.
- **`economy`:** `kursGM`, `gmLockUntil`, `firstUsedAt`, `currentInflationPct`, `lastMondayEval`, `lastRL`, `rlv`, `actDay`, `dailyBalanceHistory[]`, `streak{last, n}`, `escrowCoins`, `escrowLogs[]`, `maxSeen`, `hariAktif`, `siklusEval`, `saranBeruntun`, `migrasiV1Selesai` (`pendingGmConfig` dihapus; `pinId`/`pinGantiAt` direset ke `''` oleh `fix()`).
- **Hierarki Quest (`INDUK_BOLEH`):** `bos` (akar), `mini` (`bos`), `elite` (`bos`/`mini`), `monster` (`bos`/`mini`/`elite`), `daily` (akar; satu-satunya memakai `items[]`). Wajib bebas siklus & yatim.
- **Jadwal & Monster:** `reminderTime`, `gcalEventId`, `deadline`, `recurrence`, `excludedDates`, `remMin`, plus khusus `monster`: `sisaDetik`, `waktuSelesai`, `statusSesi` (`'idle'|'running'|'paused'`), `sessionRev`, `sessionUpdatedAt`, mode timer countdown/count-up (`durasiAktifMonster`).
- **Tombstone & Sinkronisasi State:** `deletedItems` (`DELETED_ITEM_BUCKETS`: `quests`, `events`, `notes`, `relik`, `chapters`, `shop`; maks 1000 entri/bucket), union merge `deletedGcalIds`, dan `updatedAt` monotonic pada `shop`/entitas.
- **State Tampilan (tidak disimpan):** `tab`, `setTab`, `filter`, `open`, `aturS`, `draft`, `nd`, `jTab/mo/yr/cbDay`, `qTab/calMo/calYr/calSel`, `shTab`, `bioOpen`, `pcq`, `ask`, `curQ`, `lbd`, `fs`, `fsStack`, `fsDepth`, `navStack`, `fokusMonsterId`, `noteEdit`.

---

## 4. Alur Sistem & Integrasi Aktif

- **Alur Inti:** `boot()` → `BTLBDB.open/loadState` → migrasi atomik `migrasiState()` bila `v < SCHEMA_VERSION` (`snapshot-migrasi` + `cekInvarianState()`) → `S = fix(mg(stored))` → `dailyReset()` → `render()`. Mutasi UI selalu via `render()` atau `commit()`.
- **Navigasi & Fokus Monster:** `vQList` hanya menampilkan quest tingkat atas; ketuk wadah mendorong ID ke `navStack` (`vQuestDetail`); form dari induk mengunci tipe 1 tingkat di bawahnya dan mewarisi `tautanInfo()`. Fokus via `#pomo-ov` (`mulaiMonster`, `jedaMonster`, `lanjutkanMonster`, `lanjutNantiMonster`, `selesaikanMonster` → `payMonster` + `Pet.markProud()`).
- **Ekonomi v2:** Monster `5–60` menit (kelipatan 5, bayar sekali penuh tanpa plafon 600 menit/kuota Sulit); bonus Mini Bos (`bonusMini`/`bonusMiniLama`) & dividen Bos (`dividenBos`); Daily otomatis `20` (maks 5 ★) / `1` (non-prioritas) + klaim kemarin H-1 (`payDailyYesterday`/`toggleDailyYesterday`); streak `rasioStreak`/`hitungBonusStreak`; Shop tanpa kuota mingguan/`pinId` (`hargaItemShop`); inflasi RL tiap 2 hari aktif + Saran Kurs (`evaluasiInflasi`, `cekSaranKurs`, `RLV=3`); `gmSave()` langsung kunci 14 hari.
- **Akun & Cloud (`akun.js`, `supabase-adapter.js`):** isolasi `account-state:<uid>` & foto per UID, debounce sync 800 ms + flush `visibilitychange`/`pagehide`, Web Lock refresh token, resolusi konflik merge/replace, logout aman tanpa hapus progres lokal. `syncAccountNow` melepas blocking Google Calendar sebelum `syncState` (manual trigger non-blocking setelah upload); cek kabar terbaru via `getRemoteUpdatedAt` & `checkForCloudUpdate` (`CLOUD_CHECK_COOLDOWN_MS = 30000`) saat `visibilitychange`/`resume`/`focus` di `boot.js`. Timestamp monotonic di `syncState` (`supabase-adapter.js`) & `save` (`penyimpanan.js`). Konflik sesi Monster memakai `syncedMonsterSessions`, `pendingSessionConflicts`, dialog `maybeShowSessionConflict` (`#cdlg`), aksi `sc-local`/`sc-remote`/`sc-later` (+ pengaman `cloudUpdatedAt`). Merge menerapkan `deletedItems` + union `deletedGcalIds`, `rules.changedAt` untuk `economy`, serta pengaman `accountSyncDirty` + `baseMonsterSessions` di `switchAccount`.
- **Backlog Teknis Terbuka:** `updatedAt` untuk edit `events`/judul quest/catatan baru di luar `edn`, tombstone `menunggu`/`q.items`, audit cooldown `syncCalendarIfReady({ cooldownMs: 2500 })` di `boot.js`, dan opsi trigger SQL `updated_at = now()` di Supabase.
- **Weekly WS & Lifetime Premium (`weekly-ws.js`):** ≥5 Daily & semua selesai (Senin–Minggu); harga dasar USD 3, diskon 10% per `bestWeeklyWs` (maks 50% / $1.50). Quote via RPC Supabase; checkout via Edge Function `create-polar-checkout`.
- **Google Calendar (`kalender-sync.js`):** khusus Premium, OAuth **server-side** via Edge Function `google-calendar` (tanpa simpan token klien; callback `btlb_gcal_callback` di `sessionStorage`), sinkronisasi dua arah idempoten (`syncCalendarIfReady`, `pullCalendarEvents`, `recordDeletedGcalId`), konversi Event ↔ Monster, edit/hapus seri, `shiftSchedule`.
- **Notifikasi (`notifikasi.js`):** tersedia untuk semua pengguna (bukan khusus Premium) — Android `LocalNotifications` (suara kustom `panci_jatuh.wav`, channel `btlb-reminders-v2`), Web Notification API, toast in-app. Scaffold backend Web Push (`supabase/functions/send-web-push`, tabel `web_push_subscriptions`/`web_push_reminders`) ada, tetapi di klien saat ini `WEB_PUSH_ENABLED: false` (`konfig.js:13`), belum ada `PushManager` di `js/` maupun listener `push` di `sw.js`.

---

## 5. Aturan Baku Deployment Cloudflare (Wrangler CLI Only)
*(LEWATI bagian ini saat edit kode harian — baca HANYA saat deploy web / ubah `site/`.)*

1. **Sinkronisasi `root` → `www/` → `site/app/`:**
   - Aset publik di `site/` (`index.html`, `style.css`, `terms.html`, `privacy.html`, `refund.html`); web app di `site/app/`.
   - **Dilarang menyalin** `package.json`, `package-lock.json`, `capacitor.config.json`, `repomix.config.json`, `repomix-output.xml`, `tests.html`, `.gitignore`, dan pastikan tidak ada folder bersarang `site/app/js/js/`.
   ```cmd
   if exist www rmdir /s /q www
   mkdir www
   copy /Y index.html www\index.html
   copy /Y style.css www\style.css
   copy /Y sw.js www\sw.js
   copy /Y manifest.json www\manifest.json
   copy /Y gcal-callback.html www\gcal-callback.html
   copy /Y version.json www\version.json
   robocopy js www\js /E /NFL /NDL /NJH /NJS /NC /NS /NP
   robocopy assets www\assets /E /XF .gitkeep /NFL /NDL /NJH /NJS /NC /NS /NP

   if not exist site\app mkdir site\app
   copy /Y www\index.html site\app\index.html
   copy /Y www\style.css site\app\style.css
   copy /Y www\sw.js site\app\sw.js
   copy /Y www\manifest.json site\app\manifest.json
   copy /Y www\gcal-callback.html site\app\gcal-callback.html
   copy /Y www\version.json site\app\version.json
   robocopy www\js site\app\js /E /XD "C:\BTLB-App\www\js\js" /NFL /NDL /NJH /NJS /NC /NS /NP
   robocopy www\assets site\app\assets /E /NFL /NDL /NJH /NJS /NC /NS /NP
   if exist "site\app\js\js" rmdir /s /q "site\app\js\js"
   ```
2. **Path & Redirect Autentikasi Web:** Aset lokal di `site/app/index.html` wajib relatif (`./`). `redirectTo` `signInWithOAuth` Supabase di web wajib `window.location.origin + window.location.pathname` tanpa merusak deep link `Capacitor.isNativePlatform()`.
3. **Deploy via Wrangler CLI (Tanpa Auto-Build GitHub):** Dilarang mengandalkan *Cloudflare Workers Builds* / *empty commit* (rawan `code: 10013` / salah branch). Jalankan dari root `C:\BTLB-App`:
   ```powershell
   npx.cmd wrangler deploy --name brotowali-the-last-boss --assets=./site --compatibility-date=2026-12-01
   ```
   Sukses hanya bila tampil `Deployed brotowali-the-last-boss` dan `https://brotowali-the-last-boss.btlbt.workers.dev` tanpa error.
4. **Sinkronisasi GitHub:** Setelah sukses, jalankan `git add site/app` (bukan `git add .`), `git commit`, dan `git push`.

---

## 6. Prosedur Update Versi, Build APK & Ringkasan Rilis
*(LEWATI bagian ini saat edit kode harian — baca HANYA saat rilis / build APK.)*

1. **Build otomatis:** Jalankan `powershell -NoProfile -ExecutionPolicy Bypass -File .\build-apk.ps1` dari root untuk **Release APK signed** (`assembleRelease` via `android\keystore.properties`), atau tambahkan `-DebugBuild` untuk APK debug (`assembleDebug`). Skrip otomatis membersihkan `www/`, menyalin aset web tanpa `.gitkeep`, dan menjalankan `npx.cmd cap sync android`.
2. **Naikkan versi sebelum build:** `android/app/build.gradle` (`versionCode +1`, `versionName`), lalu samakan di `js/inti/konfig.js` (`APP_VERSION`, `APP_VERSION_CODE`), `sw.js` (`CACHE_NAME`), `package.json`, `version.json`, `tests.html`, dan `docs/RULES.md`.
3. **Anti-reset data:** Pakai *signing key* sama (`keystore.properties` untuk release) dan **jangan pernah uninstall** APK lama di HP sebelum pasang versi baru agar IndexedDB utuh.
4. **Sinkron web & penutup rilis:** Salin aset web + `version.json` ke `site/app/` (tanpa menyentuh `site/index.html` dan `site/_headers`), pastikan `tests.html` hijau, build APK (`android/app/build/outputs/apk/release/app-release.apk`), commit, gabung ke `main`, beri tag `vX.Y.Z`, terbitkan GitHub Release (mis. `gh release create vX.Y.Z android/app/build/outputs/apk/release/app-release.apk`), lalu jalankan `npx wrangler deploy`.

### Riwayat Rilis (1 baris per versi)
- `v0.3.1`: Ekonomi v2 (`economy.js` + `tests.html`), skema v2 + migrasi atomik, modularisasi `js/`, hierarki 4 tingkat, LABOS di `S.chapters`, Relik, tautan emosional, `story()`, mood Pet `care`.
- `v0.1.0`: Sesi fokus Monster (`sisaDetik`/`waktuSelesai`/`statusSesi`), `navStack` + `vQuestDetail`, `#pomo-ov`.
- `v0.1.1`: Ekonomi tanpa plafon 600 menit/kuota/`pinId`, Daily 20/1, catatan 8 mood (`NOTE_MOODS`), `S.yearlyStats`.
- `v0.1.2`: Tema kustom `bg`/`pri` + Hex, pemulihan simpan IndexedDB, rincian Daily di `story()`, edit hadiah GM reaktif, timer hitung naik & selesai awal.
- `v0.1.3`: Isolasi akun & foto, Supabase Google Sign-In, Weekly WS, quote/checkout Lifetime Premium (Polar), Google Calendar server-side, `S.events[]`, Monster berulang, `notifikasi.js` & Web Push, tutorial kontekstual.
- `v0.2.2`: Batch A (`4ef5bdb`, tag `0.2.2-ui-font-dan-penjelasan`) font, penjelasan UI, animasi/transisi & `prefers-reduced-motion`; Batch B (`c0194b4`, tag `0.2.2-batch-b`) catatan baru murni, bersih ID `bosIds`/`miniBosIds` saat `delQuest`, Cerita Bulanku (.md/bagikan), bar progres quest.
- `v0.2.3`: Revisi UI/bahasa ID-EN, mode Solo/Tanpa tautan/ditebus, Shop default ID/EN, notifikasi lokal, nada mood berat di Journal, sapaan Home (`welcome_back`/`hisub`), pesan durasi Focus (`pomo_done_min`) & Pet (`pet_flow_note`/`pet_calm_note`), error tenang, perbaikan hitungan bos & Edit/Hapus Arsip Babak Hidup LABOS (`updateArchivedChapter`, `deleteArchivedChapter`), transisi layar/tab utama, path relatif `./` di `site/app/index.html`, `repomix-output.xml` tanpa `js/vendor/**` (28 file, 20.395 token).
- `v0.3.0` (`versionCode` `4`, `CACHE_NAME` `btlb-v0.3.0-pwa-1`): Suara notifikasi kustom `panci_jatuh.wav` khusus APK (`btlb-reminders-v2`); penyelarasan teks Premium hanya untuk Google Calendar Sync & hapus 8 kunci `lang.js` usang; perbaikan logika Jadwal Terdekat Beranda (`upcomingOnly` + `agendaHomeLabel`) & format tanggal Kalender; perapihan kartu Misi Kenalan 3 Menit (`#home-onboarding`).
- `v1.0.0` (`versionCode` `5`, `CACHE_NAME` `btlb-v1.0.0-pwa-9`): Rilis `v1.0.0` (`88d1555`) — konfigurasi `signingConfigs.release` via `keystore.properties` & `minifyEnabled true` di `android/app/build.gradle`, ikon `care`, sinkronisasi web (`site/app/`), dan pemolesan landing page + preview aplikasi (`651d273`).
- `v1.0.1` *(`versionCode` `6`, `CACHE_NAME` `btlb-v1.0.1-pwa-1`, branch `BTLB-1.0.0`)*: Penambahan mood Semangat & Bosan (10 `NOTE_MOODS`), perbaikan sinkronisasi Google Calendar, `version.json` + CORS `site/_headers`, dan pengecek update in-app (Web & APK) tanpa ubah `SCHEMA_VERSION`/IDB.
- `v1.1.0` *(`versionCode` `7`, `CACHE_NAME` `btlb-v1.1.0-pwa-1`, branch `BTLB-1.1.0`)*: Perbaikan reset harian dan `pausedAt` Monster terjeda, penggabungan `lastDaily` akun, deteksi durasi jam+menit di Shop, konsistensi `isMonsterDone`, validasi hex `rgb()`, validasi ulang harga/saldo saat konfirmasi beli Shop, timeout & jeda gagal sync Google Calendar, proteksi `staleEvents`/timestamp, dan pembersihan `doneAt`/`selesai` saat task dibuka ulang tanpa ubah `SCHEMA_VERSION`/IDB.
- `v1.1.1` *(tag `246ea9d`)*: Lipat teks catatan bebas panjang (`04f3438`), perbaikan layout Kalender/menu bawah solid/wrap catatan Monster (`6324eca`), perbaikan sinkronisasi multi-perangkat + konflik sesi fokus + tombstone (`5f59b28`), dan penyederhanaan pil tombol beli Shop `.shop-buy` (`246ea9d`).
- `v1.1.2` *(`versionCode` `8`, `CACHE_NAME` `btlb-v1.1.2-pwa-1`)*: Bump versi `1.1.2`/`versionCode 8`, sinkron penuh `site/app/` & `www/`, perapihan `docs/RULES.md`, serta cache-busting `?v=` di `index.html`.
- `v1.1.3` *(`versionCode` `9`, `CACHE_NAME` `btlb-v1.1.3-pwa-1`)*: Header Kalender HP 1 baris tanpa tombol Hari Ini, perampingan tinggi kartu Kalender HP, Monster aktif/dijeda tanpa jadwal tampil di Kalender hari ini, pembatasan preview Journal panjang di Beranda, serta bump versi `1.1.3`/`versionCode 9`.
- `v1.1.4` *(`versionCode` `10`, `CACHE_NAME` `btlb-v1.1.4-pwa-1`)*: Perbaikan native `Unduh .md` (simpan ke `Documents/BTLB`) dan `Bagikan / Kirim` (via `CACHE` + `getUri` + Share Sheet native) untuk `chsdl` & `dlstory` di APK Android, serta bump versi `1.1.4`/`versionCode 10`.
- `v1.1.5` *(`versionCode` `11`, `CACHE_NAME` `btlb-v1.1.5-pwa-1`)*: Pembaruan prompt AI Monthly Chronicle (ID & EN) bergaya light novel berbasis emosi lebih ringkas & tajam, urutan jurnal kronologis (terlama -> terbaru), Daily Quest ke bawah sebagai sinyal energi harian, pengecualian hadiah Shop dari ekspor Monthly Chronicle (riwayat Shop & Chapter Story utuh), penghapusan tombol salin, petunjuk alur Bagikan ke ChatGPT, serta bump versi `1.1.5`/`versionCode 11`.
- `v1.1.6` *(stabil saat ini, `versionCode` `12`, `CACHE_NAME` `btlb-v1.1.6-pwa-1`)*: Pembaruan prompt AI Monthly Chronicle (ID & EN) ke format cerita mentah orang pertama, penambahan catatan batasan & saran `g_lim_tip` di bawah panduan Monthly Chronicle, serta bump versi `1.1.6`/`versionCode 12`.

---

## 7. Template Prompt Universal (OpenCode / Cline / Tool AI Apa Pun)

> Ganti teks di `[...]`. Wajib jalankan **Tahap 0** (`git grep -n` + cuplikan baris) sebelum memakai Template 1 atau 2.

### Template 0 — Racik Prompt Akurat (Dari Hasil Cek Baris)
```text
MODE RAKIT PROMPT (JANGAN edit file, JANGAN jalankan perintah).
Tujuan saya: [jelaskan 1 perubahan spesifik].
Hasil git grep & cuplikan baris asli:
[tempel output grep + cuplikan 10-40 baris]

Buatkan 1 prompt eksekusi siap-kopas format Template 2 di RULES.md:
- Sebut tepat file:baris dan nama fungsi target.
- Jika cuplikan belum cukup, tulis 1 perintah grep/baca-baris lanjutan (jangan menebak).
- Batasi hanya 1-3 file; tanpa basa-basi.
```

### Template 1 — Audit / Diagnosa Bug Read-Only
```text
Proyek BTLB v1.1.5 (root C:\BTLB-App). MODE AUDIT (JANGAN edit file).
Gejala: [jelaskan singkat].
Petunjuk awal (hasil Tahap 0): [file:baris / nama fungsi].
Aturan: maks 2 pencarian, baca HANYA rentang baris ±40 sekitar target (abaikan Bagian 5-6 RULES.md, www/, site/app/, android/, js/vendor/, dan jangan baca penuh file >200 baris). Jangan jalankan perintah CLI/tes.
Output maks 8 baris: (1) file:baris penyebab, (2) akar masalah, (3) rencana edit minimal + daftar file.
```

### Template 2 — Edit Kecil / Sub-Tugas (Default Harian)
```text
Proyek BTLB v1.1.5 (root C:\BTLB-App).
Tugas (HANYA ini): [1 tugas kecil spesifik].
Target tepat: [file:baris_awal-baris_akhir / nama fungsi] (1-3 file).
Konteks/hasil audit: [ringkas bila ada].
Aturan wajib:
- Baca hanya rentang baris target (±30 baris bila perlu). Lewati Bagian 5-6 RULES.md; dilarang baca penuh file >200 baris atau memindai www/, site/app/, android/, js/vendor/.
- Edit minimal in-place HANYA di root; jangan sentuh db.js, pola data-a, atau js/vendor/ kecuali diminta.
- Tanpa import/export; teks UI via tx() ke LANG.id & LANG.en; angka ekonomi dari Economy.RULES; simpan via save()/saveSoon()/commit().
- Patuhi aturan standar komentar pada Bagian 2 poin 10.
- Dilarang jalankan repomix/build/deploy/tests.html. Cukup jalankan `node --check <file_diubah>`.
Laporan akhir maks 6 baris: daftar file, fungsi/baris diubah, hasil node --check, dan catatan risiko (bila ada).
```

### Template 3 — Rencana Fitur Baru (Lintas Modul)
```text
Proyek BTLB v1.1.5 (root C:\BTLB-App). MODE RENCANA (JANGAN edit file).
Ide fitur: [jelaskan singkat].
Konteks: RULES.md [+ repomix-output.xml jika lintas modul]. Abaikan Bagian 5-6 RULES.md, www/, site/app/, android/, js/vendor/. Jangan jalankan CLI/tes.
Output ringkas:
1. Pecah jadi batch kecil (1-3 file per batch: skema → logika → tampilan → bahasa/event).
2. Daftar file & nama fungsi yang ditambah/diubah per batch.
3. Risiko regresi (offline-first, pure Economy, migrasi v2, mobile/AI/sosial).
4. Draft prompt Template 2 untuk Batch 1.
```

### Template 4 — Sinkronisasi `RULES.md` Akhir Fase / Rilis
```text
Proyek BTLB (root C:\BTLB-App).
Baru selesai rilis/fase [X] (ringkasan perubahan: [daftar singkat]).
Baca `RULES.md` dan `repomix-output.xml` terbaru (abaikan js/vendor/, www/, site/app/, android/).
Edit minimal in-place pada `RULES.md` agar versi, urutan muat script, model data, integrasi, prosedur deploy/APK, status rilis, dan riwayat (1 baris per versi) tetap sinkron dan ringkas.
Jangan jalankan CLI/build/deploy atau tempel ulang isi RULES ke chat. Laporan akhir maks 6 baris berisi bagian yang diperbarui.
```