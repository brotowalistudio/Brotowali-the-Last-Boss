# Catatan Simulasi & Kalibrasi Ekonomi BTLB (LABOS) v2

Dokumen ini mencatat hasil simulasi mesin ekonomi murni (`economy.js` — Langkah 1.8) untuk memverifikasi keseimbangan perolehan koin mingguan serta jadwal pencapaian ambang **Rasio Likuiditas (RL) 21, 28, dan 35** sebelum aturan v2 dihubungkan ke antarmuka aplikasi.

---

## 1. Kalibrasi 4 Profil Pengguna Mingguan (Bagian 4.7)

Seluruh angka dihitung menggunakan fungsi murni `Economy.simulasiMingguan(profil)` berdasarkan konstanta `Economy.V2`:

| Profil Pengguna | Komposisi Aktivitas Harian | Koin Dasar / Minggu | Total Bonus / Minggu | Total Koin / Minggu | Rata-rata / Hari |
| :--- | :--- | ---: | ---: | ---: | ---: |
| **Minimal** | 1 Monster Mudah 15 menit/hari (`15 × 7`) | 105 | 0 | **105** | 15 |
| **Ringan** | 2 Monster Sedang 30 menit/hari (`90 × 7`) | 630 | 0 | **630** | 90 |
| **Sedang** | 180 menit/hari (`1 Sulit + 2 Sedang + 3 Mudah = 240`) + 20 Daily prioritas + Bonus Mini (`36`) + Streak 4 hari (`4`) | 1.820 | 280 | **2.100** | 300 |
| **Intens** | Plafon penuh 600 menit/hari (`30% Sulit = 360`, `60% Sedang = 540`, `10% Mudah = 60` = `960`) + Bonus Mini 15% (`144`) | 6.720 | 1.008 | **7.728** | 1.104 |

---

## 2. Simulasi Pencapaian Ambang RL 21 / 28 / 35 (Horizon 60 Hari)

Parameter evaluasi `Economy.V2.inflation`:
- **Masa tenggang**: 14 hari pertama (`graceDays = 14`, inflasi terkunci `0%`).
- **Frekuensi evaluasi**: setiap **2 hari aktif** (`evalActiveDays = 2`).
- **Ambang bebas inflasi**: `RL < 21` (`rlFreeLimit = 21`), lalu target naik `+10%` per kelipatan `7` hari RL, dibatasi maksimal `+10%` per evaluasi (`maxStepPct = 10`).
- **Pemicu Saran Kurs**: muncul setelah **2 evaluasi berturut-turut** mencatat `RL >= 14`.

### Skenario A — Menabung 50% Penghasilan Tanpa Hadiah Tersemat (`nilaiHadiahTersemat = 0`)

| Profil | Koin/Hari | Tabungan/Hari | Belanja/Hari | Saran Kurs (`2× RL ≥ 14`) | Ambang RL 21 (`10%`) | Ambang RL 28 (`20%`) | Ambang RL 35 (`30%`) | Inflasi Hari ke-60 |
| :--- | ---: | ---: | ---: | :--- | :--- | :--- | :--- | ---: |
| **Minimal** | 15 | 7 | 8 | Hari ke-18 | Hari ke-24 | Hari ke-32 | Hari ke-40 | 50% |
| **Ringan** | 90 | 45 | 45 | Hari ke-16 | Hari ke-22 | Hari ke-28 | Hari ke-36 | 60% |
| **Sedang** | 300 | 150 | 150 | Hari ke-16 | Hari ke-22 | Hari ke-28 | Hari ke-36 | 60% |
| **Intens** | 1.104 | 552 | 552 | Hari ke-16 | Hari ke-22 | Hari ke-28 | Hari ke-36 | 60% |

### Skenario B — Menabung 50% Penghasilan Dengan 1 Hadiah Tersemat (`nilaiHadiahTersemat = 14 × tabungan harian`)

| Profil | Saldo Tersemat | Saran Kurs (`2× RL ≥ 14`) | Ambang RL 21 (`10%`) | Ambang RL 28 (`20%`) | Ambang RL 35 (`30%`) | Inflasi Hari ke-60 |
| :--- | ---: | :--- | :--- | :--- | :--- | :--- |
| **Minimal** | 98 koin | Hari ke-32 (+14 hari) | Hari ke-38 (+14 hari) | Hari ke-46 (+14 hari) | Hari ke-54 (+14 hari) | 30% |
| **Ringan** | 630 koin | Hari ke-30 (+14 hari) | Hari ke-36 (+14 hari) | Hari ke-42 (+14 hari) | Hari ke-50 (+14 hari) | 40% |
| **Sedang** | 2.100 koin | Hari ke-30 (+14 hari) | Hari ke-36 (+14 hari) | Hari ke-42 (+14 hari) | Hari ke-50 (+14 hari) | 40% |
| **Intens** | 7.728 koin | Hari ke-30 (+14 hari) | Hari ke-36 (+14 hari) | Hari ke-42 (+14 hari) | Hari ke-50 (+14 hari) | 40% |

---

## 3. Kesimpulan & Rekomendasi Parameter `Economy.V2`

1. **Skala Netral & Adil (*Scale-Invariant*)**: Karena RL membagi saldo mengendap dengan rata-rata pengeluaran harian pengguna sendiri, profil **Minimal** (`105` koin/minggu) dan **Intens** (`7.728` koin/minggu) memiliki kurva perlindungan inflasi yang hampir identik jika rasio menabungnya sama. Pemain pekerja keras tidak dihukum karena pendapatannya besar.
2. **Saran Kurs Berfungsi Sebagai Peringatan Dini**: Pada penabung 50% tanpa Hadiah Tersemat, Saran Kurs aktif pada **hari ke-16 s.d. ke-18**—memberi jeda **6 hari lebih awal** sebelum inflasi 10% pertama aktif pada hari ke-22 s.d. ke-24.
3. **Hadiah Tersemat Efektif Melindungi Tabungan Besar**: Menyematkan 1 hadiah target bernilai 2 minggu tabungan menggeser seluruh ambang RL mundur tepat **+14 hari**, memberi ruang aman bagi pengguna yang menabung untuk hadiah berdurasi panjang.
4. **Kenaikan Bertahap (`maxStepPct = 10`) Mencegah Kejutan Harga**: Bahkan pada penabung ekstrem (80% ditabung), inflasi tetap naik bertahap maksimal +10% per 2 hari aktif setelah masa tenggang 14 hari berakhir.
5. **Rekomendasi**: Seluruh konstanta pada `Economy.V2` **sudah seimbang dan siap dikunci** sebagai fondasi Fase 2 dan seterusnya tanpa perlu mengubah angka dasar.