# INDEX (dibuat otomatis)

Dibuat oleh `tools/buat-peta.js`. JANGAN diedit tangan; jalankan ulang skrip setelah mengubah kode.
Kolom Memakai dan Dipakai oleh berdasarkan kecocokan nama. Tanda ? berarti nama itu juga dipakai sebagai variabel lokal di file tersebut.

**19 file, 5.221 baris.** Pemeriksaan: tanpa kesalahan, 41 peringatan.

## Temuan

- Peringatan: js/bahasa/lang.js belum punya baris awal "// @tugas ..."
- Peringatan: js/data/import/cadangan.js belum punya baris awal "// @tugas ..."
- Peringatan: js/data/migrasi.js belum punya baris awal "// @tugas ..."
- Peringatan: js/data/penyimpanan.js belum punya baris awal "// @tugas ..."
- Peringatan: js/data/skema.js belum punya baris awal "// @tugas ..."
- Peringatan: js/ekonomi/economy.js belum punya baris awal "// @tugas ..."
- Peringatan: js/ekonomi/economy.js mulai gemuk (815 baris); pertimbangkan dipecah
- Peringatan: js/ikon/ikon.js belum punya baris awal "// @tugas ..."
- Peringatan: js/inti/boot.js belum punya baris awal "// @tugas ..."
- Peringatan: js/inti/db.js belum punya baris awal "// @tugas ..."
- Peringatan: js/inti/konfig.js belum punya baris awal "// @tugas ..."
- Peringatan: js/logika/aksi.js belum punya baris awal "// @tugas ..."
- Peringatan: js/logika/mesin.js belum punya baris awal "// @tugas ..."
- Peringatan: js/pet/pet.js belum punya baris awal "// @tugas ..."
- Peringatan: js/pet/pet.js mulai gemuk (1020 baris); pertimbangkan dipecah
- Peringatan: js/tampilan/dialog.js belum punya baris awal "// @tugas ..."
- Peringatan: js/tampilan/tampil-inti.js belum punya baris awal "// @tugas ..."
- Peringatan: js/tampilan/tampil-profil.js belum punya baris awal "// @tugas ..."
- Peringatan: js/tampilan/tampil-quest.js belum punya baris awal "// @tugas ..."
- Peringatan: js/tampilan/tampil-setelan.js belum punya baris awal "// @tugas ..."
- Peringatan: js/tampilan/tampil-shop.js belum punya baris awal "// @tugas ..."
- Peringatan: Tombol "reloadApp" (data-a="reloadApp") di js/data/penyimpanan.js belum punya handler case 'reloadApp': di aksi.js
- Peringatan: Tombol "chk" (data-a="chk") di js/logika/mesin.js belum punya handler case 'chk': di aksi.js
- Peringatan: Tombol "retrydb" (data-a="retrydb") di js/tampilan/tampil-inti.js belum punya handler case 'retrydb': di aksi.js
- Peringatan: Tombol "petc" (data-a="petc") di js/tampilan/tampil-inti.js belum punya handler case 'petc': di aksi.js
- Peringatan: Tombol "chk" (data-a="chk") di js/tampilan/tampil-inti.js belum punya handler case 'chk': di aksi.js
- Peringatan: Tombol "ren" (data-a="ren") di js/tampilan/tampil-quest.js belum punya handler case 'ren': di aksi.js
- Peringatan: Tombol "chk" (data-a="chk") di js/tampilan/tampil-quest.js belum punya handler case 'chk': di aksi.js
- Peringatan: Tombol "sn" (data-a="sn") di js/tampilan/tampil-setelan.js belum punya handler case 'sn': di aksi.js
- Peringatan: Tombol "sp" (data-a="sp") di js/tampilan/tampil-setelan.js belum punya handler case 'sp': di aksi.js
- Peringatan: Kunci teks tx('lv_0..2') di js/ikon/ikon.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('tab_') di js/tampilan/tampil-inti.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('lv_') di js/tampilan/tampil-profil.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('ls_') di js/tampilan/tampil-profil.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('p_e_') di js/tampilan/tampil-profil.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('fs_') di js/tampilan/tampil-quest.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('f_') di js/tampilan/tampil-quest.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('df_') di js/tampilan/tampil-quest.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('ls_') di js/tampilan/tampil-shop.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('lv_') di js/tampilan/tampil-shop.js belum terdaftar di lang.js (bisa tampil mentah di layar)
- Peringatan: Kunci teks tx('n_') di js/tampilan/tampil-shop.js belum terdaftar di lang.js (bisa tampil mentah di layar)

## Urutan muat (dari index.html)

1. `js/inti/db.js`
2. `js/pet/pet.js`
3. `js/ekonomi/economy.js`
4. `js/inti/konfig.js`
5. `js/bahasa/lang.js`
6. `js/ikon/ikon.js`
7. `js/data/skema.js`
8. `js/data/migrasi.js`
9. `js/data/penyimpanan.js`
10. `js/logika/mesin.js`
11. `js/tampilan/tampil-inti.js`
12. `js/tampilan/tampil-quest.js`
13. `js/tampilan/tampil-shop.js`
14. `js/tampilan/tampil-profil.js`
15. `js/tampilan/tampil-setelan.js`
16. `js/tampilan/dialog.js`
17. `js/data/import/cadangan.js`
18. `js/logika/aksi.js`
19. `js/inti/boot.js`

## js/bahasa/ (1 file, 428 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `lang.js` | (belum ada @tugas) | 428 | LANG | - | ikon.js |

## js/data/ (3 file, 1.145 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `migrasi.js` | (belum ada @tugas) | 448 | cekInvarianState(), migrasiV1keV2() | mesin.js?, skema.js | boot.js, cadangan.js, penyimpanan.js |
| `penyimpanan.js` | (belum ada @tugas) | 255 | mg(), corrupt, rev, storageReady, bootFailed, booting, importing, storageFailed, saveFailed, appOutdated, storageFailureKey, storageFailureType, +61 lagi | db.js, ikon.js, konfig.js, mesin.js, migrasi.js, skema.js, tampil-inti.js | aksi.js, boot.js, cadangan.js, db.js, dialog.js, ikon.js, mesin.js, pet.js, tampil-inti.js, tampil-profil.js, tampil-quest.js, tampil-setelan.js, tampil-shop.js |
| `skema.js` | (belum ada @tugas) | 442 | pad(), today(), v2Rules(), DEF(), $(), uid(), esc(), isTodayTs(), fmt(), isO(), merge(), MINS, +10 lagi | economy.js, ikon.js, konfig.js | aksi.js, boot.js, cadangan.js, dialog.js, mesin.js, migrasi.js, penyimpanan.js, tampil-inti.js, tampil-profil.js, tampil-quest.js, tampil-setelan.js, tampil-shop.js |

## js/data/import/ (1 file, 340 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `cadangan.js` | (belum ada @tugas) | 340 | cekInvarianV2(), imp(), remapImportedPhotos(), importCandidate(), applyMerge() | db.js, dialog.js, ikon.js, mesin.js, migrasi.js, penyimpanan.js, skema.js, tampil-inti.js, tampil-setelan.js | aksi.js |

## js/ekonomi/ (1 file, 815 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `economy.js` | (belum ada @tugas) | 815 | Economy {V2, koinMonster, kuotaSulit, tentukanPengali, bonusMini, bonusMiniLama, …} | - | mesin.js, skema.js |

## js/ikon/ (1 file, 256 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `ikon.js` | (belum ada @tugas) | 256 | tx(), TP {bos, mini, elite, monster, daily}, ST {belum, berjalan, selesai}, loc(), LV, mbtiSvg(), ICONS {brain, bolt, sparkles, eye, ear, hand, …}, hasI(), ico(), PERS_GRP, IG {kog, skl, pers, lrn, hob}, IGK {personality, learning, hobbies}, +5 lagi | lang.js, penyimpanan.js | aksi.js, boot.js, cadangan.js, db.js?, dialog.js, mesin.js, penyimpanan.js, pet.js?, skema.js, tampil-inti.js, tampil-profil.js, tampil-quest.js, tampil-setelan.js, tampil-shop.js |

## js/inti/ (3 file, 297 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `boot.js` | (belum ada @tugas) | 53 | boot() | db.js, ikon.js, mesin.js, migrasi.js, penyimpanan.js, skema.js, tampil-inti.js, tampil-setelan.js | aksi.js |
| `db.js` | (belum ada @tugas) | 242 | BTLBDB {open, loadState, getState, putState, getSnapshotV1, putPhoto, …} | ikon.js?, penyimpanan.js | aksi.js, boot.js, cadangan.js, penyimpanan.js |
| `konfig.js` | (belum ada @tugas) | 2 | KEY, OLD_KEY, LOCK_DAYS | - | mesin.js, penyimpanan.js, skema.js, tampil-setelan.js |

## js/logika/ (2 file, 331 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `aksi.js` | (belum ada @tugas) | 195 |  | boot.js, cadangan.js, db.js, dialog.js, ikon.js, mesin.js, penyimpanan.js, pet.js, skema.js, tampil-inti.js, tampil-profil.js, tampil-quest.js, tampil-setelan.js, tampil-shop.js | - |
| `mesin.js` | (belum ada @tugas) | 136 | Q(), tt, toast(), addCoins(), prog(), sync(), hitungBonusMini(), upd(), syncTodayLog(), syncAll(), DIF {easy, medium, hard}, ECO(), +44 lagi | dialog.js, economy.js, ikon.js, konfig.js, penyimpanan.js, pet.js, skema.js, tampil-inti.js, tampil-quest.js, tampil-setelan.js | aksi.js, boot.js, cadangan.js, migrasi.js?, penyimpanan.js, tampil-inti.js, tampil-quest.js, tampil-setelan.js, tampil-shop.js |

## js/pet/ (1 file, 1.020 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `pet.js` | (belum ada @tugas) | 1.020 | Pet {markup, start, stop, poke, setVariant, markProud, …} | ikon.js?, penyimpanan.js | aksi.js, mesin.js, tampil-inti.js, tampil-quest.js, tampil-setelan.js |

## js/tampilan/ (6 file, 589 baris)

| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |
| --- | --- | ---: | --- | --- | --- |
| `dialog.js` | (belum ada @tugas) | 18 | dlgD, cdlgD, skip, wantF, fsDepth, qSearch, nSearch, nTagF, doneOpen, doneAuto, questLim, doneLim, +12 lagi | ikon.js, penyimpanan.js, skema.js, tampil-quest.js | aksi.js, cadangan.js, mesin.js, tampil-inti.js, tampil-profil.js, tampil-quest.js, tampil-setelan.js |
| `tampil-inti.js` | (belum ada @tugas) | 80 | hasData(), bkAge(), bkDue(), bkDot(), render(), NAV, fitBio(), vHome() | dialog.js, ikon.js, mesin.js, penyimpanan.js, pet.js, skema.js, tampil-profil.js, tampil-quest.js, tampil-setelan.js, tampil-shop.js | aksi.js, boot.js, cadangan.js, mesin.js, penyimpanan.js, tampil-quest.js, tampil-setelan.js |
| `tampil-profil.js` | (belum ada @tugas) | 107 | NTAGS, NTGL {ide, jurnal, refleksi}, vNotesList(), vFsNotes(), PF_G {characteristics, skills, personality, hobbies, learning}, vProfile(), vFsProf(), pcatList(), openPcat(), vFsPcat(), openPview(), vFsPview(), +6 lagi | dialog.js, ikon.js, penyimpanan.js, skema.js, tampil-quest.js | aksi.js, tampil-inti.js, tampil-quest.js |
| `tampil-quest.js` | (belum ada @tugas) | 179 | lbRead(), fsClear(), fsShow(), fsPop(), fsClose(), fsRead(), vFsLabos(), fsAuto(), openQ(), vFsQuest(), fsSubmit(), lbCele(), +4 lagi | dialog.js, ikon.js, mesin.js, penyimpanan.js, pet.js, skema.js, tampil-inti.js, tampil-profil.js, tampil-setelan.js | aksi.js, dialog.js, mesin.js, tampil-inti.js, tampil-profil.js |
| `tampil-setelan.js` | (belum ada @tugas) | 91 | vSettings(), BGS, PRIS, rgb(), hex(), mix(), lum(), applyTheme(), askNext() | dialog.js, ikon.js, konfig.js, mesin.js, penyimpanan.js, pet.js, skema.js, tampil-inti.js | aksi.js, boot.js, cadangan.js, mesin.js, tampil-inti.js, tampil-quest.js |
| `tampil-shop.js` | (belum ada @tugas) | 114 | vShop(), mRange(), mName(), jdCache, jd(), rBox(), story(), vJourney() | ikon.js, mesin.js, penyimpanan.js, skema.js | aksi.js, tampil-inti.js |

