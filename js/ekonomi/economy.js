// @tugas: Mesin ekonomi BTLB (LABOS) v2 yang murni, deterministik, dan tanpa ketergantungan DOM
/* Mesin ekonomi BTLB (LABOS) v2: murni, deterministik, tanpa ketergantungan DOM. */
const Economy = (() => {
  function deepFreeze(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    Object.keys(obj).forEach(k => deepFreeze(obj[k]));
    return Object.freeze(obj);
  }

  const RULES = deepFreeze({
    monster: {
      minutes: [15, 25, 30, 45],
      legacyMinutes: [5, 10],
      mult: {
        easy: 1,
        medium: 1.5,
        hard: 2,
        hardOverflow: 1.5
      },
      hardQuota: {
        ratio: 0.3,
        minItems: 3
      }
    },
    dailyCap: {
      minutes: 600
    },
    escrow: {
      days: 4,
      portion: 0.25
    },
    bonus: {
      mini: {
        ratio: 0.15,
        max: 300,
        minPaidMinutes: 120,
        minWorkDays: 3
      },
      bos: {
        ratio: 0.10,
        max: 1500,
        minPaidMinutes: 600,
        minWorkDays: 14
      }
    },
    daily: {
      maxPriority: 5,
      nonPriorityCoin: 1,
      maxNonPriorityDaily: 10
    },
    streak: {
      missPenalty: 2,
      minLevel: 1,
      bonusPerDay: 0.05,
      maxBonus: 0.25
    },
    shop: {
      kursOptions: [2, 3, 4, 5],
      defaultKurs: 3,
      gmLockDays: 14,
      maxMinutes: 480,
      longThreshold: 60,
      longMult: 1.25,
      weeklyQuota: {
        shortMaxMinutes: 45,
        shortLimit: 14,
        mediumMaxMinutes: 480,
        mediumLimit: 3,
        longLimit: 1
      },
      pinned: {
        maxSlots: 1,
        swapCooldownDays: 14
      }
    },
    inflation: {
      graceDays: 14,
      evalActiveDays: 2,
      rlFreeLimit: 21,
      rlStepDays: 7,
      stepPct: 10,
      maxPct: 100,
      maxStepPct: 10,
      kursAdviceRlThreshold: 14,
      kursAdviceConsecutiveEvals: 2
    }
  });

  // Pembulatan setengah ke atas (half-up) yang aman dari galat floating-point JS
  function roundHalfUp(n) {
    return Math.floor(n + 0.5 + 1e-9);
  }

  // Mengurai string tanggal kalender 'YYYY-MM-DD' menjadi milidetik tengah malam UTC murni
  function parseTanggalUTC(tglStr) {
    if (typeof tglStr !== 'string') return NaN;
    const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tglStr.trim());
    if (!cocok) return NaN;
    const tahun = Number(cocok[1]);
    const bulan = Number(cocok[2]) - 1;
    const hari = Number(cocok[3]);
    const utc = Date.UTC(tahun, bulan, hari);
    const cek = new Date(utc);
    if (cek.getUTCFullYear() !== tahun || cek.getUTCMonth() !== bulan || cek.getUTCDate() !== hari) {
      return NaN;
    }
    return utc;
  }

  // Menambahkan sejumlah hari kalender ke string 'YYYY-MM-DD' secara aman di UTC
  function tambahHariUTC(tglStr, jumlahHari) {
    const utc = parseTanggalUTC(tglStr);
    if (Number.isNaN(utc)) return '';
    const msPerHari = 86400000;
    const hasil = new Date(utc + jumlahHari * msPerHari);
    const tahun = hasil.getUTCFullYear();
    const bulan = String(hasil.getUTCMonth() + 1).padStart(2, '0');
    const hari = String(hasil.getUTCDate()).padStart(2, '0');
    return `${tahun}-${bulan}-${hari}`;
  }

  function koinMonster(menit, kesulitan, dalamKuota) {
    const m = Math.max(0, Number(menit) || 0);
    const multMap = RULES.monster.mult;
    let pengali = multMap.easy;

    if (kesulitan === 'medium') {
      pengali = multMap.medium;
    } else if (kesulitan === 'hard') {
      pengali = dalamKuota === true ? multMap.hard : multMap.hardOverflow;
    }

    return roundHalfUp(m * pengali);
  }

  // Menghitung kuota maksimal Monster 'hard' dalam satu wadah (Mini Bos, Bos, atau wadah harian Monster mandiri)
  function kuotaSulit(jumlahAnak) {
    const n = Math.max(0, Math.floor(Number(jumlahAnak) || 0));
    const { ratio, minItems } = RULES.monster.hardQuota;
    if (n < minItems) return 0;
    return Math.max(1, Math.floor(n * ratio + 1e-9));
  }

  // Menentukan status kuota, pengali, dan koin tiap Monster dalam satu wadah tanpa memutasi array input.
  // Catatan domain: Monster mandiri (tanpa induk) nantinya dikelompokkan menjadi satu wadah per hari di Fase 5.
  function tentukanPengali(daftarMonsterDalamWadah) {
    const daftar = Array.isArray(daftarMonsterDalamWadah) ? daftarMonsterDalamWadah : [];
    const batasKuota = kuotaSulit(daftar.length);
    const multMap = RULES.monster.mult;
    let terpakai = 0;

    return daftar.map(item => {
      const menit = item && (item.menit !== undefined ? item.menit : item.minutes);
      const kesulitan = (item && (item.kesulitan !== undefined ? item.kesulitan : item.difficulty)) || 'easy';

      let dalamKuota = true;
      let pengali = multMap.easy;

      if (kesulitan === 'medium') {
        pengali = multMap.medium;
      } else if (kesulitan === 'hard') {
        if (terpakai < batasKuota) {
          dalamKuota = true;
          pengali = multMap.hard;
          terpakai += 1;
        } else {
          dalamKuota = false;
          pengali = multMap.hardOverflow;
        }
      }

      const koin = koinMonster(menit, kesulitan, dalamKuota);

      return {
        ...item,
        dalamKuota,
        pengali,
        koin
      };
    });
  }

  // Menghitung bonus penyelesaian Mini Bos:
  // - Mode aturan lama v1 (opsi.aturanLama === true): 20% dari koinDasar, minimal 20, maksimal 300
  // - Mode default: RULES.bonus.mini.ratio (15%) dari koinDasar, maksimal RULES.bonus.mini.max (300)
  function bonusMini(koinDasar, opsi = {}) {
    const dasar = Number(koinDasar) || 0;
    if (dasar <= 0) return 0;
    const aturanLama = opsi === true || Boolean(opsi && typeof opsi === 'object' && opsi.aturanLama === true);
    if (aturanLama) {
      return Math.min(300, Math.max(20, roundHalfUp(0.20 * dasar)));
    }
    const { ratio, max } = RULES.bonus.mini;
    return Math.min(max, roundHalfUp(ratio * dasar));
  }

  // Fungsi pendamping eksplisit untuk bonus Mini Bos aturan lama v1
  function bonusMiniLama(koinDasar) {
    return bonusMini(koinDasar, { aturanLama: true });
  }

  // Menghitung dividen penyelesaian Bos (10% dari koinDasar + bonusMiniCair, batas atas 1500)
  function dividenBos(koinDasar, bonusMiniCair = 0) {
    const dasar = Number(koinDasar) || 0;
    const bonusCair = Number(bonusMiniCair) || 0;
    const total = dasar + bonusCair;
    if (total <= 0) return 0;
    const { ratio, max } = RULES.bonus.bos;
    return Math.min(max, roundHalfUp(ratio * total));
  }

  // Mengecek kelayakan pencairan bonus Mini Bos atau dividen Bos tanpa efek samping
  function cekBonus(jenis, syarat) {
    const cfg = jenis === 'bos' ? RULES.bonus.bos : RULES.bonus.mini;
    const s = syarat && typeof syarat === 'object' ? syarat : {};

    const menitTerbayar = Math.max(0, Number(s.menitTerbayar) || 0);
    const hariKerja = Math.max(0, Math.floor(Number(s.hariKerja) || 0));
    const prasyaratTuntas = s.prasyaratTuntas !== false;
    const punyaRefleksi = s.punyaRefleksi !== false;

    const minMenit = cfg.minPaidMinutes;
    const minHari = cfg.minWorkDays;
    const detail = {
      menitTerbayar,
      minMenit,
      hariKerja,
      minHari,
      prasyaratTuntas,
      punyaRefleksi
    };

    if (menitTerbayar < minMenit) {
      return {
        status: 'tidakBerlaku',
        alasan: 'durasi di bawah ambang minimal',
        detail
      };
    }

    if (hariKerja < minHari) {
      return {
        status: 'menunggu',
        alasan: `masa kerja ${hariKerja} dari ${minHari} hari`,
        detail
      };
    }

    if (!prasyaratTuntas) {
      return {
        status: 'menunggu',
        alasan: 'prasyarat belum tuntas',
        detail
      };
    }

    if (!punyaRefleksi) {
      return {
        status: 'menunggu',
        alasan: 'refleksi belum ditulis',
        detail
      };
    }

    return {
      status: 'cair',
      alasan: '',
      detail
    };
  }

  // Menghitung pembaruan hari beruntun (streak) secara murni berdasarkan selisih hari kalender UTC
  function hariBeruntun(streak, hariIni) {
    const { missPenalty, minLevel } = RULES.streak;
    const nAwal = streak && typeof streak === 'object' ? Number(streak.n) : NaN;

    if (!streak || typeof streak !== 'object' || !streak.last || !(nAwal >= minLevel)) {
      return { last: hariIni, n: minLevel };
    }

    const utcLast = parseTanggalUTC(streak.last);
    const utcNow = parseTanggalUTC(hariIni);
    const nSekarang = Math.max(minLevel, Math.floor(nAwal));

    if (Number.isNaN(utcLast) || Number.isNaN(utcNow)) {
      return { last: hariIni, n: minLevel };
    }

    const msPerHari = 86400000;
    const selisihHari = Math.round((utcNow - utcLast) / msPerHari);

    if (selisihHari === 0) {
      return { last: hariIni, n: nSekarang };
    }

    if (selisihHari < 0) {
      return { last: streak.last, n: nSekarang };
    }

    if (selisihHari === 1) {
      return { last: hariIni, n: nSekarang + 1 };
    }

    const hariTerlewat = selisihHari - 1;
    const nilaiBaru = Math.max(minLevel, nSekarang - (hariTerlewat * missPenalty));
    return { last: hariIni, n: nilaiBaru };
  }

  // Menghitung rasio bonus streak berdasarkan jumlah hari beruntun sebelumnya (5% per hari, maks 25%)
  function rasioStreak(hariBeruntunSebelumnya) {
    const hari = Math.max(0, Number(hariBeruntunSebelumnya) || 0);
    const { bonusPerDay, maxBonus } = RULES.streak;
    const mentah = Math.round(bonusPerDay * hari * 1e6) / 1e6;
    return Math.min(maxBonus, mentah);
  }

  // Menghitung nominal koin bonus streak dari koin Daily Prioritas (hanya cair jika minimal 1 Monster tuntas)
  function hitungBonusStreak(koinDailyPrioritas, hariBeruntunSebelumnya, adaMonsterTuntas) {
    if (adaMonsterTuntas !== true) return 0;
    const koin = Math.max(0, Number(koinDailyPrioritas) || 0);
    return roundHalfUp(koin * rasioStreak(hariBeruntunSebelumnya));
  }

  // Memisahkan koin tugas menjadi koinLangsung dan koinMenunggu berdasarkan plafon harian 600 menit
  function hitungPlafonHarian(menitTerpakaiHariIni, menitTugas, koinTugas) {
    const plafon = RULES.dailyCap.minutes;
    const terpakai = Math.max(0, Number(menitTerpakaiHariIni) || 0);
    const durasi = Math.max(0, Number(menitTugas) || 0);
    const koin = Math.max(0, roundHalfUp(Number(koinTugas) || 0));
    const totalMenitBaru = terpakai + durasi;

    if (totalMenitBaru <= plafon) {
      return {
        koinLangsung: koin,
        koinMenunggu: 0,
        menitDalamPlafon: durasi,
        menitLewatPlafon: 0,
        totalMenitBaru
      };
    }

    if (terpakai >= plafon) {
      return {
        koinLangsung: 0,
        koinMenunggu: koin,
        menitDalamPlafon: 0,
        menitLewatPlafon: durasi,
        totalMenitBaru
      };
    }

    const menitDalamPlafon = plafon - terpakai;
    const menitLewatPlafon = durasi - menitDalamPlafon;
    const proporsiDalam = durasi > 0 ? (menitDalamPlafon / durasi) : 0;
    const koinLangsung = Math.min(koin, Math.max(0, roundHalfUp(koin * proporsiDalam)));
    const koinMenunggu = koin - koinLangsung;

    return {
      koinLangsung,
      koinMenunggu,
      menitDalamPlafon,
      menitLewatPlafon,
      totalMenitBaru
    };
  }

  // Menjadwalkan pencairan Koin Menunggu menjadi 4 cicilan harian (25% per hari) untuk H+1 s.d. H+4
  function jadwalkanKoinMenunggu(jumlahKoin, tanggalAsal) {
    const total = Math.floor(Number(jumlahKoin) || 0);
    if (total <= 0) return [];
    if (Number.isNaN(parseTanggalUTC(tanggalAsal))) return [];

    const { days, portion } = RULES.escrow;
    const cicilanDasar = Math.floor(total * portion + 1e-9);
    let teralokasi = 0;
    const jadwal = [];

    for (let hariKe = 1; hariKe <= days; hariKe++) {
      const koinHariIni = hariKe < days ? cicilanDasar : (total - teralokasi);
      teralokasi += koinHariIni;
      jadwal.push({
        tanggalCair: tambahHariUTC(tanggalAsal, hariKe),
        koin: koinHariIni,
        hariKe,
        tanggalAsal
      });
    }

    return jadwal;
  }

  // Mencairkan seluruh cicilan Koin Menunggu yang telah jatuh tempo (tanggalCair <= hariIni) tanpa mutasi
  function cairkanKoinMenunggu(antreanMenunggu, hariIni) {
    const antrean = Array.isArray(antreanMenunggu) ? antreanMenunggu : [];
    const tglCek = typeof hariIni === 'string' ? hariIni.trim() : '';

    if (!tglCek) {
      return {
        koinCair: 0,
        itemCair: [],
        sisaAntrean: antrean.map(item => ({ ...item }))
      };
    }

    let koinCair = 0;
    const itemCair = [];
    const sisaAntrean = [];

    for (const item of antrean) {
      if (item && typeof item.tanggalCair === 'string' && item.tanggalCair <= tglCek) {
        koinCair += Math.max(0, Number(item.koin) || 0);
        itemCair.push({ ...item });
      } else {
        sisaAntrean.push({ ...item });
      }
    }

    return {
      koinCair,
      itemCair,
      sisaAntrean
    };
  }

  // Menghitung harga dasar dan harga akhir item Shop dengan premi durasi panjang (>= 60m) & inflasi RL
  function hargaItemShop(menit, kurs, persenInflasi = 0) {
    const m = Math.max(0, Number(menit) || 0);
    if (m <= 0) return { hargaDasar: 0, hargaAkhir: 0 };

    const k = kurs === undefined || kurs === null ? RULES.shop.defaultKurs : Math.max(0, Number(kurs) || 0);
    const inflasi = Math.max(0, Number(persenInflasi) || 0);
    const { longThreshold, longMult } = RULES.shop;

    const mentahDasar = m >= longThreshold ? (m * k * longMult) : (m * k);
    const hargaDasar = roundHalfUp(mentahDasar);
    const hargaAkhir = roundHalfUp(hargaDasar * (1 + inflasi / 100));

    return {
      hargaDasar,
      hargaAkhir
    };
  }

  // Menentukan batas kuota pembelian mingguan item Shop berdasarkan durasi menitnya
  function kuotaMingguanShop(menit) {
    const m = Math.max(0, Number(menit) || 0);
    const { shortMaxMinutes, shortLimit, mediumMaxMinutes, mediumLimit, longLimit } = RULES.shop.weeklyQuota;
    if (m < shortMaxMinutes) return shortLimit;
    if (m < mediumMaxMinutes) return mediumLimit;
    return longLimit;
  }

  // Mengecek ketersediaan kuota mingguan item Shop
  function cekKuotaShop(menit, sudahBeliMingguIni = 0) {
    const kuotaMaks = kuotaMingguanShop(menit);
    const sudahBeli = Math.max(0, Math.floor(Number(sudahBeliMingguIni) || 0));
    return {
      bolehBeli: sudahBeli < kuotaMaks,
      sisaKuota: Math.max(0, kuotaMaks - sudahBeli),
      kuotaMaks
    };
  }

  // Mengecek apakah Hadiah Tersemat sudah melewati masa kunci 14 hari untuk diganti
  function cekGantiHadiahTersemat(tanggalPasang, hariIni) {
    if (!tanggalPasang) {
      return { bolehGanti: true, sisaHari: 0 };
    }

    const utcPasang = parseTanggalUTC(tanggalPasang);
    const utcNow = parseTanggalUTC(hariIni);
    if (Number.isNaN(utcPasang) || Number.isNaN(utcNow)) {
      return { bolehGanti: true, sisaHari: 0 };
    }

    const msPerHari = 86400000;
    const selisihHari = Math.max(0, Math.round((utcNow - utcPasang) / msPerHari));
    const jedaWajib = RULES.shop.pinned.swapCooldownDays;

    if (selisihHari >= jedaWajib) {
      return { bolehGanti: true, sisaHari: 0 };
    }

    return {
      bolehGanti: false,
      sisaHari: jedaWajib - selisihHari
    };
  }

  // Menghitung Rasio Likuiditas (RL) dengan mengecualikan saldo yang ditabung untuk Hadiah Tersemat
  function hitungRL(saldoKoin, nilaiHadiahTersemat, rataPengeluaranHarian) {
    const saldo = Math.max(0, Number(saldoKoin) || 0);
    const tersemat = Math.max(0, Number(nilaiHadiahTersemat) || 0);
    const saldoMengendap = Math.max(0, saldo - tersemat);
    const rataKeluar = Number(rataPengeluaranHarian) || 0;

    if (rataKeluar <= 0) {
      return saldoMengendap <= 0 ? 0 : 999;
    }

    return saldoMengendap / rataKeluar;
  }

  // Menghitung target persentase inflasi RL (0% saat masa tenggang < 14 hari atau RL < 21, naik +10% tiap 7 hari RL, maks 100%)
  function targetInflasiRL(rl, hariSejakMulai) {
    const hari = Math.max(0, Number(hariSejakMulai) || 0);
    const nilaiRL = Math.max(0, Number(rl) || 0);
    const { graceDays, rlFreeLimit, rlStepDays, stepPct, maxPct } = RULES.inflation;

    if (hari < graceDays || nilaiRL < rlFreeLimit) {
      return 0;
    }

    const blokKelebihan = Math.floor((nilaiRL - rlFreeLimit) / rlStepDays + 1e-9) + 1;
    return Math.min(maxPct, blokKelebihan * stepPct);
  }

  // Mengevaluasi perubahan inflasi RL secara asimetris (naik maks +10 poin/evaluasi, turun langsung ke target)
  function evaluasiInflasi(inflasiSaatIni, rlSaatIni, hariSejakMulai) {
    const saatIni = Math.max(0, Number(inflasiSaatIni) || 0);
    const targetInflasi = targetInflasiRL(rlSaatIni, hariSejakMulai);
    const { maxStepPct } = RULES.inflation;

    const inflasiBaru = targetInflasi > saatIni
      ? Math.min(targetInflasi, saatIni + maxStepPct)
      : targetInflasi;

    return {
      inflasiBaru,
      targetInflasi,
      berubah: inflasiBaru !== saatIni
    };
  }

  // Mengecek apakah Saran Kurs (+1 tingkat) perlu ditampilkan setelah 2 evaluasi berturut-turut dengan RL >= 14
  function cekSaranKurs(riwayatRL, kursSaatIni) {
    const riwayat = Array.isArray(riwayatRL) ? riwayatRL : [];
    const kurs = Number(kursSaatIni) || RULES.shop.defaultKurs;
    const { kursAdviceRlThreshold, kursAdviceConsecutiveEvals } = RULES.inflation;
    const kursMaks = Math.max(...RULES.shop.kursOptions);

    if (riwayat.length >= kursAdviceConsecutiveEvals && kurs < kursMaks) {
      const evaluasiTerakhir = riwayat.slice(-kursAdviceConsecutiveEvals);
      const semuaTinggi = evaluasiTerakhir.every(nilai => (Number(nilai) || 0) >= kursAdviceRlThreshold);
      if (semuaTinggi) {
        return {
          tampilkanSaran: true,
          kursDisarankan: kurs + 1
        };
      }
    }

    return {
      tampilkanSaran: false,
      kursDisarankan: kurs
    };
  }

  // Preset 4 profil pengguna untuk kalibrasi ekonomi mingguan (Bagian 4.7)
  function ambilPresetProfil(nama) {
    const kunci = typeof nama === 'string' ? nama.trim().toLowerCase() : '';
    if (kunci === 'ringan') {
      // 2 Monster Sedang 30m/hari (90 koin/hari) × 7 hari = 630 koin/minggu
      return {
        namaProfil: 'ringan',
        daftarMonsterHarian: [
          { menit: 30, kesulitan: 'medium' },
          { menit: 30, kesulitan: 'medium' }
        ],
        dailyPrioritasHarian: 0,
        hariStreak: 0,
        dapatBonusMini: false,
        dapatDividenBos: false,
        hariAktifPerMinggu: 7
      };
    }

    if (kunci === 'sedang') {
      // Kerja harian 180 menit (1 Sulit + 2 Sedang + 3 Mudah = 240) + 20 Daily prioritas + bonus Mini (36) + streak 4 hari (4) = 300/hari × 7 = 2.100 koin/minggu
      return {
        namaProfil: 'sedang',
        daftarMonsterHarian: [
          { menit: 30, kesulitan: 'hard' },
          { menit: 30, kesulitan: 'medium' },
          { menit: 30, kesulitan: 'medium' },
          { menit: 30, kesulitan: 'easy' },
          { menit: 30, kesulitan: 'easy' },
          { menit: 30, kesulitan: 'easy' }
        ],
        dailyPrioritasHarian: 20,
        hariStreak: 4,
        dapatBonusMini: true,
        dapatDividenBos: false,
        hariAktifPerMinggu: 7
      };
    }

    if (kunci === 'intens') {
      // Plafon penuh 600 menit/hari: 6×30m Sulit (360) + 12×30m Sedang (540) + 2×30m Mudah (60) = 960 dasar + 15% bonus Mini (144) = 1.104/hari × 7 = 7.728 koin/minggu
      const daftarMonsterHarian = [];
      for (let i = 0; i < 6; i++) daftarMonsterHarian.push({ menit: 30, kesulitan: 'hard' });
      for (let i = 0; i < 12; i++) daftarMonsterHarian.push({ menit: 30, kesulitan: 'medium' });
      for (let i = 0; i < 2; i++) daftarMonsterHarian.push({ menit: 30, kesulitan: 'easy' });
      return {
        namaProfil: 'intens',
        daftarMonsterHarian,
        dailyPrioritasHarian: 0,
        hariStreak: 0,
        dapatBonusMini: true,
        dapatDividenBos: false,
        hariAktifPerMinggu: 7
      };
    }

    // Default 'minimal': 1 Monster Mudah 15m/hari (15 koin/hari) × 7 hari = 105 koin/minggu
    return {
      namaProfil: 'minimal',
      daftarMonsterHarian: [
        { menit: 15, kesulitan: 'easy' }
      ],
      dailyPrioritasHarian: 0,
      hariStreak: 0,
      dapatBonusMini: false,
      dapatDividenBos: false,
      hariAktifPerMinggu: 7
    };
  }

  // Menghitung simulasi pendapatan mingguan murni untuk preset ('minimal'|'ringan'|'sedang'|'intens') atau objek kustom
  function simulasiMingguan(profil) {
    const cfg = typeof profil === 'string'
      ? ambilPresetProfil(profil)
      : (profil && typeof profil === 'object' ? profil : ambilPresetProfil('minimal'));

    const namaProfil = typeof cfg.namaProfil === 'string' && cfg.namaProfil.trim()
      ? cfg.namaProfil.trim()
      : 'kustom';
    const daftarMonsterHarian = Array.isArray(cfg.daftarMonsterHarian) ? cfg.daftarMonsterHarian : [];
    const hasilMonster = tentukanPengali(daftarMonsterHarian);
    const koinMonsterHarian = hasilMonster.reduce((acc, item) => acc + item.koin, 0);
    const adaMonsterTuntas = hasilMonster.length > 0;

    const koinDailyHarian = Math.max(0, roundHalfUp(Number(cfg.dailyPrioritasHarian) || 0));
    const hariStreak = Math.max(0, Math.floor(Number(cfg.hariStreak) || 0));
    const dapatBonusMini = cfg.dapatBonusMini === true;
    const dapatDividenBos = cfg.dapatDividenBos === true;
    const hariAktif = cfg.hariAktifPerMinggu === undefined
      ? 7
      : Math.max(0, Math.min(7, Math.floor(Number(cfg.hariAktifPerMinggu) || 0)));

    const koinDasarHarian = koinMonsterHarian + koinDailyHarian;
    const koinDasarMingguan = koinDasarHarian * hariAktif;

    const bonusMiniHarian = dapatBonusMini ? bonusMini(koinMonsterHarian) : 0;
    const bonusStreakHarian = hitungBonusStreak(koinDailyHarian, hariStreak, adaMonsterTuntas);
    const totalBonusMiniMingguan = bonusMiniHarian * hariAktif;
    const totalBonusStreakMingguan = bonusStreakHarian * hariAktif;
    const totalDividenBosMingguan = dapatDividenBos
      ? dividenBos(koinDasarMingguan, totalBonusMiniMingguan)
      : 0;

    const totalBonusMingguan = totalBonusMiniMingguan + totalBonusStreakMingguan + totalDividenBosMingguan;
    const totalKoinMingguan = koinDasarMingguan + totalBonusMingguan;
    const rataKoinHarian = hariAktif > 0 ? roundHalfUp(totalKoinMingguan / hariAktif) : 0;

    return {
      namaProfil,
      koinDasarMingguan,
      totalBonusMingguan,
      totalKoinMingguan,
      rataKoinHarian
    };
  }

  // Menyimulasikan perkembangan saldo, RL, Saran Kurs, dan inflasi evaluasi per 2 hari aktif untuk melihat ambang RL 21/28/35
  function simulasiAmbangRL(profil, opsi = {}) {
    const ringkasan = simulasiMingguan(profil);
    const cfgProfil = typeof profil === 'string'
      ? ambilPresetProfil(profil)
      : (profil && typeof profil === 'object' ? profil : ambilPresetProfil('minimal'));
    const opt = opsi && typeof opsi === 'object' ? opsi : {};

    const rasioTabung = opt.rasioTabung === undefined
      ? 0.5
      : Math.min(1, Math.max(0, Number(opt.rasioTabung) || 0));
    const nilaiHadiahTersemat = Math.max(0, Number(opt.nilaiHadiahTersemat) || 0);
    const maksHari = opt.maksHari === undefined
      ? 60
      : Math.max(1, Math.floor(Number(opt.maksHari) || 60));
    const kursAwal = opt.kursAwal === undefined
      ? RULES.shop.defaultKurs
      : Math.max(1, Math.round(Number(opt.kursAwal) || RULES.shop.defaultKurs));
    const jendelaPengeluaranHari = opt.jendelaPengeluaranHari === undefined
      ? 28
      : Math.max(1, Math.floor(Number(opt.jendelaPengeluaranHari) || 28));

    const hariAktifPerMinggu = cfgProfil.hariAktifPerMinggu === undefined
      ? 7
      : Math.max(0, Math.min(7, Math.floor(Number(cfgProfil.hariAktifPerMinggu) || 0)));

    let saldoKoin = Math.max(0, Number(opt.saldoAwal) || 0);
    let inflasiSaatIni = 0;
    let activeDaysCount = 0;
    const riwayatRL = [];
    const riwayatPengeluaranAktif = [];
    const riwayatEvaluasi = [];

    let hariSaranKurs = null;
    let hariRL21 = null;
    let hariRL28 = null;
    let hariRL35 = null;
    let rlTerakhir = 0;

    for (let hari = 1; hari <= maksHari; hari++) {
      const hariKeDalamMinggu = (hari - 1) % 7;
      const adalahHariAktif = hariAktifPerMinggu >= 7
        ? true
        : (hariAktifPerMinggu > 0 && hariKeDalamMinggu < hariAktifPerMinggu);

      if (!adalahHariAktif) continue;

      activeDaysCount += 1;
      const pendapatanHariIni = ringkasan.rataKoinHarian;
      const pengeluaranHariIni = roundHalfUp(pendapatanHariIni * (1 - rasioTabung));
      const tabunganHariIni = pendapatanHariIni - pengeluaranHariIni;

      saldoKoin += tabunganHariIni;
      riwayatPengeluaranAktif.push(pengeluaranHariIni);
      if (riwayatPengeluaranAktif.length > jendelaPengeluaranHari) {
        riwayatPengeluaranAktif.shift();
      }

      if (activeDaysCount % RULES.inflation.evalActiveDays === 0) {
        const totalKeluarJendela = riwayatPengeluaranAktif.reduce((acc, v) => acc + v, 0);
        const rataPengeluaranHarian = riwayatPengeluaranAktif.length > 0
          ? totalKeluarJendela / riwayatPengeluaranAktif.length
          : 0;

        const rl = hitungRL(saldoKoin, nilaiHadiahTersemat, rataPengeluaranHarian);
        const rlBulat = Math.round(rl * 100) / 100;
        rlTerakhir = rlBulat;
        riwayatRL.push(rlBulat);

        const hasilSaran = cekSaranKurs(riwayatRL, kursAwal);
        if (hasilSaran.tampilkanSaran && hariSaranKurs === null) {
          hariSaranKurs = hari;
        }

        const hasilEval = evaluasiInflasi(inflasiSaatIni, rlBulat, hari);
        inflasiSaatIni = hasilEval.inflasiBaru;

        if (rlBulat >= 21 && hariRL21 === null) hariRL21 = hari;
        if (rlBulat >= 28 && hariRL28 === null) hariRL28 = hari;
        if (rlBulat >= 35 && hariRL35 === null) hariRL35 = hari;

        riwayatEvaluasi.push({
          hari,
          activeDaysCount,
          saldoKoin,
          rl: rlBulat,
          inflasi: inflasiSaatIni,
          saranKurs: hasilSaran.tampilkanSaran
        });
      }
    }

    return {
      namaProfil: ringkasan.namaProfil,
      rataKoinHarian: ringkasan.rataKoinHarian,
      totalKoinMingguan: ringkasan.totalKoinMingguan,
      rasioTabung,
      nilaiHadiahTersemat,
      maksHari,
      hariSaranKurs,
      hariRL21,
      hariRL28,
      hariRL35,
      saldoAkhir: saldoKoin,
      rlAkhir: rlTerakhir,
      inflasiAkhir: inflasiSaatIni,
      riwayatEvaluasi
    };
  }

  function _ping() {
    return 'pong';
  }

  return {
    RULES,
   koinMonster,
    kuotaSulit,
    tentukanPengali,
    bonusMini,
    bonusMiniLama,
    dividenBos,
    cekBonus,
    hariBeruntun,
    rasioStreak,
    hitungBonusStreak,
    hitungPlafonHarian,
    jadwalkanKoinMenunggu,
    cairkanKoinMenunggu,
    hargaItemShop,
    kuotaMingguanShop,
    cekKuotaShop,
    cekGantiHadiahTersemat,
    hitungRL,
    targetInflasiRL,
    evaluasiInflasi,
    cekSaranKurs,
    simulasiMingguan,
    simulasiAmbangRL,
    _ping
  };
})();