# Rencana Kerja: Update BTLB (LABOS) ke Tatanan Baru & Makroekonomi 

Fase 0 sampai 2B sudah selesai dan diperiksa. Dokumen ini telah disesuaikan dengan arsitektur folder modular BTLB v0.3.1 serta alur kerja otomatis berbasis **`RULES.md`** dan **`repomix-output.xml`** (menggantikan `CODEMAP.md`, `INDEX.md`, dan `tools/buat-peta.js`). Sisa pekerjaan: **5 fase, 30 langkah**.

---

## Status per Fase

| Fase | Isi | Status |
| :--- | :--- | :--- |
| **0** | Persiapan: cabang git, fixture, kerangka tes | Selesai |
| **1** | `js/ekonomi/economy.js` (mesin ekonomi murni) dan `tests.html` | Selesai |
| **2** | Skema v2, migrasi v1 ke v2, snapshot, cadangan v1/v2, service worker | Selesai |
| **2B** | `app.js` dipecah menjadi 19 file di `js/` (subfolder `inti`, `bahasa`, `ikon`, `data`, `logika`, `tampilan`, `pet`, `ekonomi`), cache `btlb-shell-v4` | Selesai |
| **3** | Hierarki quest empat tingkat | **Berikutnya** |
| **4** | LABOS, Relik, Chapter | Menunggu |
| **5** | Ekonomi v2 di aplikasi | Menunggu |
| **6** | Pet, teks, tampilan | Menunggu |
| **7** | Uji dan rilis | Menunggu |

---

## Keputusan Arsitektur yang Sudah Dikunci

1. **Monster = quest sendiri (Cara A):** bertipe `monster`, punya `parentId`, `menit`, dan `kesulitan`.
2. **IndexedDB tetap versi 1:** Snapshot data lama disimpan di kunci `snapshot-migrasi` pada store `state`.
3. **Grandfather:** Mini Bos yang sedang berjalan saat migrasi diberi tanda `aturanLama` dan tetap memakai rumus bonus v1 sampai selesai.
4. **Dividen Bos:** Selalu memakai rumus v2, termasuk bila isinya Mini Bos bertanda `aturanLama`.

---

## Kondisi Kode Sekarang

**Sudah ada dan jangan ditulis ulang:**
* `js/ekonomi/economy.js` dengan `V2` dan 23 fungsi publik, diuji `tests.html`; hasil simulasi ada di `docs/catatan-simulasi-rl.md`.
* `fix()` di `js/data/skema.js` sudah menegakkan lima tipe quest, aturan induk (Mini di Bos; Elite di Bos atau Mini; Monster di Bos, Mini, atau Elite), tautan LABOS/Relik, dan field Monster.
* `MIGRATIONS[1]` di `js/data/migrasi.js` memindahkan item Bos/Mini Bos menjadi quest `monster`, menandai `aturanLama`, dan lewat `BTLBDB.atomicUpdate` menyimpan `snapshot-migrasi`.
* `imp()` di `js/data/import/cadangan.js` menerima cadangan v1 dan v2; `backupJSON()` di `js/data/penyimpanan.js` menulis versi 2; `allPhotoIds()` sudah mengenali Relik dan Chapter.
* `hitungBonusMini()` dan `done()` di `js/logika/mesin.js` sudah memakai `Economy`.

**Peringatan (kondisi sementara sampai Langkah 3.8):**
* Item Bos/Mini Bos hasil migrasi sudah menjadi quest `monster`, tetapi `prog`, `sync`, `vCard`, `vBody`, `vHome`, handler centang, dan form tambah langkah masih membaca `q.items`. Bos dan Mini Bos hasil migrasi bisa tampil tanpa langkah. **Uji hanya dengan fixture, jangan dengan data nyata.**

**Masih rumus v1 (diganti di Fase 5):**
* `hq`, `mult`, `koinItem`, `payItem`, `payBosDiv`, `payBonus`, `earn(..., hold)`, `over`, `escBar`, `openEsc`, `payDaily`, `sNow`, `wkLimit`, `calcRL`, `evalMonday` di `js/logika/mesin.js`.

---

## Cara Kerja Tiap Langkah (Alur Repomix + RULES.md)

1. **Siapkan Konteks:** Sebelum memulai chat baru, jalankan `npx repomix` di terminal VS Code untuk memperbarui `repomix-output.xml`.
2. **Kirim ke AI:** Lampirkan `RULES.md`, `repomix-output.xml`, hanya file `js/` yang disebut di langkah tersebut, dan teks langkahnya. Untuk file besar seperti `js/bahasa/lang.js`, `js/logika/aksi.js`, atau `js/pet/pet.js`, cukup kirim bagian yang relevan.
3. **Gunakan Prompt Pembuka Standar:**
   ```text
   Konteks: proyek BTLB v0.3.1. Terlampir RULES.md, repomix-output.xml, dan file yang relevan.
   Kerjakan HANYA Langkah <X.Y>: <tempel teks langkah>.
   Aturan: jangan ubah kode lain; beri fungsi yang diganti utuh (bukan seluruh file);
   tambahkan komentar 1 baris di atas fungsi baru/diubah untuk Repomix;
   teks baru ke LANG id dan en; angka ekonomi dari Economy.RULES; sebutkan bagian RULES.md yang perlu diperbarui jika ada.
   ```
4. **Verifikasi & Commit:** Tempel hasilnya di VS Code, jalankan `tests.html`, buka aplikasi dengan fixture, dan pastikan Console browser kosong.
5. **Satu Langkah = Satu Commit:** Jika gagal, jalankan `git revert` pada commit tersebut.
6. **Sinkronisasi Peta & Aturan:**
   * Setiap selesai mengubah kode, jalankan `npx repomix` agar peta fungsi selalu akurat.
   * Perbarui `RULES.md` **hanya jika** ada perubahan skema data (`S`), penambahan file `.js` baru, atau penyelesaian satu fase penuh.
7. **File Baru di `js/`:** Tambahkan ke `index.html` (perhatikan urutan muat) dan `SHELL_FILES` di `sw.js`, naikkan `CACHE_NAME`, beri komentar header `// @tugas: ...` di baris pertama file baru, lalu daftarkan ke bagian **Urutan Muat Script** di `RULES.md`.

---

## Fase 3 — Hierarki Quest Empat Tingkat

**Tujuan:** Bos, Mini Bos, Elite Monster, dan Monster berfungsi penuh, dan menggantikan item checklist pada quest proyek. Daily Quest tetap memakai `q.items`.

### Langkah 3.1 — Helper hierarki
* **File:** `js/data/skema.js`, `js/logika/mesin.js`.
* **Kirim ke AI:** `RULES.md`, `repomix-output.xml`, `skema.js`, `mesin.js`.
* **Tugas:** Tabel induk yang boleh sudah ada di dalam `fix()`. Pindahkan menjadi konstanta `INDUK_BOLEH` di `skema.js` (dipakai `fix()` dan form), tanpa mengubah perilaku `fix()`. Di `mesin.js` tambah: `anakDari(id)`, `leluhur(q)`, `bolehBerisi(tipeInduk, tipeAnak)`, `membuatSiklus(q, indukBaru)`.
* **Selesai bila:** kombinasi induk-anak ($5 \times 5$) sesuai tabel, dan `fix()` tidak mengubah satu pun fixture v2.

### Langkah 3.2 — Progres dan status berbasis induk
* **File:** `js/logika/mesin.js`.
* **Kirim ke AI:** `RULES.md`, `repomix-output.xml`, `mesin.js`.
* **Tugas:** Tulis ulang `prog()` dan `sync()`: progres Bos/Mini/Elite dihitung dari Monster turunannya secara rekursif. Elite tuntas hanya bila punya minimal 1 Monster dan semuanya tuntas. `upd()` dan `syncAll()` naik sampai ke akar, bukan hanya satu induk (sekarang `Q(x.parentId)`). Menambah anak ke induk yang tuntas membuka kembali induk itu (hapus `doneAt`, bonus pending), seperti logika `upd()` sekarang. Pertahankan `hitungBonusMini()` yang sudah memakai `Economy`.
* **Selesai bila:** mencentang Monster terakhir menuntaskan Elite, Mini Bos, lalu Bos berurutan.

### Langkah 3.3 — Hapus quest
* **File:** `js/logika/mesin.js`.
* **Kirim ke AI:** `RULES.md`, `repomix-output.xml`, `mesin.js`.
* **Tugas:** `delQuest()` sudah melepas anak menjadi mandiri. Tambahkan: induk dihitung ulang sampai akar, dan Monster yang sudah `paid` tidak dibayar ulang bila dipindah wadah.
* **Selesai bila:** menghapus Elite menjadikan Monster-nya mandiri, status induk benar, dan saldo tidak berubah.

### Langkah 3.4 — Form quest
* **File:** `js/tampilan/tampil-quest.js` (`openQ`, `vFsQuest`, `fsSubmit`, `fsAuto`), `js/logika/aksi.js` (`case 'fst'`), `js/ikon/ikon.js` (`TP`, `ST`), dan kunci baru di `js/bahasa/lang.js` (kirim hanya kunci terkait; minta AI menulis baris `kunci::Indonesia::English`).
* **Tugas:** Pemilih empat tingkat (Bos, Mini Bos, Elite Monster, Monster) ditambah Daily; pemilih induk difilter `bolehBerisi`. Monster: pilih menit 15/25/30/45 dan kesulitan. Untuk Bos/Mini/Elite, kotak langkah awal membuat Monster 15 menit Mudah (sama seperti perilaku sekarang, tetapi sebagai quest monster). Tolak ganti tingkat bila sudah ada turunan tercentang, dengan pesan penjelasan.
* **Selesai bila:** bisa membuat satu quest dari tiap tingkat, mandiri maupun di dalam induk.

### Langkah 3.5 — Daftar dan kartu
* **File:** `js/tampilan/tampil-quest.js` (`vQuest`, `vQList`, `vCard`, `vBody`), `js/logika/aksi.js` (`flt`, `tgl`, `atur`), `js/bahasa/lang.js` (kunci filter).
* **Tugas:** Filter: Semua, Bos, Mini Bos, Elite, Monster, Harian. Ubah aturan yang menyembunyikan anak Bos agar berlaku pada semua tingkat. `vCard` dan `vBody` rekursif; baris Monster menampilkan menit, pengali, dan koin; pengunci menit/kesulitan (`isLk`) berlaku per Monster.
* **Selesai bila:** pohon empat tingkat tampil rapi dan dapat dibuka-tutup, termasuk Bos hasil migrasi fixture.

### Langkah 3.6 — Centang Monster, bayar sementara, dan Beranda
* **File:** `js/logika/aksi.js` (`chk` di listener `change`, dan listener `submit` untuk tambah langkah cepat), `js/logika/mesin.js` (`payMonster` sementara), `js/tampilan/tampil-inti.js` (`vHome`).
* **Tugas:** Centang: alur Daily tetap lewat `payDaily`; Monster lewat `payMonster(q)`. Versi sementara ini membayar sekali (`paid`) memakai `Economy.koinMonster` dan `tentukanPengali`, lewat `earn`, tanpa plafon dan buku besar; itu ditambahkan di Langkah 5.1. Form tambah langkah cepat pada quest non-Daily membuat quest monster (bukan item). `vHome`: tombol cepat Monster baru; langkah berikutnya diambil dari Monster yang belum tuntas; Fokus Bos Utama = Bos berjalan.
* **Selesai bila:** Monster mandiri dapat dibuat dan dicentang dari Beranda, dan koin masuk tepat sekali.

### Langkah 3.7 — Refleksi, tanggal, dan penguncian
* **File:** `js/logika/mesin.js` (`done`, `sync`), `js/tampilan/tampil-setelan.js` (`askNext`).
* **Tugas:** Isi `mulaiKerja` saat Monster pertama pada wadah tercentang, dan `selesai` saat tuntas. Refleksi tetap satu kalimat (maks 500); wajib untuk Mini Bos dan Bos yang bonusnya menunggu. Penguncian menit/kesulitan (`isLocked`) mengikuti Monster pertama yang tercentang di wadahnya.
* **Selesai bila:** dua tanggal terisi benar, dan Monster dalam wadah yang sudah berjalan terkunci.

### Langkah 3.8 — Uji akhir Fase 3 dengan fixture
* Muat fixture v1 nyata: Bos dan Mini Bos menampilkan Monster-nya, saldo sama dengan sebelum migrasi, Mini Bos berjalan bertanda `aturanLama`.
* Buat satu quest tiap tingkat; centang, batal centang, hapus, ekspor, impor, Merge.
* Jalankan `npx repomix` dan perbarui `RULES.md` bagian **Status Rencana Kerja** (hapus peringatan kondisi sementara Fase 3).
* **Selesai bila:** seluruh alur lulus dan `RULES.md` sudah diperbarui.

---

## Fase 4 — LABOS, Relik, dan Chapter

Sekarang LABOS aktif ada di `S.labos` dan arsipnya di `S.labosArchive`. Model baru memakai `S.chapters` (status `aktif`, `completed`, `archived`; maksimal 1 aktif) dan `S.relik` (maksimal 3).

### Langkah 4.0 — Satu sumber kebenaran untuk LABOS
* **File:** `js/data/migrasi.js`, `js/data/skema.js`, `js/logika/mesin.js`.
* **Kirim ke AI:** `RULES.md`, `repomix-output.xml`, `migrasi.js`, `skema.js` (bagian `fix` untuk `chapters`).
* **Tugas:** Periksa dengan fixture: apakah `migrasiV1keV2` sudah memindahkan `labos` dan `labosArchive` menjadi `chapters`? Bila belum, tambahkan (judul dari `title`, catatan dari `why`, periode `startedAt` sampai `completedAt` atau `archivedAt`). Putuskan: chapter berstatus `aktif` adalah LABOS aktif. `S.labos` dan `S.labosArchive` hanya dibaca saat migrasi. Tambah `chapterAktif()` di `mesin.js`.
* **Selesai bila:** fixture dengan LABOS aktif dan arsip menghasilkan `chapters` yang benar, dan migrasi tetap idempoten.

### Langkah 4.1 — Form dan penyimpanan Relik
* **File baru:** `js/tampilan/tampil-relik.js` (muat setelah `tampil-quest.js`).
* **File ubah:** `js/data/penyimpanan.js` (`maxBySlot`, `draftBySlot`), `js/tampilan/tampil-inti.js` (peta `FV` di `render`), `js/tampilan/tampil-quest.js` (cabang di `fsSubmit`), `js/logika/aksi.js`, `index.html`, `sw.js`.
* **Tugas:** `vFsRelik()` dengan nama (120), Alasan Terdalam (600), Yang Dijaga agar Tetap Utuh (600), dan 1 foto. `allPhotoIds()` sudah mengenali Relik, jadi tidak perlu diubah. Relik menyimpan foto di field `foto` (bukan `photoIds`); draf form tetap memakai `photoIds`, lalu dipetakan saat simpan. Daftarkan file baru ke `index.html`, `sw.js`, dan `RULES.md`.
* **Selesai bila:** Relik dapat dibuat, diubah, dikosongkan, dengan foto, tanpa memicu Chapter, dan foto tidak yatim setelah `gcPhotos()`.

### Langkah 4.2 — Ruang Ritual dua kutub
* **File:** `js/tampilan/tampil-relik.js` (layar baru), `js/logika/aksi.js` (`case 'labos'` yang kini membuka `fsShow({k:'labos',...})`), `js/tampilan/tampil-quest.js` (`vFsLabos` memakai chapter aktif), `js/bahasa/lang.js`.
* **Tugas:** Tombol LABOS di header membuka layar berisi LABOS dan tiga slot Relik. Slot kosong tampil tenang: tanpa merah, notifikasi, atau penanda kelengkapan. Teks pemantik: `'Sudah menemukan alasan untuk terus maju?'` dan `'Sudah menemukan sesuatu yang ingin kamu lindungi?'`. Gunakan `startedAt` yang sudah ada sebagai tanggal aktif.
* **Selesai bila:** pengguna baru bisa melewati layar ini tanpa mengisi apa pun.

### Langkah 4.3 — Tautan emosional
* **File:** `js/tampilan/tampil-quest.js` (form Bos/Mini Bos mandiri, `vCard`), `js/tampilan/tampil-inti.js` (`vHome`, yang kini memakai `linkedToLabos` untuk urutan dan penanda), `js/bahasa/lang.js`.
* **Tugas:** Ganti kotak centang tautan dengan pilihan mandiri, LABOS, atau salah satu Relik (field `tautan`). Mini Bos di dalam Bos hanya mewarisi tampilan. Tautan tidak pernah memengaruhi koin.
* **Selesai bila:** tautan tampil benar dan mengubahnya tidak mengubah saldo.

### Langkah 4.4 — Chapter otomatis
* **File:** `js/logika/aksi.js` (`case 'lbg'` dan `'lby'`, yang kini mendorong ke `labosArchive`), `js/logika/mesin.js` (fungsi `tutupChapter`), `js/data/skema.js` (`fix` untuk `chapters`), `js/data/import/cadangan.js` (`applyMerge`).
* **Tugas:** Saat LABOS tercapai atau diganti, tutup chapter aktif dan simpan `bosIds`, `miniBosIds` (yang tertaut langsung), dan `relikIds` yang aktif. `fix()` saat ini hanya menyimpan `id`, `judul`, `alasan`, `tanggal`, `status`, dan `foto` pada chapter. Tambahkan ketiga field id itu ke sanitasi, dan petakan ulang di `applyMerge` memakai peta id quest dan Relik. Bos yang tuntas sebelum LABOS pertama hanya tercatat di Perjalanan.
* **Selesai bila:** menutup LABOS menghasilkan Chapter dengan isi yang benar, dan isinya selamat dari muat ulang, ekspor, impor, dan Merge.

### Langkah 4.5 — Perjalanan dan Cerita Bulanku
* **File:** `js/tampilan/tampil-shop.js` (`vJourney`, `jd`, `story`), `js/bahasa/lang.js`.
* **Tugas:** Tab labos menjadi Chapter (memakai `S.chapters`); ringkasan menghitung Monster; kartu Bos menampilkan tautan; tab Mini Bos disesuaikan. `story()`: tambahkan LABOS, Relik aktif, dan jumlah Monster ke prompt.
* **Selesai bila:** data migrasi (arsip Babak Hidup) tampil sebagai Chapter.

### Langkah 4.6 — Uji akhir Fase 4
* Jalankan fixture v1 dan v2; tutup satu LABOS, buat Relik, impor dan Merge.
* Jalankan `npx repomix` dan perbarui `RULES.md` (bagian **Model Data** & **Status Rencana Kerja**).

---

## Fase 5 — Ekonomi v2 di Aplikasi

Semua rumus sudah ada di `js/ekonomi/economy.js`; fase ini menyambungkannya dan membuang rumus v1. File utama: `js/logika/mesin.js`. Aplikasi hanya memanggil `Economy.*`, tidak menghitung sendiri.

### Langkah 5.1 — Buku besar dan bayar-sekali
* **File:** `js/logika/mesin.js` (`payMonster`, `tEntry`), `js/data/skema.js` (`ledger` sudah disanitasi di `fix`).
* **Tugas:** Lengkapi `payMonster` sementara dari 3.6: catat ke `ledger` dan hitung menit ke plafon lewat `Economy.hitungPlafonHarian`. Penanda `paid` melekat di unit; `ledger` hanya catatan. Menghapus Monster terbayar tidak menarik koin, tetapi menitnya tetap terhitung ke plafon hari itu. `coinLog` tetap dibatasi 2.500 entri; jaminan bayar-sekali tidak boleh bergantung padanya.
* **Selesai bila:** hapus-buat Monster yang sama tidak menghasilkan koin kedua.

### Langkah 5.2 — Plafon 600 menit dan Koin Menunggu
* **File:** `js/logika/mesin.js` (`earn`, `over`, `escBar`, `openEsc`, `dailyReset`), `js/logika/aksi.js` (`case 'escr'` dan `'escy'`), `js/tampilan/tampil-inti.js` (`vHome` memanggil `escBar()`; `hasData` masih menghitung `escrowCoins` dan `escrowLogs`), `js/inti/boot.js`, `js/bahasa/lang.js` (kunci `esc_*`).
* **Tugas:** Ganti alur escrow dengan `Economy.jadwalkanKoinMenunggu` dan `cairkanKoinMenunggu`; pakai `maxSeen` sebagai tanggal tertinggi yang pernah terlihat. Panggil saat `boot`, `dailyReset()`, dan setiap centang. Tampilan netral, mis. `'Cair besok: 50 koin'`, tanpa tombol dan tanpa warna peringatan.
* **Selesai bila:** koin di atas plafon ikut menunggu, dan membuka aplikasi setelah beberapa hari mencairkan semuanya satu kali.

### Langkah 5.3 — Bonus Mini Bos dan dividen Bos
* **File:** `js/logika/mesin.js` (`done`, `payBonus`, `payBosDiv`, `hitungBonusMini`), `js/logika/aksi.js` (`case 'bclaim'`), `js/tampilan/tampil-setelan.js` (`askNext`).
* **Tugas:** Pakai `Economy.cekBonus`, `bonusMini`, `bonusMiniLama` (untuk `aturanLama`), dan `dividenBos` (selalu v2). Ambil snapshot koin dasar saat bonus dicairkan; menambah anak sesudahnya tidak memicu bonus baru. Tampilkan alasan bila bonus menunggu, mis. `'Bonus menunggu: masa kerja 2 dari 3 hari'`. Evaluasi ulang saat aplikasi dibuka dan saat ada centang.
* **Selesai bila:** contoh dokumen (54 / 162 / 124) muncul di aplikasi.

### Langkah 5.4 — Daily Quest dan streak
* **File:** `js/logika/mesin.js` (`payDaily`, `sNow`, `settleStreak`, `act15`, `stNote`).
* **Tugas:** Pakai `Economy.hariBeruntun`, `rasioStreak`, `hitungBonusStreak`. Melewatkan satu hari menurunkan streak 2 tingkat (bukan kembali ke 1). Bonus streak cair bila hari itu ada minimal 1 Monster tuntas (menggantikan `act15`). Daily non-prioritas dibatasi 1 koin dan maksimal 10 koin per hari; nama dan mekanik Daily tidak berubah.
* **Selesai bila:** melewatkan satu hari menurunkan streak 2 tingkat, bukan mereset.

### Langkah 5.5 — Shop: kuota dan Hadiah Tersemat
* **File:** `js/logika/mesin.js` (`wkLimit`, `wkLeft`, `price`, `basePrice`, `gmSave`), `js/tampilan/tampil-shop.js` (`vShop`), `js/tampilan/tampil-setelan.js` (tab GM), `js/logika/aksi.js` (`buy`, `sadd`, `gmsave`).
* **Tugas:** Pakai `Economy.hargaItemShop`, `kuotaMingguanShop`, `cekKuotaShop`, `cekGantiHadiahTersemat`. Satu Hadiah Tersemat dengan jeda ganti 14 hari; saldo sebesar harganya tidak masuk perhitungan RL. Hapus `pendingGmConfig` (perubahan terjadwal Senin): perubahan berlaku langsung lalu terkunci 14 hari. Peringatan kurs 2 menampilkan rasio kerja:istirahat.
* **Selesai bila:** kuota dan sematan berfungsi, dan mengganti sematan sebelum 14 hari ditolak.

### Langkah 5.6 — Shop: inflasi baru dan Saran Kurs
* **File:** `js/logika/mesin.js` (`calcRL`, `evalMonday`, `rlPct`, `RL_FREE`), `js/data/skema.js` (naikkan `RLV` dari 2 ke 3), `js/tampilan/tampil-shop.js` (pesan inflasi dan kartu Saran Kurs).
* **Tugas:** Pakai `Economy.hitungRL`, `targetInflasiRL`, `evaluasiInflasi`, `cekSaranKurs`. Evaluasi setiap 2 hari aktif; naik maksimal satu tingkat per evaluasi; dua minggu pertama selalu 0%. Hasil simulasi di `docs/catatan-simulasi-rl.md` jadi pembanding. Tampilkan `'harga ditinjau setelah N hari aktif lagi'` dan kartu Saran Kurs satu ketuk (tanpa perubahan otomatis).
* **Selesai bila:** harga hanya berubah pada evaluasi, dan turun langsung saat saldo turun.

### Langkah 5.7 — Bersihkan sisa v1
* Hapus `hq`, `mult`, `koinItem`, `DIF`, `payItem`, kode escrow, dan field `escrowCoins`/`escrowLogs` dari penggunaan aktif; perbarui `hasData` di `tampil-inti.js`.
* Pertahankan `rules.perItem` di `DEF()` agar cadangan lama tetap valid.
* Jalankan `npx repomix` dan perbarui `RULES.md` (bagian **Status Ekonomi** & **Status Rencana Kerja**).
* **Selesai bila:** tidak ada lagi rumus ekonomi di luar `economy.js`, dan `tests.html` serta semua fixture lulus.

---

## Fase 6 — Pet, Teks, dan Tampilan

### Langkah 6.1 — Pet: mood Peduli
* **File:** `js/pet/pet.js`, `style.css` (aturan `data-mood`).
* **Kirim ke AI:** `RULES.md`, `repomix-output.xml`, `pet.js` (hanya bagian `Pet.markup` dan `mood` yang relevan).
* **Tugas:** Mood `worry` (21:00 sampai 23:59 dengan Daily belum selesai) diganti `care` dengan ekspresi lebih lembut. Pet tetap kosmetik; `Pet.markProud()` dipanggil pada tiap Monster tuntas.
* **Selesai bila:** tidak ada lagi ekspresi cemas, dan mode gerak yang dikurangi tetap dihormati.

### Langkah 6.2 — Teks dua bahasa
* **File:** `js/bahasa/lang.js`, `js/ikon/ikon.js` (`TP`, `ST`).
* **Tugas:** Semua kunci baru ada di `LANG.id` dan `LANG.en`: nama tingkat, Relik, Chapter, pesan penolakan, Koin Menunggu, alasan bonus menunggu, Saran Kurs, jadwal evaluasi harga.
* **Selesai bila:** berganti bahasa tidak menampilkan nama kunci mentah.

### Langkah 6.3 — Gaya
* **File:** `style.css`.
* **Tugas:** Tambah `.t.elite`, `.t.monster`, slot Relik, kartu Koin Menunggu, dan kartu Saran Kurs. Tanpa merah untuk status netral. Uji tema terang, gelap, dan layar sempit.
* **Selesai bila:** tidak ada elemen yang meluber atau tidak terbaca pada kedua tema.

---

## Fase 7 — Uji dan Rilis

* **Langkah 7.1 — Uji migrasi dengan data nyata:** Jalankan fixture v1 nyata; cocokkan saldo, jumlah quest, jumlah Monster, Chapter, dan foto.
* **Langkah 7.2 — Uji skenario ekonomi:** Jalankan empat profil (Minimal, Ringan, Sedang, Intens) di aplikasi (ubah jam perangkat bila perlu) dan bandingkan dengan `simulasiMingguan` dan `docs/catatan-simulasi-rl.md`.
* **Langkah 7.3 — Uji offline dan pembaruan:** Pasang versi sebelumnya, isi data, lalu buka versi baru; periksa mode pesawat, dua tab, dan pesan muat ulang.
* **Langkah 7.4 — Uji cadangan:** Ekspor v2, impor v2, impor berkas v1, Merge, dan impor v2 ke aplikasi v1 (harus gagal dengan jelas).
* **Langkah 7.5 — Rilis dan pantau:** Buat cadangan, naikkan `CACHE_NAME` (mis. `btlb-shell-v5`), rilis, lalu pantau RL median, persentase hari melewati 600 menit, dan total Koin Menunggu. Ambang dua metrik terakhir ditetapkan setelah ada data nyata.
* **Selesai bila:** Langkah 7.1 sampai 7.4 lulus tanpa kehilangan data.