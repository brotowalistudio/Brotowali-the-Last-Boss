# DESIGN.md — Panduan Desain Halaman `site/` BTLB

Panduan ini mengunci identitas visual landing page Brotowali: The Last Boss (BTLB) agar rapi, ringan, punya karakter, dan tidak terlihat seperti template AI generik.

## 1. Karakter Visual
- Hangat, bersih, playful secukupnya, dan terasa seperti game produktivitas indie yang serius dirawat.
- Terang dan lega (bukan dark mode neon atau glassmorphism berat).
- Fokus ke kejelasan fungsi: dalam 5 detik pengunjung paham apa itu BTLB, bisa coba web app (`/app/`), dan bisa unduh APK Android.

## 2. Warna & Aset
- Warna dasar hangat (referensi utama): krem `#F6F3EC` (selaras dengan tubuh pet dan `ic_launcher_background.xml`).
- Warna gelap visor, aksen tombol, dan warna teks: WAJIB dibaca dari `site/style.css` dan `style.css` root proyek terlebih dulu — jangan mengarang palet baru yang bentrok dengan karakter pet.
- Pertahankan kontras teks yang nyaman dibaca (teks utama gelap di atas permukaan krem/putih, tombol utama kontras tinggi).
- Gunakan ikon dan aset asli yang sudah ada (`site/app/assets/icon-192.png`, `site/app/assets/icon-512.png`, atau screenshot/aset yang disetujui).

## 3. Tipografi & Spacing
- Batasi maksimal 1–2 keluarga font yang rapi dan terbaca jelas di HP maupun desktop; jika memakai system font stack atau font yang sudah dipakai di `site/style.css`, utamakan yang ringan.
- Hierarki tegas: 1 judul utama (hero) yang singkat, subjudul yang konkret, isi teks pendek per paragraf (maks 2–3 baris), lebar teks dibatasi agar nyaman dibaca.
- Beri ruang kosong (*whitespace*) yang lega antarbagian; jangan menempelkan kartu terlalu rapat ke tepi layar HP.

## 4. Tata Letak & Komponen
- **Mobile-first:** cek wajib di layar HP (~390px) dan desktop (~1280px–1440px). Tidak boleh ada *horizontal scroll*.
- **Hero:** langsung tampilkan ikon/identitas BTLB, kalimat nilai utama yang singkat, dan 2 CTA jelas:
  1. Tombol utama: **Download Android APK** — wajib tetap mengarah ke `https://github.com/brotowalistudio/Brotowali-the-Last-Boss/releases`.
  2. Tombol sekunder: buka versi web (`/app/`).
- **Bagian fitur:** ringkas, fokus ke manfaat nyata (misi harian/tantangan, pet ekspresif, koin & hadiah, pengingat/kalender, backup lokal).
- **Kartu & tombol:** gunakan sudut membulat yang konsisten, border tipis lembut, dan bayangan halus saja.
- **Footer:** tetap sisakan tautan ke `privacy.html`, `refund.html`, dan `terms.html`.

## 5. Yang Dilarang (Anti-Template AI)
- Dilarang memakai gradien ungu/biru neon, blob kabur dekoratif berlebihan, atau efek glow/shadow berat.
- Dilarang mengarang testimoni, jumlah unduhan, rating bintang, atau badge palsu.
- Dilarang membanjiri teks dengan emoji, tanda seru berlebihan, atau klaim marketing kosong.
- Dilarang mengunci teks nomor versi lama di landing page jika tidak diminta.

## 6. Batasan Proyek & Verifikasi
- Hanya boleh mengedit: `site/index.html`, `site/style.css` (dan `site/privacy.html`, `site/refund.html`, `site/terms.html` jika diminta secara eksplisit).
- Dilarang menyentuh `site/app/`, `www/`, `android/`, atau file kode aplikasi di root.
- Dilarang menjalankan `wrangler deploy`, `repomix`, atau `build-apk.ps1`.
- Jika Playwright MCP aktif, WAJIB:
  1. Buka `site/index.html` (lewat server lokal sementara seperti `npx.cmd serve` atau Python `http.server` bila perlu, lalu hentikan setelah selesai).
  2. Ambil screenshot **desktop (~1280px)** dan **HP (~390px)** sebelum dan sesudah edit.
  3. Periksa posisi tombol CTA, keterbacaan teks, jarak antarbagian, gambar pecah/terpotong, dan pastikan tidak ada overflow horizontal.
  4. Hapus file screenshot/log sementara dari repo sebelum laporan akhir.