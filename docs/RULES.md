# RULES — BTLB / LABOS (Brotowali The Last Boss) v0.1.2

Panduan arsitektur dan aturan pengembangan untuk AI. Baca file ini dan `repomix-output.xml` terlebih dahulu sebelum mengerjakan tugas, lalu minta hanya file spesifik yang perlu diubah.

## 1. Visi & Evolusi Arsitektur
- **Versi Saat Ini (`v0.1.2` — Stabilitas Tema Kustom):** Aplikasi web satu halaman (SPA) produktivitas bergaya game (quest, koin, Shop hadiah, Perjalanan, Profil) dengan dukungan bahasa Indonesia dan Inggris (nanti bahasanya akan bertambah). Berjalan offline-first berbasis Vanilla JavaScript, tanpa build tool/npm, dengan IndexedDB sebagai penyimpanan utama.
- **Peta Jalan Masa Depan (Panduan Desain):**
  1. *Cross-Platform Mobile:* Akan dikemas menjadi aplikasi native Android & iOS (misal via Capacitor/WebView wrapper).
  2. *Integrasi AI:* Penambahan fitur asisten/analisis cerdas berbasis AI.
  3. *Fitur Sosial:* Sinkronisasi cloud, akun pengguna, dan interaksi antar-pengguna.
- **Prinsip Kesiapan Masa Depan (Future-Proofing):**
  - **Pisahkan Logika dari Platform:** Fungsi perhitungan inti (seperti `Economy`) harus tetap **murni (pure functions)** tanpa ketergantungan DOM atau API browser tertentu agar mudah dibawa ke mobile maupun backend nantinya.
  - **Abstraksi Penyimpanan & State:** Semua akses baca/tulis data harus melewati lapisan penyimpanan terpusat (`BTLBDB` & `save()/commit()`). `save()` menulis state ke IndexedDB, memperbarui `localUpdatedAt`, lalu menjadwalkan sinkronisasi akun aktif; jangan menyebar pemanggilan penyimpanan langsung di kode UI/logika.
  - **Kontrak Lingkup Global (`v0.1.2`):** Semua file di `js/` berupa `<script>` biasa dalam satu lingkup global (**jangan gunakan `import`/`export`** sebelum ada keputusan migrasi bundler).
  - **Versi Aplikasi & Skema Data:** `APP_VERSION` di `js/inti/konfig.js` adalah versi rilis aplikasi (`0.1.2`) untuk label/cache; `SCHEMA_VERSION` adalah bilangan bulat versi struktur state IndexedDB (`2`). Keduanya tidak boleh dipakai saling menggantikan.
  - **Database Lokal (`v0.1.2`):** Gunakan IndexedDB `BTLB_Database` (**pertahankan versi IndexedDB 1, JANGAN dinaikkan**): store `state` (`app_state`, cadangan migrasi `snapshot-migrasi`, kunci lama `main`, dan snapshot `account-state:<uid>`) dan store `photos` (Blob tamu memakai ID lama; foto akun memakai namespace UID). Perubahan struktur state dikelola terpisah melalui `SCHEMA_VERSION` dan pipeline `MIGRATIONS`.

## 2. Aturan Utama Saat Mengubah Kode
1. **Fokus Tugas:** Kerjakan hanya langkah yang diminta. Jangan mengubah, merapikan, atau mengganti nama kode lain di luar cakupan tugas.
2. **Format Output Kode:** Berikan fungsi yang diganti secara **utuh (nama fungsi + seluruh isinya tanpa disingkat `// ...`)**, jangan berikan seluruh isi file kecuali saat membuat file baru.
3. **Lokalisasi Teks:** Semua teks yang tampil ke pengguna wajib lewat `tx('kunci')` dan harus ditambahkan ke `LANG.id` DAN `LANG.en` di `js/bahasa/lang.js`.
4. **Aturan Ekonomi:** Angka aturan ekonomi tidak boleh ditulis langsung (*hardcode*) di aplikasi; baca dari `Economy.RULES` / fungsi `Economy.*` (`js/ekonomi/economy.js`).
5. **Penyimpanan Data:** Jangan pakai `localStorage` untuk data baru. Simpan perubahan state hanya lewat `save()` / `saveSoon()` / `commit()`.
6. **File Terlarang & Pola Event:** Jangan sentuh `js/inti/db.js` tanpa instruksi eksplisit (versi IndexedDB tetap 1), dan jangan ubah pola `data-a` di `js/logika/aksi.js` tanpa diminta.
7. **Penambahan File Baru:** Setiap file baru di `js/` wajib didaftarkan ke `index.html` (perhatikan urutan muat) DAN `SHELL_FILES` di `sw.js` (naikkan versi `CACHE_NAME`).
8. **Standar Selesai:** Setelah perubahan, `tests.html` harus tetap hijau dan Console browser harus bersih tanpa error.

## 3. Aturan Komentar untuk Repomix (WAJIB)
Karena peta kode proyek ini dihasilkan otomatis menggunakan `repomix --compress` (menghapus isi `{ ... }` namun mempertahankan komentar di luar blok), setiap penulisan atau perubahan kode wajib mematuhi aturan berikut:
1. **Header Tugas File:** Di baris paling atas setiap file `.js` baru atau yang diedit, pastikan ada komentar 1 baris mengenai tanggung jawab file tersebut (contoh: `// @tugas: Logika penyelesaian quest, perhitungan koin, dan reset harian`).
2. **Deskripsi Fungsi Tingkat Atas:** Setiap kali membuat fungsi baru atau mengubah fungsi tingkat atas, tulis **1 baris komentar singkat tepat di atas deklarasi fungsi** yang menjelaskan tujuan, input utama, dan efek sampingnya.
3. **Hindari Komentar Panjang di Dalam Fungsi:** Fokuskan penjelasan pada bagian atas fungsi agar tetap ringkas dan terbaca saat dikompresi oleh Repomix.

## 4. Urutan Muat Script (`index.html` dan `sw.js` harus sama)
`js/inti/db.js` → `js/pet/pet.js` → `js/ekonomi/economy.js` → `js/inti/konfig.js` → `js/bahasa/lang.js` → `js/ikon/ikon.js` → `js/data/skema.js` → `js/data/migrasi.js` → `js/data/penyimpanan.js` → `js/inti/weekly-ws.js` → `js/inti/akun.js` → `js/vendor/supabase.min.js` → `js/inti/supabase-config.js` → `js/inti/supabase-adapter.js` → `js/inti/kalender-sync.js` → `js/logika/mesin.js` → `js/tampilan/tampil-inti.js` → `js/tampilan/tampil-quest.js` → `js/tampilan/tampil-relik.js` → `js/tampilan/tampil-shop.js` → `js/tampilan/tampil-profil.js` → `js/tampilan/tampil-setelan.js` → `js/tampilan/dialog.js` → `js/data/import/cadangan.js` → `js/logika/aksi.js` → `js/inti/boot.js`

**Aturan ketergantungan saat muat:**
- `js/data/penyimpanan.js` menjalankan `let S=fix(DEF())` saat dimuat, sehingga harus setelah `js/data/skema.js`.
- `js/tampilan/dialog.js` memakai `PAGE` (dari `js/data/skema.js`) dan menempelkan listener ke elemen `<dialog>`.
- `js/tampilan/tampil-setelan.js` memanggil `tx()` saat dimuat (daftar warna `BGS`/`PRIS`).
- `js/inti/boot.js` harus selalu berada paling akhir untuk memulai aplikasi.

## 5. Model Data & State Global (`v0.1.1`)
- **State Tersimpan (`S`, versi skema 2 — lihat `DEF()` & `fix()` di `js/data/skema.js`):**
  - Field utama: `v` (=2), `ownerUid` (null untuk tamu; UID untuk state akun), `account{uid,email,displayName,isPremium,premiumType,bestWeeklyWs,currentWeeklyWs,lastSyncAt,gcalConnected,weeklyWsEvaluatedThrough}`, `lang`, `coins`, `quests[]`, `relik[]` (maks 3, foto disimpan di `foto[]`), `chapters[]` (sumber tunggal kebenaran LABOS: `status: aktif|completed|archived`, maks 1 `aktif`, serta `bosIds[]`, `miniBosIds[]`, `relikIds[]` saat ditutup), `labos` & `labosArchive[]` (hanya dibaca saat migrasi v1 -> v2, di v2 bernilai `null` & `[]`), `notes[]` (`tags[]` multi-pilih dari `NOTE_MOODS`, `linkedQuestId`, serta fallback baca `tag` lama), `profile{}`, `shop[]`, `coinLog[]`, `buyLog[]`, `ledger[]`, `menunggu[]` (Koin Menunggu), `dayLog{}`, `yearlyStats{}` (perekam jejak tahunan per tahun `YYYY`: `activeDays[]`, `moodCounts{}`, `completedChapters[]`, `completedBosses[]`, `favoriteRewards[]`, dinormalisasi lewat `normYearStats()`), `theme{bg,pri}`, `prefs{petMode,petVariant}`, `pet`, `lastDaily`, `lastBackup`, `economy{}`.
  - `economy`: `kursGM, gmLockUntil, pendingGmConfig, firstUsedAt, currentInflationPct, lastMondayEval, lastRL, rlv, actDay, dailyBalanceHistory[], streak{last,n}, escrowCoins, escrowLogs[], maxSeen, hariAktif, siklusEval, pinId, pinGantiAt, saranBeruntun, migrasiV1Selesai` (`pinId` & `pinGantiAt` otomatis direset ke `''` oleh `fix()` untuk kompatibilitas cadangan lama).
  - Quest (`S.quests[]`), tipe: `bos | mini | elite | monster | daily`. Aturan induk (`parentId` yang diizinkan, dikunci di konstanta `INDUK_BOLEH` pada `js/data/skema.js`): `bos` (tidak ada), `mini` (`bos`), `elite` (`bos` atau `mini`), `monster` (`bos`, `mini`, atau `elite`), `daily` (tidak ada). Tidak boleh siklus atau induk yatim (`anakDari`, `leluhur`, `bolehBerisi`, `membuatSiklus` di `js/logika/mesin.js`).
  - Quest dan item juga memiliki `gcalEventId` serta `reminderTime` (timestamp ms; default `null`) sebagai field integrasi kalender. Quest proyek memakai struktur hierarki (`done`, `paid`, `menit`/`minutes`, `kesulitan`/`difficulty`, `mulaiKerja`, `selesai`, `doneAt`, `isLocked`, `aturanLama`). Khusus tipe `monster`, terdapat field sesi fokus: `sisaDetik` (number, default `0`), `waktuSelesai` (timestamp ms, default `0`), dan `statusSesi` (`'idle' | 'running' | 'paused'`, default `'idle'`). Cadangan `v0.3.1` tanpa field ini otomatis dinormalisasi ke `statusSesi: 'idle'` oleh `fix()`. Array `items[]` hanya dipakai pada `daily`; item proyek v1 diubah menjadi quest `monster` oleh `migrasiV1keV2`.
- **Akun & Integrasi Eksternal:** `BTLBDB` mempartisi salinan lokal akun di kunci `account-state:<uid>` dan foto akun di namespace terpisah tanpa menaikkan versi IndexedDB. `save()` menandai perubahan dengan `localUpdatedAt` dan menjadwalkan sinkronisasi cloud akun aktif dengan debounce 800 ms; `visibilitychange` dan `pagehide` mengirim sinkronisasi tertunda. Saat sesi akun yang sama dipulihkan, state lokal yang lebih baru daripada `user_states.updated_at` dipertahankan dan dikirim ke Supabase; state cloud yang lebih baru dipakai saat pemulihan atau pergantian akun. Logout menyimpan state akun sebelum mengganti state aktif menjadi tamu kosong; jangan mengirim state jika `ownerUid` tidak cocok dengan akun tujuan. `AccountProvider` dan `CalendarProvider` adalah adapter; Supabase mengelola OAuth Google web, pertukaran ID token native Android, quote/pembelian testing Lifetime Premium, dan status Calendar. Google Calendar hanya dapat diaktifkan oleh akun Premium dengan incremental scope `calendar.events`, token akses disimpan sementara di `sessionStorage`, dan event disinkronkan secara idempoten memakai `gcalEventId`. Bundel Supabase lokal wajib dipakai agar aplikasi tetap berjalan saat offline dan tidak bergantung pada CDN.
- **Win Streak Mingguan & Premium:** `WeeklyWS.evaluate()` mengevaluasi minggu Senin–Minggu yang sudah berakhir dari `dayLog`; satu WS sah membutuhkan minimal 5 Daily dan semua Daily selesai. `bestWeeklyWs` tidak turun saat streak putus. `WeeklyWS.lifetimePrice()` memakai harga dasar USD 3, diskon 10% per rekor WS, maksimal 50% ($1.50 USD).
- **State Tampilan (tidak disimpan ke DB):** `tab`, `setTab`, `filter`, `open`, `aturS`, `draft`, `nd`, `jTab/mo/yr/cbDay`, `shTab`, `bioOpen`, `pcq`, `ask`, `curQ`, `lbd`, `fs`, `fsStack`, `fsDepth`, `navStack`, `fokusMonsterId`.

## 6. Alur Sistem & Status Pengembangan (`v0.1.1`)
- **Alur Inti:** `boot()` → `BTLBDB.open/loadState` → migrasi atomik melalui `MIGRATIONS[1]` selama `state.v<SCHEMA_VERSION` → `S=fix(mg(stored))` → `dailyReset()` → `render()`. Impor cadangan memakai pipeline yang sama. Perubahan UI selalu melalui mutasi state lalu `render()` (atau `commit()` = `save()` + `render()` + `askNext()`).
- **Alur Navigasi Penuh Bertingkat & Sesi Fokus Monster:**
  - Di tab Quest, `vQList()` hanya menampilkan quest tingkat atas (tanpa induk). Mengetuk wadah (`bos`, `mini`, `elite`) mendorong ID-nya ke `navStack` (`qnav`) dan membuka layar penuh `vQuestDetail()` yang menampilkan anak langsung (`anakDari()`) beserta tombol kembali (`qback` / `Escape`).
  - Form quest (`vFsQuest`) bersifat kontekstual: membuka form dari dalam detail induk mengunci tipe 1 tingkat di bawah induknya serta menyembunyikan pemilih tipe dan Tautan Emosional (mewarisi tautan dari leluhur teratas via `tautanInfo()`). Membuka form dari tab Quest utama atau Beranda membuat quest mandiri (`parentId: null`) dengan pemilih Tautan Emosional untuk `bos`, `mini`, `elite`, dan `monster` mandiri, serta tombol **Mulai** langsung untuk Monster baru.
  - Monster diselesaikan lewat sesi fokus: `openMonsterStartModal()` memilih durasi & kesulitan → `mulaiMonster()` mengunci `menit` & `kesulitan` (`isLocked = true`, `statusSesi = 'running'`) → layar penuh `#pomo-ov` (`syncPomoSession()`). Pengguna dapat `jedaMonster()`, `lanjutkanMonster()`, `lanjutNantiMonster()` (jeda + tutup layar fokus tanpa membayar), atau `selesaikanMonster()` (reset sesi ke `idle`, isi `doneAt`, bayar 1× via `payMonster()`, perbarui induk, panggil `Pet.markProud()`).
- **Status Ekonomi (v2 di `v0.1.1`):** Seluruh perhitungan ekonomi aplikasi di `js/logika/mesin.js`, `js/logika/aksi.js`, `js/tampilan/tampil-shop.js`, `js/tampilan/tampil-quest.js`, dan `js/tampilan/tampil-setelan.js` terhubung penuh ke `Economy.RULES` dan fungsi `Economy.*` (`js/ekonomi/economy.js`): `payMonster` (bayar-sekali, durasi Monster `5–60` menit kelipatan 5, tanpa plafon tahanan 600 menit maupun batas kuota Monster Sulit, `ledger`), pencairan sisa Koin Menunggu cadangan lama (`cairkanKoinMenunggu` dengan `maxSeen`), bonus Mini Bos & dividen Bos (`cekBonus`, `bonusMini`, `bonusMiniLama`, `dividenBos`), Daily & streak (`hariBeruntun`, `rasioStreak`, `hitungBonusStreak`, batas maksimal 5 Daily prioritas berbintang ★ bernilai `20` koin, non-prioritas `1` koin), Shop (`hargaItemShop` tanpa kuota mingguan maupun Hadiah Tersemat/`pinId`), serta inflasi RL tiap 2 hari aktif & Saran Kurs (`hitungRL`, `targetInflasiRL`, `evaluasiInflasi`, `cekSaranKurs`, `RLV=3`). Rumus ekonomi v1 (`hq`, `mult`, `koinItem`, `DIF`, `payItem`, `openEsc`, `RL_FREE`, `rlPct`, `pendingGmConfig`) sudah dibersihkan.
- **Status Rencana Kerja:**
  - Selesai (`v0.3.1`): Fase 0, Fase 1 (`economy.js` + `tests.html`), Fase 2 (skema v2, migrasi, snapshot, cadangan, SW), Fase 2B (modularisasi folder `js/`), Fase 3 (hierarki quest 4 tingkat, helper `INDUK_BOLEH` & `anakDari`/`leluhur`/`bolehBerisi`/`membuatSiklus`, alur pembuatan top-down `Bos → Mini Bos → Elite Monster → Monster`, progres rekursif, dan `payMonster` sementara), Fase 4 (satu sumber kebenaran LABOS di `S.chapters` + `chapterAktif()`, form & penyimpanan Relik di `tampil-relik.js`, Ruang Ritual dua kutub, tautan emosional `tautan` pada Bos & Mini Bos mandiri, penutupan Chapter otomatis `tutupChapter()` + remapping `applyMerge()`, serta pembaruan Perjalanan & `story()`), Fase 5 (ekonomi v2 penuh di aplikasi, pembersihan sisa rumus v1, dan pembaruan `RLV=3`), Fase 6 (Pet mood `care`, kelengkapan teks dua bahasa di `lang.js` & `ikon.js`, serta gaya `.t.elite`, `.t.monster`, slot Relik, kartu Koin Menunggu, dan kartu Saran Kurs di `style.css`).
  - Selesai (`v0.1.0`): Fase 1 (model sesi fokus Monster `sisaDetik`/`waktuSelesai`/`statusSesi` & logika `mulaiMonster`/`jedaMonster`/`lanjutkanMonster`/`lanjutNantiMonster`/`selesaikanMonster`), Fase 2 (navigasi penuh bertingkat `navStack` + `vQuestDetail`, layar fokus `#pomo-ov`, dan tombol tambah Monster di Beranda), Fase 3 (kompatibilitas cadangan `v0.3.1` di `skema.js`/`cadangan.js`, pembaruan `sw.js` ke `btlb-shell-v9`, pembaruan `docs/RULES.md`, verifikasi `tests.html`, dan pembaruan `repomix-output.xml`).
  - Selesai (`v0.1.1`): Fase 1 (pembaruan ekonomi tanpa plafon 600 menit/kuota Sulit/kuota mingguan Shop/Hadiah Tersemat `pinId`, Daily 20/1, durasi Monster `5–60` menit), Fase 2 (ringkas teks layar & pemadatan hierarki Beranda/Quest), Fase 3 (catatan bebas 8 tag suasana hati multi-pilih `NOTE_MOODS` + tautan otomatis induk Monster `cariIndukMonsterHariIni()`), Fase 4 (perekam jejak tahunan `S.yearlyStats` via `catatJejakTahunan()`, `isiUlangJejakTahunan()`, sanitasi `normYearStats()`, dan penggabungan `applyMerge()`), serta Fase 5 (penyelarasan versi `0.1.1`, pembaruan `sw.js` ke `btlb-shell-v12`, audit kebersihan kode & `tests.html`, serta pembaruan `docs/RULES.md`).
  - Selesai (`v0.1.2`): Pemilih warna tema kustom `bg`/`pri` dengan sinkronisasi Hex dan meta `theme-color`; pemulihan simpan state ke IndexedDB; rincian persentase Daily per hari pada `story()`; edit hadiah GM reaktif; sesi Monster hitung naik serta penyelesaian awal berdasarkan menit aktif. Cache shell diperbarui ke `btlb-shell-v13`; field timer dinormalisasi di `fix()` tanpa menaikkan `SCHEMA_VERSION` atau mengubah aturan ekonomi.
  - Fondasi branch `BTLB-0.1.3`: isolasi state akun dan foto lokal, alur resolusi konflik merge/replace, kalkulator WS dan harga Lifetime, serta kontrak adapter Calendar. Supabase dan Google Sign-In terhubung melalui adapter fail-safe; pemulihan sesi dijalankan setelah boot dan sinkronisasi state memakai tabel `profiles` serta `user_states`. Lifetime Premium memakai quote RPC server dan simulasi pembelian testing; Google Calendar Premium memakai incremental OAuth, token sementara, sinkronisasi event idempoten, dan penanganan 401 tanpa mengakhiri sesi BTLB.

## Prosedur Update Versi & Build APK
0. **Build otomatis:** Jalankan `.\build-apk.ps1` dari root. Skrip menyalin `index.html`, `style.css`, `sw.js`, dan `js/` ke `www/`, menjalankan `npx cap sync android`, lalu `.\gradlew.bat assembleDebug` dan menampilkan lokasi `app-debug.apk`.
1. **Naikkan Nomor Versi Sebelum Build:**
   - Di `android/app/build.gradle`, naikkan `versionCode` sebesar `+1` dari angka sebelumnya (wajib lebih tinggi agar Android menganggapnya sebagai update, bukan instalasi baru) dan ubah `versionName` ke versi target (misal `"0.1.3"`).
   - Di `sw.js` (jika ada) dan tampilan versi di UI / `package.json`, sesuaikan nomor versi agar seragam.
2. **Aturan Data Pengguna (Anti-Reset):**
   - Selalu gunakan *signing key* yang sama (`assembleDebug` untuk build debug standar) dan **jangan pernah meng-uninstall** aplikasi BTLB lama di HP sebelum menginstal APK baru agar seluruh data lokal (IndexedDB, progres quest, dan status pet) tetap utuh.
3. **Perintah Build & Rilis:**
   - Jalankan `npx cap sync android` di root proyek, lalu jalankan `.\gradlew.bat assembleDebug` di dalam folder `android/`.
   - Output APK berada di `android/app/build/outputs/apk/debug/app-debug.apk`.
   - Setelah APK teruji di HP, perbarui `repomix-output.xml`, lakukan `git commit`, dan buat tag rilis (`git tag -a vX.Y.Z -m "Rilis BTLB vX.Y.Z"`).

## Aturan Baku Deployment Cloudflare (Wrangler CLI Only)
Aturan berikut **wajib dipatuhi** setiap kali memodifikasi website publik (`site/`) maupun versi web aplikasi (`www/` → `site/app/`):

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
  