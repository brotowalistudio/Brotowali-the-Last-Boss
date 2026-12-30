// @tugas: Parser NLP offline murni untuk input tugas cepat ID/EN.
(function (global) {
  'use strict';

  const CANCEL_SET = new Set([
    'batal',
    'ga jadi',
    'gak jadi',
    'enggak jadi',
    'cancel',
    'never mind',
    'nevermind'
  ]);

  const ABBREVIATIONS = [
    [/\bbsk\b/gi, 'besok'],
    [/\bskrg\b/gi, 'hari ini'],
    [/\btmrw?\b/gi, 'tomorrow'],
    [/\bhr\b/gi, 'hari'],
    [/\btgl\b/gi, 'tanggal'],
    [/\bbln\b/gi, 'bulan'],
    [/\bmgg\b/gi, 'minggu'],
    [/\bjm\b/gi, 'jam']
  ];

  const WEEKDAYS = {
    minggu: 0, sun: 0, sunday: 0,
    senin: 1, sen: 1, mon: 1, monday: 1,
    selasa: 2, sel: 2, tue: 2, tues: 2, tuesday: 2,
    rabu: 3, rab: 3, wed: 3, wednesday: 3,
    kamis: 4, kam: 4, thu: 4, thur: 4, thurs: 4, thursday: 4,
    jumat: 5, "jum'at": 5, jum: 5, fri: 5, friday: 5,
    sabtu: 6, sab: 6, sat: 6, saturday: 6
  };

  const MONTHS = {
    jan: 1, januari: 1, january: 1,
    feb: 2, februari: 2, february: 2,
    mar: 3, maret: 3, march: 3,
    apr: 4, april: 4,
    mei: 5, may: 5,
    jun: 6, juni: 6, june: 6,
    jul: 7, juli: 7, july: 7,
    agu: 8, agt: 8, agustus: 8, aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    okt: 10, oktober: 10, oct: 10, october: 10,
    nov: 11, nop: 11, november: 11,
    des: 12, desember: 12, dec: 12, december: 12
  };

  const EVENT_KEYWORDS = new Set([
    'rapat', 'acara', 'meeting', 'konser', 'seminar', 'webinar',
    'interview', 'dokter', 'appointment', 'dinner', 'lunch', 'party',
    'nikahan', 'wedding', 'kuliah', 'kelas', 'ujian', 'exam'
  ]);

  const EVENT_LEADERS = new Set([
    'ada', 'ikut', 'hadir', 'ke', 'at', 'join', 'attend', 'go'
  ]);

  const WEEKDAY_PATTERN = '(?:minggu|senin|selasa|rabu|kamis|jum\'?at|sabtu|sunday|monday|tuesday|wednesday|thursday|friday|saturday|sen|sel|rab|kam|jum|sab|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)';
  const MONTH_PATTERN = '(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|january|february|march|may|june|july|august|october|december|jan|feb|mar|apr|jun|jul|agu|agt|aug|sep|sept|okt|oct|nov|nop|des|dec)';

  // Memastikan angka tahun adalah tahun kabisat — input: tahun integer — efek: tidak ada
  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  // Menghitung jumlah hari dalam bulan tertentu — input: tahun, bulan 1-12 — efek: tidak ada
  function daysInMonth(y, m) {
    const table = [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return table[m - 1] || 30;
  }

  // Memvalidasi dan memecah tanggal YYYY-MM-DD — input: string tanggal — efek: tidak ada
  function parseYMD(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { y, m: mo, d };
  }

  // Mengubah objek tanggal ke format YYYY-MM-DD — input: y, m, d — efek: tidak ada
  function formatYMD(y, m, d) {
    return String(y).padStart(4, '0') + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  // Mengubah jam dan menit ke format HH:mm — input: jam, menit — efek: tidak ada
  function formatHM(h, mi) {
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  }

  // Memecah waktu HH:mm menjadi menit sejak tengah malam — input: string waktu — efek: tidak ada
  function parseHMToMinutes(str) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(str || '').trim());
    if (!m) return null;
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return null;
    return h * 60 + mi;
  }

  // Menambahkan sejumlah hari ke tanggal kalender murni — input: tanggal YYYY-MM-DD, offset hari — efek: tidak ada
  function addDaysYMD(ymd, delta) {
    const p = parseYMD(ymd);
    if (!p) return null;
    let { y, m, d } = p;
    d += delta;
    while (d > daysInMonth(y, m)) {
      d -= daysInMonth(y, m);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    while (d < 1) {
      m -= 1;
      if (m < 1) {
        m = 12;
        y -= 1;
      }
      d += daysInMonth(y, m);
    }
    return formatYMD(y, m, d);
  }

  // Menghitung indeks hari dalam pekan (0=Minggu..6=Sabtu) — input: tanggal YYYY-MM-DD — efek: tidak ada
  function weekdayOfYMD(ymd) {
    const p = parseYMD(ymd);
    if (!p) return null;
    const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    let y = p.y;
    if (p.m < 3) y -= 1;
    return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[p.m - 1] + p.d) % 7;
  }

  // Mencari tanggal berikutnya untuk nama hari tertentu — input: base YMD, target 0-6, skipToday — efek: tidak ada
  function nextWeekdayDate(baseYMD, targetDow, skipToday) {
    const curDow = weekdayOfYMD(baseYMD);
    if (curDow === null) return null;
    let diff = (targetDow - curDow + 7) % 7;
    if (diff === 0 && skipToday) diff = 7;
    return addDaysYMD(baseYMD, diff);
  }

  // Membangun tanggal lengkap dari bulan dan hari relatif terhadap acuan — input: baseYMD, month, day — efek: tidak ada
  function resolveMonthDay(baseYMD, month, day) {
    const base = parseYMD(baseYMD);
    if (!base || month < 1 || month > 12 || day < 1) return null;
    if (day > daysInMonth(base.y, month)) {
      if (month === 2 && day === 29) {
        return formatYMD(base.y + 1, month, day);
      }
      return null;
    }
    const candidate = formatYMD(base.y, month, day);
    if (candidate < baseYMD) {
      const nextY = base.y + 1;
      if (day > daysInMonth(nextY, month)) return null;
      return formatYMD(nextY, month, day);
    }
    return candidate;
  }

  // Menghapus potongan regex dan mencatat kecocokan pertama — input: teks, regex, spasi — efek: mengembalikan teks bersih
  function stripSpan(text, start, end) {
    return (text.slice(0, start) + ' ' + text.slice(end)).replace(/\s+/g, ' ').trim();
  }

  // Mengganti singkatan ID/EN umum dengan batas kata utuh — input: teks mentah — efek: tidak ada
  function normalizeText(raw) {
    let out = String(raw || '').replace(/\s+/g, ' ').trim();
    for (let i = 0; i < ABBREVIATIONS.length; i++) {
      out = out.replace(ABBREVIATIONS[i][0], ABBREVIATIONS[i][1]);
    }
    return out;
  }

  // Menentukan apakah seluruh pesan merupakan perintah batal — input: teks — efek: tidak ada
  function isCancelCommand(text) {
    if (typeof text !== 'string') return false;
    const cleaned = text.trim().toLowerCase().replace(/[.!?]+$/, '').trim();
    return CANCEL_SET.has(cleaned);
  }

  // Menyusun dua kandidat jam terdekat untuk jam 1-11 tanpa penanda pagi/malam — input: h, mi, baseDate, baseMin, resolvedDate — efek: tidak ada
  function buildAmbiguousCandidates(h, mi, baseDate, baseMin, resolvedDate) {
    const amTime = formatHM(h, mi);
    const pmTime = formatHM(h + 12, mi);
    const amMin = h * 60 + mi;
    const pmMin = (h + 12) * 60 + mi;
    const dAm = resolvedDate || baseDate;
    const dPm = resolvedDate || baseDate;

    if (!resolvedDate && baseDate && baseMin !== null) {
      if (amMin >= baseMin) {
        return [{ date: dAm, time: amTime }, { date: dPm, time: pmTime }];
      }
      if (pmMin >= baseMin) {
        return [{ date: dPm, time: pmTime }, { date: addDaysYMD(dAm, 1) || dAm, time: amTime }];
      }
      const nextD = addDaysYMD(baseDate, 1) || baseDate;
      return [{ date: nextD, time: amTime }, { date: nextD, time: pmTime }];
    }
    return [{ date: dAm, time: amTime }, { date: dPm, time: pmTime }];
  }

  // Mendeteksi dan menyembunyikan angka non-jadwal agar tidak terbaca sebagai waktu atau tanggal — input: teks — efek: mengembalikan teks terproteksi dan peta pemulihan
  function maskNonScheduleTokens(text) {
    const placeholders = [];
    const mask = (m) => {
      const token = '__NM' + placeholders.length + '__';
      placeholders.push({ token, value: m });
      return token;
    };
    let out = text;
    // Mata uang dan angka ribuan
    out = out.replace(/\b(?:rp|idr)\s*\d+(?:[.,]\d+)*/gi, mask);
    out = out.replace(/\b\d{1,3}(?:\.\d{3})+\b/g, mask);
    // Nomor kode, produk, ayat setelah teks
    out = out.replace(/\bv\d+\.\d+(?:\.\d+)?\b/gi, mask);
    out = out.replace(/\b(?:vitamin|vit|bab|chapter|ch|psalm|ayat|iphone|seri|series|no\.?)\s+[a-z]?\d+(?::\d+)?\b/gi, mask);
    // Rentang harga, satuan, dan durasi
    out = out.replace(/\b\d+(?:[.,]\d+)?\s*-\s*\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|bks|bungkus|kg|gr|gram|ml|l|liter|pcs|buah|ekor|box|dus|pack|hrs?|hours?|menit|mnt|min|mins|m|jam)\b/gi, mask);
    // Satuan & durasi
    out = out.replace(/\b\d+(?:[.,]\d+)?\s*(?:rb|ribu|bks|bungkus|kg|gr|gram|ml|l|liter|pcs|buah|ekor|box|dus|pack|hrs?|hours?|menit|mnt|min|mins|m)\b/gi, mask);
    out = out.replace(/\b\d+(?:[.,]\d+)?\s*jam\b/gi, mask);
    // Pola ayat 3:16 yang didahului minimal 2 kata teks biasa
    out = out.replace(/((?:[a-z]+\s+){2,})(\d{1,2}:\d{2})(?!\s*(?:am|pm))/gi, (full, prefix, numPart) => {
      if (/\b(?:jam|pukul|at)\s*$/i.test(prefix)) return full;
      return prefix + mask(numPart);
    });
    return { text: out, placeholders };
  }

  // Mengembalikan token angka non-jadwal yang sempat disamarkan — input: teks, placeholders — efek: tidak ada
  function unmaskTokens(text, placeholders) {
    let out = text;
    for (let i = 0; i < placeholders.length; i++) {
      out = out.replace(placeholders[i].token, placeholders[i].value);
    }
    return out;
  }

  // Mengecek apakah kata kembar bulan/hari dipakai dalam frasa non-tanggal — input: teks, index, word — efek: tidak ada
  function isFalsePositiveWord(text, startIdx, word) {
    const lw = word.toLowerCase();
    const before = text.slice(Math.max(0, startIdx - 12), startIdx).toLowerCase();
    const after = text.slice(startIdx + word.length, startIdx + word.length + 12).toLowerCase();
    if (lw === 'may' && /^\s+(?:i|we|you|be|not|have|want|need|go|do)\b/.test(after)) return true;
    if (lw === 'sat' && /\b(?:has|had|have|she|he|we|they|i|just|down)\s+$/.test(before)) return true;
    if (lw === 'sun' && /\b(?:the|in|my|our|under|of)\s+$/.test(before)) return true;
    if (lw === 'mar' && /^\s+(?:the|my|our|a)\b/.test(after)) return true;
    return false;
  }

  // Memproses teks input tugas cepat menjadi struktur jadwal dan metadata — input: input, ctx — efek: tidak ada
  function parse(input, ctx) {
    const raw = typeof input === 'string' ? input : '';
    const warnings = [];
    const missing = [];
    const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};
    const nowDate = parseYMD(safeCtx.nowDate) ? safeCtx.nowDate : null;
    const nowMin = parseHMToMinutes(safeCtx.nowTime);

    let working = normalizeText(raw);
    let type = 'monster';
    let explicitType = false;
    let typeSet = false;
    let difficulty = null;
    let date = null;
    let time = null;
    let timeAmbiguous = false;
    let timeCandidates = [];
    let dateTokenRaw = null;
    let isBareDayName = false;
    let recurrence = null;
    let dateCount = 0;

    // Ekstrak tag tipe (@event, @daily, @monster)
    working = working.replace(/(^|\s)@(event|daily|monster)\b/gi, (full, pre, t) => {
      const lt = t.toLowerCase();
      if (!typeSet) {
        type = lt;
        explicitType = true;
        typeSet = true;
      } else if (type !== lt) {
        if (!warnings.includes('type_conflict')) warnings.push('type_conflict');
      }
      return pre;
    });

    // Ekstrak tag kesulitan (!mudah/!easy, !sedang/!medium, !sulit/!hard)
    working = working.replace(/(^|\s)!(mudah|easy|sedang|medium|sulit|hard)\b/gi, (full, pre, d) => {
      const ld = d.toLowerCase();
      if (ld === 'mudah' || ld === 'easy') difficulty = 'easy';
      else if (ld === 'sedang' || ld === 'medium') difficulty = 'medium';
      else if (ld === 'sulit' || ld === 'hard') difficulty = 'hard';
      return pre;
    });

    // Lindungi angka non-jadwal
    const masked = maskNonScheduleTokens(working);
    working = masked.text;

    // Pola ulang
    const onceRe = /\b(?:sekali saja|once)\b/i;
    if (onceRe.test(working)) {
      recurrence = null;
      working = working.replace(onceRe, ' ').trim();
    } else {
      let m;
      const monthlyRe = /\b(?:setiap|tiap)\s+bulan\s+(?:tanggal|tgl)\s+(\d{1,2})\b|\bevery\s+month\s+on\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\b/i;
      const weeklyDayRe = new RegExp('\\b(?:setiap|tiap|every)\\s+(?:hari\\s+)?(' + WEEKDAY_PATTERN + ')\\b', 'i');
      const weeklyRe = /\b(?:setiap|tiap)\s+minggu\b|\bevery\s+week\b/i;
      const dailyRe = /\b(?:setiap|tiap)\s+hari\b|\bevery\s*day\b/i;

      if ((m = monthlyRe.exec(working))) {
        const dom = Number(m[1] || m[2]);
        if (dom >= 1 && dom <= 31) {
          recurrence = { freq: 'monthly', daysOfWeek: [], dayOfMonth: dom };
          working = stripSpan(working, m.index, m.index + m[0].length);
        }
      } else if ((m = weeklyDayRe.exec(working))) {
        const dow = WEEKDAYS[m[1].toLowerCase()];
        if (dow !== undefined) {
          recurrence = { freq: 'weekly', daysOfWeek: [dow], dayOfMonth: null };
          working = stripSpan(working, m.index, m.index + m[0].length);
        }
      } else if ((m = weeklyRe.exec(working))) {
        recurrence = { freq: 'weekly', daysOfWeek: [], dayOfMonth: null };
        working = stripSpan(working, m.index, m.index + m[0].length);
      } else if ((m = dailyRe.exec(working))) {
        recurrence = { freq: 'daily', daysOfWeek: [], dayOfMonth: null };
        working = stripSpan(working, m.index, m.index + m[0].length);
      }
    }

    // Ekstrak jam rentang: jam 9-11 / 9-11am
    let tm;
    const rangeTimeRe = /(?<![\d/-])\b(?:(?:jam|pukul|at)\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*-\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|pagi|siang|sore|malam)?\b(?![\d/-])/i;
    if ((tm = rangeTimeRe.exec(working))) {
      let sh = Number(tm[1]);
      const sm = Number(tm[2] || 0);
      const meridiem = (tm[5] || '').toLowerCase();
      if (sh >= 0 && sh <= 23 && sm >= 0 && sm <= 59) {
        if ((meridiem === 'pm' || meridiem === 'sore' || meridiem === 'malam') && sh >= 1 && sh <= 11) sh += 12;
        if (meridiem === 'am' && sh === 12) sh = 0;
        time = formatHM(sh, sm);
        warnings.push('time_range');
        working = stripSpan(working, tm.index, tm.index + tm[0].length);
      }
    }

    // Pola jam khusus: setengah 7 (ID 06:30), half past 7 (EN 07:30), quarter past/to, kurang/lewat
    if (!time) {
      const setengahRe = /\b(?:(?:jam|pukul)\s+)?setengah\s+(\d{1,2})\s*(pagi|siang|sore|malam)?\b/i;
      const halfPastRe = /\b(?:at\s+)?half\s+past\s+(\d{1,2})\s*(am|pm)?\b/i;
      const qPastRe = /\b(?:at\s+)?quarter\s+past\s+(\d{1,2})\s*(am|pm)?\b/i;
      const qToRe = /\b(?:at\s+)?quarter\s+to\s+(\d{1,2})\s*(am|pm)?\b/i;
      const idKurangRe = /\b(?:(?:jam|pukul)\s+)?(\d{1,2})\s+kurang\s+(\d{1,2})\s*(pagi|siang|sore|malam)?\b/i;
      const idLewatRe = /\b(?:(?:jam|pukul)\s+)?(\d{1,2})\s+lewat\s+(\d{1,2})\s*(pagi|siang|sore|malam)?\b/i;

      if ((tm = setengahRe.exec(working))) {
        let h = Number(tm[1]) - 1;
        if (h < 0) h = 23;
        const mer = (tm[2] || '').toLowerCase();
        if ((mer === 'sore' || mer === 'malam' || mer === 'siang') && h >= 1 && h <= 11) h += 12;
        time = formatHM(h, 30);
        working = stripSpan(working, tm.index, tm.index + tm[0].length);
      } else if ((tm = halfPastRe.exec(working))) {
        let h = Number(tm[1]);
        const mer = (tm[2] || '').toLowerCase();
        if (mer === 'pm' && h >= 1 && h <= 11) h += 12;
        if (mer === 'am' && h === 12) h = 0;
        if (h >= 0 && h <= 23) {
          time = formatHM(h, 30);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = qPastRe.exec(working))) {
        let h = Number(tm[1]);
        const mer = (tm[2] || '').toLowerCase();
        if (mer === 'pm' && h >= 1 && h <= 11) h += 12;
        if (mer === 'am' && h === 12) h = 0;
        if (h >= 0 && h <= 23) {
          time = formatHM(h, 15);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = qToRe.exec(working))) {
        let h = Number(tm[1]) - 1;
        if (h < 0) h = 23;
        const mer = (tm[2] || '').toLowerCase();
        if (mer === 'pm' && h >= 1 && h <= 11) h += 12;
        if (mer === 'am' && h === 12) h = 0;
        if (h >= 0 && h <= 23) {
          time = formatHM(h, 45);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = idKurangRe.exec(working))) {
        let h = Number(tm[1]);
        const mins = Number(tm[2]);
        const mer = (tm[3] || '').toLowerCase();
        if (mins >= 1 && mins <= 59) {
          let total = h * 60 - mins;
          if (total < 0) total += 1440;
          let rh = Math.floor(total / 60);
          const rm = total % 60;
          if ((mer === 'sore' || mer === 'malam') && rh >= 1 && rh <= 11) rh += 12;
          time = formatHM(rh, rm);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = idLewatRe.exec(working))) {
        let h = Number(tm[1]);
        const mins = Number(tm[2]);
        const mer = (tm[3] || '').toLowerCase();
        if (mins >= 0 && mins <= 59 && h >= 0 && h <= 23) {
          if ((mer === 'sore' || mer === 'malam') && h >= 1 && h <= 11) h += 12;
          time = formatHM(h, mins);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      }
    }

    // Pola rancu DD.MM atau HH.mm (misal 14.12)
    if (!time) {
      const explicitDotTimeRe = /\b(jam|pukul|at)\s+(\d{1,2})\.(\d{2})(?:\s*(am|pm|pagi|siang|sore|malam))?\b/i;
      const bareDotRe = /\b(\d{1,2})\.(\d{2})\b/;
      if ((tm = explicitDotTimeRe.exec(working))) {
        let h = Number(tm[2]);
        const mi = Number(tm[3]);
        const mer = (tm[4] || '').toLowerCase();
        if (h >= 0 && h <= 23 && mi >= 0 && mi <= 59) {
          if ((mer === 'pm' || mer === 'sore' || mer === 'malam') && h >= 1 && h <= 11) h += 12;
          if (mer === 'am' && h === 12) h = 0;
          time = formatHM(h, mi);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = bareDotRe.exec(working))) {
        const a = Number(tm[1]);
        const b = Number(tm[2]);
        if (a >= 0 && a <= 23 && b >= 0 && b <= 59) {
          time = formatHM(a, b);
          if (a >= 1 && a <= 31 && b >= 1 && b <= 12) {
            warnings.push('ambiguous_date_time');
          }
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      }
    }

    // Pola jam standar: HH:mm, 7am/7pm, 7:30 pm, jam 7 pagi/siang/sore/malam, jam 7 (rancu)
    if (!time) {
      const colonTimeRe = /\b(?:(?:jam|pukul|at)\s+)?(\d{1,2}):(\d{2})\s*(am|pm|pagi|siang|sore|malam)?\b/i;
      const merTimeRe = /\b(?:(?:jam|pukul|at)\s+)?(\d{1,2})\s*(am|pm|pagi|siang|sore|malam)\b/i;
      const bareJamRe = /\b(?:jam|pukul|at)\s+(\d{1,2})\b/i;

      if ((tm = colonTimeRe.exec(working))) {
        let h = Number(tm[1]);
        const mi = Number(tm[2]);
        const mer = (tm[3] || '').toLowerCase();
        if (h >= 0 && h <= 23 && mi >= 0 && mi <= 59) {
          if ((mer === 'pm' || mer === 'sore' || mer === 'malam') && h >= 1 && h <= 11) h += 12;
          else if (mer === 'siang' && h >= 1 && h <= 4) h += 12;
          else if (mer === 'am' && h === 12) h = 0;
          time = formatHM(h, mi);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = merTimeRe.exec(working))) {
        let h = Number(tm[1]);
        const mer = tm[2].toLowerCase();
        if (h >= 1 && h <= 12) {
          if ((mer === 'pm' || mer === 'sore' || mer === 'malam') && h >= 1 && h <= 11) h += 12;
          else if (mer === 'siang' && h >= 1 && h <= 4) h += 12;
          else if (mer === 'am' && h === 12) h = 0;
          time = formatHM(h, 0);
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
        }
      } else if ((tm = bareJamRe.exec(working))) {
        const h = Number(tm[1]);
        if (h >= 0 && h <= 23) {
          if (h >= 1 && h <= 11) {
            timeAmbiguous = true;
            time = null;
          } else {
            time = formatHM(h, 0);
          }
          working = stripSpan(working, tm.index, tm.index + tm[0].length);
          if (timeAmbiguous) {
            timeCandidates = buildAmbiguousCandidates(h, 0, nowDate, nowMin, null);
          }
        }
      }
    }

    // Ekstrak tanggal (bisa lebih dari satu untuk deteksi multiple_dates)
    let dm;
    const relRe = /\b(day\s+after\s+tomorrow|lusa|hari\s+ini|today|besok|tomorrow)\b/gi;
    while ((dm = relRe.exec(working)) !== null) {
      const lw = dm[1].toLowerCase().replace(/\s+/g, ' ');
      let dVal = null;
      if (nowDate) {
        if (lw === 'hari ini' || lw === 'today') dVal = nowDate;
        else if (lw === 'besok' || lw === 'tomorrow') dVal = addDaysYMD(nowDate, 1);
        else if (lw === 'lusa' || lw === 'day after tomorrow') dVal = addDaysYMD(nowDate, 2);
      }
      dateCount += 1;
      if (!date && dVal) {
        date = dVal;
        dateTokenRaw = dm[0];
        isBareDayName = false;
      }
      working = stripSpan(working, dm.index, dm.index + dm[0].length);
      relRe.lastIndex = 0;
    }

    const isoRe = /\b(\d{4}-\d{2}-\d{2})\b/;
    if ((dm = isoRe.exec(working))) {
      if (parseYMD(dm[1])) {
        dateCount += 1;
        if (!date) {
          date = dm[1];
          dateTokenRaw = dm[0];
          isBareDayName = false;
        }
        working = stripSpan(working, dm.index, dm.index + dm[0].length);
      }
    }

    const slashRe = /\b(?:(?:tanggal|tgl|on|pada)\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/i;
    if ((dm = slashRe.exec(working))) {
      const d = Number(dm[1]);
      const mo = Number(dm[2]);
      const yr = dm[3] ? Number(dm[3]) : null;
      const dVal = yr ? (mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(yr, mo) ? formatYMD(yr, mo, d) : null) : (nowDate ? resolveMonthDay(nowDate, mo, d) : null);
      if (dVal) {
        dateCount += 1;
        if (!date) {
          date = dVal;
          dateTokenRaw = dm[0];
          isBareDayName = false;
        }
        working = stripSpan(working, dm.index, dm.index + dm[0].length);
      }
    }

    const dMonthRe = new RegExp('\\b(?:(?:tanggal|tgl|on|pada)\\s+)?(\\d{1,2})\\s+(' + MONTH_PATTERN + ')\\b', 'i');
    const monthDRe = new RegExp('\\b(?:(?:tanggal|tgl|on|pada)\\s+)?(' + MONTH_PATTERN + ')\\s+(\\d{1,2})\\b', 'i');
    if ((dm = dMonthRe.exec(working)) && !isFalsePositiveWord(working, dm.index, dm[2])) {
      const d = Number(dm[1]);
      const mo = MONTHS[dm[2].toLowerCase()];
      const dVal = nowDate ? resolveMonthDay(nowDate, mo, d) : null;
      if (dVal) {
        dateCount += 1;
        if (!date) {
          date = dVal;
          dateTokenRaw = dm[0];
          isBareDayName = false;
        }
        working = stripSpan(working, dm.index, dm.index + dm[0].length);
      }
    } else if ((dm = monthDRe.exec(working)) && !isFalsePositiveWord(working, dm.index, dm[1])) {
      const mo = MONTHS[dm[1].toLowerCase()];
      const d = Number(dm[2]);
      const dVal = nowDate ? resolveMonthDay(nowDate, mo, d) : null;
      if (dVal) {
        dateCount += 1;
        if (!date) {
          date = dVal;
          dateTokenRaw = dm[0];
          isBareDayName = false;
        }
        working = stripSpan(working, dm.index, dm.index + dm[0].length);
      }
    }

    // Pola 2 hari: "Senin ke Rabu"
    const dayRangeRe = new RegExp('\\b(' + WEEKDAY_PATTERN + ')\\s+(?:ke|to|sampai|until)\\s+(' + WEEKDAY_PATTERN + ')\\b', 'i');
    if ((dm = dayRangeRe.exec(working))) {
      const dow = WEEKDAYS[dm[1].toLowerCase()];
      if (dow !== undefined && !isFalsePositiveWord(working, dm.index, dm[1])) {
        const dVal = nowDate ? nextWeekdayDate(nowDate, dow, false) : null;
        dateCount += 2;
        if (!date && dVal) {
          date = dVal;
          dateTokenRaw = dm[1];
          isBareDayName = true;
        }
        working = stripSpan(working, dm.index, dm.index + dm[0].length);
      }
    }

    const wdRe = new RegExp('\\b(?:(hari|pada|tanggal|tgl|on|next|tiap|every)\\s+)?(' + WEEKDAY_PATTERN + ')\\b', 'gi');
    while ((dm = wdRe.exec(working)) !== null) {
      const prefix = (dm[1] || '').toLowerCase();
      const wdWord = dm[2];
      if (!prefix && isFalsePositiveWord(working, dm.index + (dm[1] ? dm[1].length + 1 : 0), wdWord)) {
        continue;
      }
      const dow = WEEKDAYS[wdWord.toLowerCase()];
      if (dow === undefined) continue;
      const dVal = nowDate ? nextWeekdayDate(nowDate, dow, prefix === 'next') : null;
      dateCount += 1;
      if (!date && dVal) {
        date = dVal;
        dateTokenRaw = dm[0].trim();
        isBareDayName = !prefix;
      }
      working = stripSpan(working, dm.index, dm.index + dm[0].length);
      wdRe.lastIndex = 0;
    }

    if (dateCount > 1 && !warnings.includes('multiple_dates')) {
      warnings.push('multiple_dates');
    }

    // Jika jam rancu sudah terdeteksi sebelumnya dan tanggal baru diketahui, perbarui tanggal kandidat
    if (timeAmbiguous && timeCandidates.length && date) {
      timeCandidates = timeCandidates.map(c => ({ date, time: c.time }));
    }

    // Pulihkan token angka non-jadwal ke judul
    const title = unmaskTokens(working, masked.placeholders).replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '').trim();

    // Deteksi tipe Event posisi depan bila tidak ada tag @ eksplisit
    if (!explicitType && title) {
      const firstWords = title.toLowerCase().split(/\s+/);
      const w0 = (firstWords[0] || '').replace(/[^a-z']/g, '');
      const w1 = (firstWords[1] || '').replace(/[^a-z']/g, '');
      if (EVENT_KEYWORDS.has(w0) || (EVENT_LEADERS.has(w0) && EVENT_KEYWORDS.has(w1))) {
        type = 'event';
      }
    }

    if (type === 'event' && !date) {
      missing.push('date');
    }
    if (type === 'daily' && date) {
      warnings.push('daily_date_ignored');
    }

    return {
      raw,
      title,
      type,
      explicitType,
      difficulty,
      date,
      time,
      timeAmbiguous,
      timeCandidates,
      dateTokenRaw,
      isBareDayName,
      recurrence,
      missing,
      warnings
    };
  }

  global.QuickParser = {
    isCancelCommand,
    parse
  };
})(typeof window !== 'undefined' ? window : globalThis);
