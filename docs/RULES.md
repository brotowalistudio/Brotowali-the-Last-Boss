# RULES — BTLB / LABOS (Brotowali The Last Boss) v0.1.0

Panduan arsitektur dan aturan pengembangan untuk AI. Baca file ini dan `repomix-output.xml` terlebih dahulu sebelum mengerjakan tugas, lalu minta hanya file spesifik yang perlu diubah.

## 1. Visi & Evolusi Arsitektur
- **Versi Saat Ini (`v0.1.0` — Sesi Fokus & Navigasi Bertingkat):** Aplikasi web satu halaman (SPA) produktivitas bergaya game (quest, koin, Shop hadiah, Perjalanan, Profil) dengan dukungan bahasa Indonesia dan Inggris (nanti bahasanya akan bertambah). Berjalan offline-first berbasis Vanilla JavaScript, tanpa build tool/npm, dengan IndexedDB sebagai penyimpanan utama.
- **Peta Jalan Masa Depan (Panduan Desain):**
  1. *Cross-Platform Mobile:* Akan dikemas menjadi aplikasi native Android & iOS (misal via Capacitor/WebView wrapper).
  2. *Integrasi AI:* Penambahan fitur asisten/analisis cerdas berbasis AI.
  3. *Fitur Sosial:* Sinkronisasi cloud, akun pengguna, dan interaksi antar-pengguna.
- **Prinsip Kesiapan Masa Depan (Future-Proofing):**
  - **Pisahkan Logika dari Platform:** Fungsi perhitungan inti (seperti `Economy`) harus tetap **murni (pure functions)** tanpa ketergantungan DOM atau API browser tertentu agar mudah dibawa ke mobile maupun backend nantinya.
  - **Abstraksi Penyimpanan & State:** Semua akses baca/tulis data harus melewati lapisan penyimpanan terpusat (`BTLBDB` & `save()/commit()`), jangan menyebar pemanggilan penyimpanan langsung di kode UI/logika agar mudah disambungkan ke *cloud sync* di masa depan.
  - **Kontrak Lingkup Global (`v0.1.0`):** Semua file di `js/` berupa `<script>` biasa dalam satu lingkup global (**jangan gunakan `import`/`export`** sebelum ada keputusan migrasi bundler).
  - **Versi Aplikasi & Skema Data:** `APP_VERSION` di `js/inti/konfig.js` adalah versi rilis aplikasi (`0.1.0`) untuk label/cache; `SCHEMA_VERSION` adalah bilangan bulat versi struktur state IndexedDB (`2`). Keduanya tidak boleh dipakai saling menggantikan.
  - **Database Lokal (`v0.1.0`):** Gunakan IndexedDB `BTLB_Database` (**pertahankan versi IndexedDB 1, JANGAN dinaikkan**): store `state` (kunci `app_state`, cadangan migrasi `snapshot-migrasi`, kunci lama `main`) dan store `photos` (Blob foto). Perubahan struktur state dikelola terpisah melalui `SCHEMA_VERSION` dan pipeline `MIGRATIONS`.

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
`js/inti/db.js` → `js/pet/pet.js` → `js/ekonomi/economy.js` → `js/inti/konfig.js` → `js/bahasa/lang.js` → `js/ikon/ikon.js` → `js/data/skema.js` → `js/data/migrasi.js` → `js/data/penyimpanan.js` → `js/logika/mesin.js` → `js/tampilan/tampil-inti.js` → `js/tampilan/tampil-quest.js` → `js/tampilan/tampil-relik.js` → `js/tampilan/tampil-shop.js` → `js/tampilan/tampil-profil.js` → `js/tampilan/tampil-setelan.js` → `js/tampilan/dialog.js` → `js/data/import/cadangan.js` → `js/logika/aksi.js` → `js/inti/boot.js`

**Aturan ketergantungan saat muat:**
- `js/data/penyimpanan.js` menjalankan `let S=fix(DEF())` saat dimuat, sehingga harus setelah `js/data/skema.js`.
- `js/tampilan/dialog.js` memakai `PAGE` (dari `js/data/skema.js`) dan menempelkan listener ke elemen `<dialog>`.
- `js/tampilan/tampil-setelan.js` memanggil `tx()` saat dimuat (daftar warna `BGS`/`PRIS`).
- `js/inti/boot.js` harus selalu berada paling akhir untuk memulai aplikasi.

## 5. Model Data & State Global (`v0.1.0`)
- **State Tersimpan (`S`, versi skema 2 — lihat `DEF()` & `fix()` di `js/data/skema.js`):**
  - Field utama: `v` (=2), `lang`, `coins`, `quests[]`, `relik[]` (maks 3, foto disimpan di `foto[]`), `chapters[]` (sumber tunggal kebenaran LABOS: `status: aktif|completed|archived`, maks 1 `aktif`, serta `bosIds[]`, `miniBosIds[]`, `relikIds[]` saat ditutup), `labos` & `labosArchive[]` (hanya dibaca saat migrasi v1 -> v2, di v2 bernilai `null` & `[]`), `notes[]`, `profile{}`, `shop[]`, `coinLog[]`, `buyLog[]`, `ledger[]`, `menunggu[]` (Koin Menunggu), `dayLog{}`, `theme{bg,pri}`, `prefs{petMode,petVariant}`, `pet`, `lastDaily`, `lastBackup`, `economy{}`.
  - `economy`: `kursGM, gmLockUntil, pendingGmConfig, firstUsedAt, currentInflationPct, lastMondayEval, lastRL, rlv, actDay, dailyBalanceHistory[], streak{last,n}, escrowCoins, escrowLogs[], maxSeen, hariAktif, siklusEval, pinId, pinGantiAt, saranBeruntun, migrasiV1Selesai`.
  - Quest (`S.quests[]`), tipe: `bos | mini | elite | monster | daily`. Aturan induk (`parentId` yang diizinkan, dikunci di konstanta `INDUK_BOLEH` pada `js/data/skema.js`): `bos` (tidak ada), `mini` (`bos`), `elite` (`bos` atau `mini`), `monster` (`bos`, `mini`, atau `elite`), `daily` (tidak ada). Tidak boleh siklus atau induk yatim (`anakDari`, `leluhur`, `bolehBerisi`, `membuatSiklus` di `js/logika/mesin.js`).
  - Quest proyek memakai struktur hierarki (`done`, `paid`, `menit`/`minutes`, `kesulitan`/`difficulty`, `mulaiKerja`, `selesai`, `doneAt`, `isLocked`, `aturanLama`). Khusus tipe `monster`, terdapat field sesi fokus: `sisaDetik` (number, default `0`), `waktuSelesai` (timestamp ms, default `0`), dan `statusSesi` (`'idle' | 'running' | 'paused'`, default `'idle'`). Cadangan `v0.3.1` tanpa field ini otomatis dinormalisasi ke `statusSesi: 'idle'` oleh `fix()`. Array `items[]` hanya dipakai pada `daily`; item proyek v1 diubah menjadi quest `monster` oleh `migrasiV1keV2`.
- **State Tampilan (tidak disimpan ke DB):** `tab`, `setTab`, `filter`, `open`, `aturS`, `draft`, `nd`, `jTab/mo/yr/cbDay`, `shTab`, `bioOpen`, `pcq`, `ask`, `curQ`, `lbd`, `fs`, `fsStack`, `fsDepth`, `navStack`, `fokusMonsterId`.

## 6. Alur Sistem & Status Pengembangan (`v0.1.0`)
- **Alur Inti:** `boot()` → `BTLBDB.open/loadState` → migrasi atomik melalui `MIGRATIONS[1]` selama `state.v<SCHEMA_VERSION` → `S=fix(mg(stored))` → `dailyReset()` → `render()`. Impor cadangan memakai pipeline yang sama. Perubahan UI selalu melalui mutasi state lalu `render()` (atau `commit()` = `save()` + `render()` + `askNext()`).
- **Alur Navigasi Penuh Bertingkat & Sesi Fokus Monster:**
  - Di tab Quest, `vQList()` hanya menampilkan quest tingkat atas (tanpa induk). Mengetuk wadah (`bos`, `mini`, `elite`) mendorong ID-nya ke `navStack` (`qnav`) dan membuka layar penuh `vQuestDetail()` yang menampilkan anak langsung (`anakDari()`) beserta tombol kembali (`qback` / `Escape`).
  - Form quest (`vFsQuest`) bersifat kontekstual: membuka form dari dalam detail induk mengunci tipe 1 tingkat di bawah induknya serta menyembunyikan pemilih tipe dan Tautan Emosional (mewarisi tautan dari leluhur teratas via `tautanInfo()`). Membuka form dari tab Quest utama atau Beranda membuat quest mandiri (`parentId: null`) dengan pemilih Tautan Emosional untuk `bos`, `mini`, `elite`, dan `monster` mandiri, serta tombol **Mulai** langsung untuk Monster baru.
  - Monster diselesaikan lewat sesi fokus: `openMonsterStartModal()` memilih durasi & kesulitan → `mulaiMonster()` mengunci `menit` & `kesulitan` (`isLocked = true`, `statusSesi = 'running'`) → layar penuh `#pomo-ov` (`syncPomoSession()`). Pengguna dapat `jedaMonster()`, `lanjutkanMonster()`, `lanjutNantiMonster()` (jeda + tutup layar fokus tanpa membayar), atau `selesaikanMonster()` (reset sesi ke `idle`, isi `doneAt`, bayar 1× via `payMonster()`, perbarui induk, panggil `Pet.markProud()`).
- **Status Ekonomi (v1 vs v2):** Seluruh perhitungan ekonomi aplikasi di `js/logika/mesin.js`, `js/logika/aksi.js`, `js/tampilan/tampil-shop.js`, `js/tampilan/tampil-quest.js`, dan `js/tampilan/tampil-setelan.js` sudah terhubung penuh ke `Economy.RULES` dan fungsi `Economy.*` (`js/ekonomi/economy.js`): `payMonster` (bayar-sekali, plafon 600 menit, `ledger`), Koin Menunggu (`jadwalkanKoinMenunggu` & `cairkanKoinMenunggu` dengan `maxSeen`), bonus Mini Bos & dividen Bos (`cekBonus`, `bonusMini`, `bonusMiniLama`, `dividenBos`), Daily & streak (`hariBeruntun`, `rasioStreak`, `hitungBonusStreak`, batas maksimal 5 Daily prioritas berbintang ★, batas non-prioritas), Shop (`hargaItemShop`, `kuotaMingguanShop`, `cekKuotaShop`, `cekGantiHadiahTersemat` 14 hari), serta inflasi RL tiap 2 hari aktif & Saran Kurs (`hitungRL`, `targetInflasiRL`, `evaluasiInflasi`, `cekSaranKurs`, `RLV=3`). Rumus ekonomi v1 (`hq`, `mult`, `koinItem`, `DIF`, `payItem`, `openEsc`, `RL_FREE`, `rlPct`, `pendingGmConfig`) sudah dibersihkan.
- **Status Rencana Kerja:**
  - Selesai (`v0.3.1`): Fase 0, Fase 1 (`economy.js` + `tests.html`), Fase 2 (skema v2, migrasi, snapshot, cadangan, SW), Fase 2B (modularisasi folder `js/`), Fase 3 (hierarki quest 4 tingkat, helper `INDUK_BOLEH` & `anakDari`/`leluhur`/`bolehBerisi`/`membuatSiklus`, alur pembuatan top-down `Bos → Mini Bos → Elite Monster → Monster`, progres rekursif, dan `payMonster` sementara), Fase 4 (satu sumber kebenaran LABOS di `S.chapters` + `chapterAktif()`, form & penyimpanan Relik di `tampil-relik.js`, Ruang Ritual dua kutub, tautan emosional `tautan` pada Bos & Mini Bos mandiri, penutupan Chapter otomatis `tutupChapter()` + remapping `applyMerge()`, serta pembaruan Perjalanan & `story()`), Fase 5 (ekonomi v2 penuh di aplikasi, pembersihan sisa rumus v1, dan pembaruan `RLV=3`), Fase 6 (Pet mood `care`, kelengkapan teks dua bahasa di `lang.js` & `ikon.js`, serta gaya `.t.elite`, `.t.monster`, slot Relik, kartu Koin Menunggu, dan kartu Saran Kurs di `style.css`).
  - Selesai (`v0.1.0`): Fase 1 (model sesi fokus Monster `sisaDetik`/`waktuSelesai`/`statusSesi` & logika `mulaiMonster`/`jedaMonster`/`lanjutkanMonster`/`lanjutNantiMonster`/`selesaikanMonster`), Fase 2 (navigasi penuh bertingkat `navStack` + `vQuestDetail`, layar fokus `#pomo-ov`, dan tombol tambah Monster di Beranda), Fase 3 (kompatibilitas cadangan `v0.3.1` di `skema.js`/`cadangan.js`, pembaruan `sw.js` ke `btlb-shell-v9`, pembaruan `docs/RULES.md`, verifikasi `tests.html`, dan pembaruan `repomix-output.xml`).
  