# CODEMAP — BTLB / LABOS (Brotowali The Last Boss)

Peta konteks untuk AI. Baca file ini dulu, lalu hanya file yang disebut di tugas. Jangan minta seluruh proyek.
Terakhir diperbarui: 3 Des 2026, setelah Fase 2B (app.js dipecah). Perbarui file ini di commit yang sama setiap ada fungsi baru, dipindah, atau dihapus.

## 1. Ringkasan proyek

- Aplikasi web satu halaman untuk produktivitas bergaya game: quest, koin, Shop hadiah, Perjalanan (riwayat), Profil. Bahasa UI: Indonesia dan Inggris.
- Vanilla JavaScript. Tanpa build, tanpa npm, tanpa framework. Dijalankan lewat `index.html` + PWA offline (`sw.js`).
- Semua file di `js/` adalah `<script>` biasa yang berbagi satu lingkup global (BUKAN ES module). Jangan pakai `import`/`export`.
- Data disimpan di IndexedDB `BTLB_Database` (versi 1, JANGAN dinaikkan): store `state` (kunci `app_state`, cadangan `snapshot-v1`, kunci lama `main`) dan store `photos` (Blob foto).
- Rencana kerja besar: update ke "Tatanan Baru & Makroekonomi v2" (dokumen rencana kerja terpisah). Lihat bagian 9 untuk status.

## 2. Aturan untuk AI saat mengubah kode

1. Kerjakan hanya langkah yang diminta. Jangan ubah, rapikan, atau ganti nama kode lain.
2. Beri fungsi yang diganti secara utuh (nama fungsi + isinya), jangan seluruh file, kecuali file baru.
3. Semua teks yang tampil ke pengguna lewat `tx('kunci')` dan harus ditambahkan ke `LANG.id` DAN `LANG.en` di `js/lang.js`.
4. Angka aturan ekonomi tidak boleh ditulis di app: baca dari `Economy.V2` / fungsi `Economy.*` (`js/economy.js`).
5. Jangan pakai `localStorage` untuk data baru. Tulis data hanya lewat `save()` / `saveSoon()` / `commit()`.
6. Jangan sentuh `db.js` (versi IndexedDB tetap 1), dan jangan ubah pola `data-a` di `aksi.js` tanpa diminta.
7. Setiap file baru di `js/` harus ditambahkan ke `index.html` (urutan penting) DAN `SHELL_FILES` di `sw.js` (dan `CACHE_NAME` dinaikkan).
8. Setelah perubahan: `tests.html` harus tetap hijau dan Console aplikasi harus bersih.

## 3. Urutan muat script (index.html dan sw.js harus sama)

`db.js, pet.js, economy.js, konfig.js, lang.js, ikon.js, skema.js, migrasi.js, penyimpanan.js, mesin.js, tampil-inti.js, tampil-quest.js, tampil-shop.js, tampil-profil.js, tampil-setelan.js, dialog.js, cadangan.js, aksi.js, boot.js`

Aturan urutan: file yang menjalankan kode langsung saat dimuat harus setelah yang dipakainya.
- `penyimpanan.js` menjalankan `let S=fix(DEF())` saat dimuat, jadi harus setelah `skema.js`.
- `dialog.js` memakai `PAGE` (didefinisikan di `skema.js`) dan menempelkan listener ke elemen `<dialog>`.
- `tampil-setelan.js` memanggil `tx()` saat dimuat (daftar warna `BGS`/`PRIS`).
- `boot.js` harus paling akhir: ia memulai aplikasi.
- Gejala salah urutan: Console menulis `X is not defined` saat halaman dimuat.

## 4. Peta file

Format: file — tanggung jawab. Daftar fungsi/konstanta tingkat atas (urut seperti di file).

### Fondasi
- `db.js` — `BTLBDB`: IndexedDB. `open, loadState, putState, getSnapshotV1, atomicUpdate(stateAtauMutator, foto?, opsi?), putPhoto, putPhotos, getPhoto, photoBytes, delPhotos, photoKeys, clearPhotos`. `atomicUpdate(fungsi)` = migrasi atomik (baca, simpan snapshot-v1, jalankan fungsi, tulis); `atomicUpdate(objek, foto, {replacePhotos})` = tulis state dan foto sekaligus (dipakai impor).
- `pet.js` — `Pet`: hewan peliharaan di Beranda. API: `markup, start, stop, setVariant, markProud, markFocus`. Murni kosmetik (tanpa XP).
- `economy.js` — `Economy`: mesin hitung ekonomi v2, MURNI (tanpa DOM/`S`/tanggal sistem; tanggal lewat parameter). API: `V2` (semua konstanta), `koinMonster, kuotaSulit, tentukanPengali, bonusMini, bonusMiniLama, dividenBos, cekBonus, hariBeruntun, rasioStreak, hitungBonusStreak, hitungPlafonHarian, jadwalkanKoinMenunggu, cairkanKoinMenunggu, hargaItemShop, kuotaMingguanShop, cekKuotaShop, cekGantiHadiahTersemat, hitungRL, targetInflasiRL, evaluasiInflasi, cekSaranKurs, simulasiMingguan, simulasiAmbangRL`. Diuji oleh `tests.html`.
- `konfig.js` — `KEY`, `OLD_KEY` (kunci localStorage lama, hanya untuk migrasi baca), `LOCK_DAYS`.
- `lang.js` — `LANG`: kamus teks (format `kunci::Indonesia::English`), dibaca menjadi `LANG.id` dan `LANG.en`.
- `ikon.js` — `tx(kunci, ...arg)` (ambil teks sesuai `S.lang`), `TP`/`ST` (nama tipe/status), `loc`, `LV` (level keahlian), `ICONS`, `ico(nama)`, `IG/IGK/ICL/icl` (grup ikon profil), `mbtiSvg`, `cleanPhotoIds`.

### Data dan penyimpanan
- `skema.js` — bentuk data dan pembersih. `pad, today, v2Rules` (aturan dari `Economy.V2`), `DEF()` (state awal v2), helper (`$`, `uid`, `esc`, `fmt`, `isO`, `merge`, `clampN`), konstanta (`MINS`, `LOG_MAX`, `MAXN`, `PAGE`, `STORY_MAX`, `BK_DAYS`, `RLV`), `normItems`, `normQuest`, `fix(raw)` (merapikan SELURUH state, aman untuk data v1 maupun v2; di sinilah aturan induk quest dan tautan ditegakkan).
- `migrasi.js` — `cekInvarianState(v1, v2)` dan `migrasiV1keV2(state)`: murni, idempoten, melempar error bila invarian gagal (saldo, jumlah quest, induk yatim, aturan lama).
- `penyimpanan.js` — state global dan simpan. `mg`, `save()`, `saveSoon()` (debounce 300 ms), `flushSave()`, `queueWrite`, `reportStorageFailure`, `updateStorageAlert`, `markAppOutdated`, `readLegacyRaw`; foto: `allPhotoIds, gcPhotos, dropPhotos, commitPhotoList, maxBySlot, draftBySlot, photoEditor, photoView, hydratePhotos, compressPhoto, onPhotoFile, detachPhoto`; cadangan: `backupJSON()`. Di sini `let S` dan variabel tampilan global dideklarasikan.

### Logika
- `mesin.js` — aturan main (file yang paling sering berubah). Quest: `Q(id)`, `prog, sync, upd, syncAll, syncTodayLog, done, delQuest, commit`. Koin: `addCoins, earn, tEntry, over, payDaily, payItem, payBosDiv, payBonus, settleStreak, prio, sNow`. Bonus: `hitungBonusMini`. Item: `hq, mult, koinItem, isLk, selChange`. Shop: `basePrice, price, wkLimit, wkLeft, calcRL, evalMonday`. Harian: `dailyReset, dayShift, prevDay`. Lain: `toast`, `escBar/openEsc` (escrow v1), `gmSave`, `resetUI`, `leave`, `dRow/starB/stNote/dv` (baris Daily).

### Tampilan (setiap `v*` mengembalikan string HTML)
- `tampil-inti.js` — `render()` (menggambar ulang halaman), `NAV`, `hasData`, `bkDot/bkAge`, `fitBio`, `vHome` (Beranda).
- `tampil-quest.js` — layar penuh bertingkat: `fsShow, fsPop, fsClose, fsClear, fsRead`; form: `vFsLabos, lbRead, openQ, vFsQuest, fsSubmit, fsAuto`; daftar: `vQuest, vQList, vCard, vBody`; `lbCele`.
- `tampil-shop.js` — `vShop`, `vJourney`, `jd` (ringkasan bulan), `story` (prompt Cerita Bulanku), `rBox`, `mName/mRange`.
- `tampil-profil.js` — catatan (`vNotesList, vFsNotes`) dan Profil (`vProfile, vFsProf, pcatList, vFsPcat, vFsPview, vFsPedit, vFsPicon, vFsPfrows`, pembuka `open*`).
- `tampil-setelan.js` — `vSettings` (tab pref, gm, tema, data), tema (`applyTheme`, `BGS/PRIS`, helper warna), `askNext` (dialog refleksi saat quest selesai), listener `visibilitychange` dan `pagehide`.

### Interaksi dan penutup
- `dialog.js` — `showC/askConfirm/closeC` (konfirmasi), `showD/closeD` (dialog), `hp/hback` (riwayat browser agar tombol Back menutup dialog dulu), listener `popstate`. Menyimpan state paginasi dan pencarian (`questLim, doneLim, nLim, qSearch, nSearch, bkHide`).
- `cadangan.js` — `imp(raw)` (impor JSON v1/v2), `cekInvarianV2`, `remapImportedPhotos`, `importCandidate`, `applyMerge(f)` (gabung data).
- `aksi.js` — SEMUA penerima event: `click` (switch pada `data-a`), `change` (termasuk centang item `chk`), `focusout`, `input`, `submit` (tambah item), `keydown` (Esc).
- `boot.js` — `boot()`: buka DB, migrasi bila `v<2`, `S=fix(mg(stored))`, `dailyReset()`, `render()`. Juga `setInterval` 60 dtk cek pergantian hari.

## 5. State global (dideklarasikan di `penyimpanan.js`, `dialog.js`)

- `S` = seluruh data tersimpan (bagian 6). Satu-satunya yang ditulis ke IndexedDB.
- Tampilan (tidak disimpan): `tab` (home, quest, perjalanan, shop, profil, pengaturan), `setTab` (pref, gm, tema, data), `filter` (filter daftar quest), `open` (Set kartu terbuka), `aturS` (Set kartu mode Atur), `draft` (draf Aturan GM), `nd` (draf catatan baru), `jTab/mo/yr/cbDay` (Perjalanan), `shTab`, `bioOpen`, `pcq`, `ask` (antrean dialog refleksi), `curQ`, `lbd`.
- Layar penuh: `fs` (objek layar aktif; `fs.k` salah satu: `notes, labos, quest, prof, pcat, pview, pedit, picon, pfrows`), `fsStack`, `fsDepth`.
- Status penyimpanan: `storageReady, bootFailed, booting, importing, storageFailed, saveFailed, appOutdated, rev` (naik tiap `save()`; kunci cache `jd()`).

## 6. Model data `S` (versi 2; lihat `DEF()` dan `fix()` di `skema.js`)

Field utama: `v` (=2), `lang`, `coins`, `quests[]`, `relik[]` (maks 3), `chapters[]`, `labos` (LABOS aktif, jalur lama), `labosArchive[]` (jalur lama), `notes[]`, `profile{}`, `shop[]`, `coinLog[]`, `buyLog[]`, `ledger[]` (buku besar), `menunggu[]` (Koin Menunggu), `dayLog{}` (rekap Daily per tanggal), `theme{bg,pri}`, `prefs{petMode,petVariant}`, `pet`, `lastDaily`, `lastBackup`, `rules` (tidak dipakai lagi), `economy{}`.

`economy`: `kursGM, gmLockUntil, pendingGmConfig, firstUsedAt, currentInflationPct, lastMondayEval, lastRL, rlv, actDay, dailyBalanceHistory[], streak{last,n}, escrowCoins, escrowLogs[]` (v1, akan diganti Koin Menunggu), `maxSeen, hariAktif, siklusEval, pinId, pinGantiAt, saranBeruntun, migrasiV1Selesai`.

Quest (`S.quests[]`), tipe: `bos | mini | elite | monster | daily`. Field: `id, type, title, note, status (belum|berjalan|selesai), parentId, tautan ({jenis:'labos'|'relik', id} atau null), mulaiKerja, selesai, doneAt, isLocked, bonusStatus (none|menunggu|cair|tidakBerlaku), bonusAmount, aturanLama (hanya mini), photoIds, reflection, items[]`.
- Monster tambahan: `menit` (15/25/30/45; 5/10 hanya bila `legacy`), `kesulitan` (easy|medium|hard), `legacy`, `legacyKoin`, `paid`.
- Aturan induk yang ditegakkan `fix()` (induk yang boleh): bos: tidak ada; mini: bos; elite: bos atau mini; monster: bos, mini, atau elite; daily: tidak ada. Tidak boleh siklus atau induk yatim.
- `items[]` hanya dipakai Daily Quest: `{id,text,done,paid,coins(10-30),star,pri,sb,got,aturanLama}`. Item proyek v1 diubah menjadi quest `monster` oleh `migrasiV1keV2`.
- Tautan emosional (`tautan`) hanya tampilan; tidak memengaruhi koin.

## 7. Alur penting

- **Boot:** `boot()` → `BTLBDB.open/loadState` → bila `v<2`: `BTLBDB.atomicUpdate(migrasiV1keV2)` (otomatis simpan `snapshot-v1`) → `S=fix(mg(stored))` → `dailyReset()` → `render()`. Gagal → mode pemulihan (`bootFailed`), data lama TIDAK ditimpa.
- **Simpan:** `save()` → salin JSON `S` → `queueWrite(BTLBDB.putState)`. `saveSoon()` untuk ketikan. `commit()` = `save()` + `render()` + `askNext()`.
- **Render:** `render()` memilih layar penuh (`fs`) atau salah satu `V[tab]()`, lalu `hydratePhotos()`. Semua perubahan tampilan = ubah state lalu panggil `render()`.
- **Event:** satu listener `click` di `aksi.js`; tombol punya `data-a="nama"`; cabang `switch(d.a)`. Centang item = event `change` dengan `data-a="chk"`.
- **Centang item:** `chk` → `it.done` → bila belum `paid`: `payDaily` (Daily) atau `payItem` (proyek, v1) → `syncAll(q)` → `commit()`.
- **Quest selesai:** `upd(q)` → `sync(q)`; bila baru selesai → `done(q)` (isi `doneAt`, hitung `hitungBonusMini`, antre dialog refleksi `ask`).
- **Reset harian:** `dailyReset()` hanya maju (jam mundur tidak mereset): rekam `dayLog`, kosongkan centang Daily, panggil `evalMonday()`.
- **Cadangan:** `backupJSON()` → `{format:'btlb-backup', version:2, state, photos{id:{type,data base64}}}`. `imp()` menerima versi 1 (dimigrasi) dan 2; validasi + invarian SEBELUM menyentuh DB; pilihan Timpa atau Gabung (`applyMerge`).
- **Foto:** disimpan sebagai Blob di store `photos`, state hanya menyimpan id. Foto yatim dibersihkan `gcPhotos()`. Slot foto: `labos` (maks 3), `quest` (bos 2, mini 1), `note-new`/`note-edit` (1).

## 8. Ekonomi: v1 (masih di mesin.js) vs v2 (economy.js)

Sudah memakai `Economy`: `hitungBonusMini` (via `tentukanPengali` dan `bonusMini`, dengan jalur `aturanLama`), `v2Rules` (konstanta).
Masih rumus v1 di `mesin.js` (diganti di Fase 5): `hq/mult/koinItem` (kuota Sulit, koin item), `payItem` (plafon 600 menit → escrow), `payBosDiv` (30%, 15–1500), `payBonus`, `earn(..., hold)`/`over()`/`escBar`/`openEsc` (escrow), `payDaily` + `sNow` (streak reset ke 1), `wkLimit/wkLeft` (kuota Shop), `calcRL/evalMonday/rlPct` (inflasi mingguan, RL 7 hari).

## 9. Status rencana kerja

- Selesai: Fase 0 (persiapan), Fase 1 (`economy.js` + `tests.html`), Fase 2 (skema v2, migrasi, snapshot, cadangan, service worker), Fase 2B (pecah app.js, urutan script, `btlb-shell-v3`).
- Berikutnya: Fase 3 (hierarki quest 4 tingkat), lalu Fase 4 (LABOS/Relik/Chapter), Fase 5 (ekonomi v2), Fase 6 (Pet "Peduli", teks, gaya), Fase 7 (uji dan rilis).
- Keputusan tetap: Monster = quest sendiri; IndexedDB tetap versi 1; grandfather (`aturanLama`) untuk Mini Bos yang sedang berjalan; dividen Bos selalu rumus v2.
- PERHATIAN (kondisi sementara sampai Fase 3 selesai): `migrasiV1keV2` sudah memindahkan item Bos/Mini Bos menjadi quest `monster`, tetapi `prog`, `sync`, `vCard`, `vBody`, `vHome`, dan handler `chk` masih membaca `q.items`. Akibatnya Bos/Mini Bos hasil migrasi bisa tampil tanpa langkah sampai Langkah 3.2–3.6 dikerjakan. Jangan pakai data nyata untuk uji harian sebelum itu; uji dengan fixture.

## 10. Kalau mau mengubah X, buka file Y

| Mau mengubah | File |
| --- | --- |
| Teks yang tampil | `lang.js` (id dan en) |
| Angka aturan ekonomi | `economy.js` (`V2`), bukan app |
| Bentuk/validasi data, tipe quest, aturan induk | `skema.js` (`fix`, `DEF`) |
| Migrasi data lama | `migrasi.js` |
| Cara quest selesai, status induk, bonus, koin | `mesin.js` |
| Form quest, kartu quest, daftar quest | `tampil-quest.js` |
| Beranda, kerangka layar, menu bawah | `tampil-inti.js` |
| Shop, Perjalanan, Cerita Bulanku | `tampil-shop.js` |
| Profil dan catatan | `tampil-profil.js` |
| Pengaturan, tema, dialog refleksi | `tampil-setelan.js` |
| Apa yang terjadi saat tombol ditekan | `aksi.js` (cari `data-a`) |
| Ekspor/impor/gabung data | `cadangan.js`, `penyimpanan.js` (`backupJSON`) |
| Foto | `penyimpanan.js` |
| Hewan peliharaan | `pet.js` |
| Offline / cache | `sw.js` |

## 11. Template permintaan ke AI

```
Konteks: proyek BTLB. Berikut CODEMAP.md dan file yang relevan: <tempel>.
Tugas: kerjakan HANYA Langkah <X.Y> dari rencana kerja: <tempel teks langkah>.
Aturan: jangan ubah kode lain; beri fungsi yang diganti utuh (bukan seluruh file);
teks baru ke LANG id+en; angka ekonomi dari Economy.V2; sebutkan file mana yang berubah
dan bagian CODEMAP.md mana yang perlu diperbarui.
```
