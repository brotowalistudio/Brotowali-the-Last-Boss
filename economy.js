/* Mesin ekonomi BTLB (LABOS) v2: murni, deterministik, tanpa ketergantungan DOM. */
const Economy = (() => {
  function deepFreeze(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    Object.keys(obj).forEach(k => deepFreeze(obj[k]));
    return Object.freeze(obj);
  }

  const V2 = deepFreeze({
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
      maxPriority: 3,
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
    const multMap = V2.monster.mult;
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
    const { ratio, minItems } = V2.monster.hardQuota;
    if (n < minItems) return 0;
    return Math.max(1, Math.floor(n * ratio + 1e-9));
  }

  // Menentukan status kuota, pengali, dan koin tiap Monster dalam satu wadah tanpa memutasi array input.
  // Catatan domain: Monster mandiri (tanpa induk) nantinya dikelompokkan menjadi satu wadah per hari di Fase 5.
  function tentukanPengali(daftarMonsterDalamWadah) {
    const daftar = Array.isArray(daftarMonsterDalamWadah) ? daftarMonsterDalamWadah : [];
    const batasKuota = kuotaSulit(daftar.length);
    const multMap = V2.monster.mult;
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

  // Menghitung bonus penyelesaian Mini Bos (15% dari koinDasar, batas atas 300)
  function bonusMini(koinDasar) {
    const dasar = Number(koinDasar) || 0;
    if (dasar <= 0) return 0;
    const { ratio, max } = V2.bonus.mini;
    return Math.min(max, roundHalfUp(ratio * dasar));
  }

  // Menghitung dividen penyelesaian Bos (10% dari koinDasar + bonusMiniCair, batas atas 1500)
  function dividenBos(koinDasar, bonusMiniCair = 0) {
    const dasar = Number(koinDasar) || 0;
    const bonusCair = Number(bonusMiniCair) || 0;
    const total = dasar + bonusCair;
    if (total <= 0) return 0;
    const { ratio, max } = V2.bonus.bos;
    return Math.min(max, roundHalfUp(ratio * total));
  }

  // Mengecek kelayakan pencairan bonus Mini Bos atau dividen Bos tanpa efek samping
  function cekBonus(jenis, syarat) {
    const cfg = jenis === 'bos' ? V2.bonus.bos : V2.bonus.mini;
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
    const { missPenalty, minLevel } = V2.streak;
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
    const { bonusPerDay, maxBonus } = V2.streak;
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
    const plafon = V2.dailyCap.minutes;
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

    const { days, portion } = V2.escrow;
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

    const k = kurs === undefined || kurs === null ? V2.shop.defaultKurs : Math.max(0, Number(kurs) || 0);
    const inflasi = Math.max(0, Number(persenInflasi) || 0);
    const { longThreshold, longMult } = V2.shop;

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
    const { shortMaxMinutes, shortLimit, mediumMaxMinutes, mediumLimit, longLimit } = V2.shop.weeklyQuota;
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
    const jedaWajib = V2.shop.pinned.swapCooldownDays;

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
    const { graceDays, rlFreeLimit, rlStepDays, stepPct, maxPct } = V2.inflation;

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
    const { maxStepPct } = V2.inflation;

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
    const kurs = Number(kursSaatIni) || V2.shop.defaultKurs;
    const { kursAdviceRlThreshold, kursAdviceConsecutiveEvals } = V2.inflation;
    const kursMaks = Math.max(...V2.shop.kursOptions);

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

  function _ping() {
    return 'pong';
  }

  return {
    V2,
    koinMonster,
    kuotaSulit,
    tentukanPengali,
    bonusMini,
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
    _ping
  };
})();