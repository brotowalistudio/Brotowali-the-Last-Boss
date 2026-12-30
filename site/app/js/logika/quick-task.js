// @tugas: Orkestrasi pembuatan, konfirmasi draf, dan pembatalan tugas cepat offline.
(function (global) {
  'use strict';

  const DRAFT_KEY = 'quick_task_draft';
  const RECENT_KEY = 'quick_task_recent';
  const MAX_RECENT = 10;

  // Menentukan scope penyimpanan meta lokal berdasarkan akun aktif — input: tidak ada — efek: tidak ada
  function getScope() {
    if (typeof S !== 'undefined' && S && S.ownerUid) return S.ownerUid;
    return 'guest';
  }

  // Menghasilkan ID unik ringkas untuk item baru — input: tidak ada — efek: tidak ada
  function genId() {
    if (typeof uid === 'function') return uid();
    return 'qt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  // Mengambil tanggal lokal perangkat YYYY-MM-DD — input: tidak ada — efek: tidak ada
  function localToday() {
    if (typeof today === 'function') return today();
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // Mengambil jam lokal perangkat HH:mm — input: tidak ada — efek: tidak ada
  function localNowTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  // Membaca metadata lokal secara aman dari BTLBDB — input: key — efek: hanya baca IndexedDB
  function readMeta(key) {
    if (typeof BTLBDB !== 'undefined' && BTLBDB && typeof BTLBDB.getLocalMeta === 'function') {
      return BTLBDB.getLocalMeta(getScope(), key).catch(() => null);
    }
    return Promise.resolve(null);
  }

  // Menulis metadata lokal secara aman ke BTLBDB — input: key, value — efek: menulis IndexedDB
  function writeMeta(key, value) {
    if (typeof BTLBDB !== 'undefined' && BTLBDB && typeof BTLBDB.setLocalMeta === 'function') {
      return BTLBDB.setLocalMeta(getScope(), key, value).catch(() => undefined);
    }
    return Promise.resolve();
  }

  // Menghapus metadata lokal secara aman dari BTLBDB — input: key — efek: menghapus entri IndexedDB
  function removeMeta(key) {
    if (typeof BTLBDB !== 'undefined' && BTLBDB && typeof BTLBDB.deleteLocalMeta === 'function') {
      return BTLBDB.deleteLocalMeta(getScope(), key).catch(() => undefined);
    }
    return Promise.resolve();
  }

  // Menormalisasi pola ulang dan mengonversi freq daily ke weekly 7 hari — input: rec, seriesId, warnings — efek: menambah warning bila perlu
  function normalizeRecurrence(rec, seriesId, warnings) {
    if (!rec || !rec.freq || rec.freq === 'none') {
      return { freq: 'none', daysOfWeek: [], dayOfMonth: null, until: '', seriesId: '' };
    }
    if (rec.freq === 'daily') {
      return { freq: 'weekly', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], dayOfMonth: null, until: rec.until || '', seriesId: seriesId || '' };
    }
    if (rec.freq === 'weekly') {
      const days = Array.isArray(rec.daysOfWeek) ? rec.daysOfWeek.filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [];
      return { freq: 'weekly', daysOfWeek: days, dayOfMonth: null, until: rec.until || '', seriesId: seriesId || '' };
    }
    if (rec.freq === 'monthly') {
      const dom = Number.isInteger(rec.dayOfMonth) && rec.dayOfMonth >= 1 && rec.dayOfMonth <= 31 ? rec.dayOfMonth : 1;
      return { freq: 'monthly', daysOfWeek: [], dayOfMonth: dom, until: rec.until || '', seriesId: seriesId || '' };
    }
    if (Array.isArray(warnings)) warnings.push('daily_recurrence_unsupported');
    return { freq: 'none', daysOfWeek: [], dayOfMonth: null, until: '', seriesId: '' };
  }

  // Menyimpan entri riwayat terakhir ke meta lokal dengan batas maks 10 — input: entry — efek: menulis IndexedDB
  function pushRecent(entry) {
    return readMeta(RECENT_KEY).then(list => {
      const arr = Array.isArray(list) ? list : [];
      arr.unshift(entry);
      return writeMeta(RECENT_KEY, arr.slice(0, MAX_RECENT));
    });
  }

  // Membaca daftar riwayat terakhir dari meta lokal — input: tidak ada — efek: hanya baca IndexedDB
  function getRecent() {
    return readMeta(RECENT_KEY).then(list => (Array.isArray(list) ? list : []));
  }

  // Menghapus draft tertunda milik scope aktif — input: tidak ada — efek: menghapus entri IndexedDB
  function clearDraft() {
    return removeMeta(DRAFT_KEY);
  }

  // Membaca draft tertunda milik scope aktif — input: tidak ada — efek: hanya baca IndexedDB
  function getDraft() {
    return readMeta(DRAFT_KEY);
  }

  // Menyusun konteks waktu dan bahasa untuk parser — input: opts — efek: tidak ada
  function buildContext(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    return {
      nowDate: o.nowDate || localToday(),
      nowTime: o.nowTime || localNowTime(),
      lang: o.lang || (typeof S !== 'undefined' && S && S.lang) || 'id'
    };
  }

  // Membuat item Event, Monster, atau Daily ke state S lalu menjalankan efek samping sinkronisasi — input: parsed, warnings — efek: mutasi S, simpan state, jadwalkan pengingat/kalender
  function commitParsed(parsed, warnings) {
    const warn = Array.isArray(warnings) ? [...warnings] : (Array.isArray(parsed.warnings) ? [...parsed.warnings] : []);
    const now = Date.now();
    const id = genId();
    const title = (parsed.title || parsed.raw || '').trim();
    const undoToken = 'undo-' + now.toString(36) + '-' + id;

    if (typeof S === 'undefined' || !S) {
      return Promise.reject(new Error('State S tidak tersedia'));
    }
    if (!Array.isArray(S.quests)) S.quests = [];
    if (!Array.isArray(S.events)) S.events = [];

    let kind = parsed.type || 'monster';
    let item = null;
    let parentId = null;

    if (kind === 'event') {
      const rec = normalizeRecurrence(parsed.recurrence, id, warn);
      item = {
        id,
        title: title.slice(0, 120),
        date: parsed.date || '',
        endDate: '',
        allDay: false,
        startTime: parsed.time || '',
        endTime: '',
        note: '',
        reminderMinutes: null,
        recurrence: rec,
        seriesId: rec.freq !== 'none' ? id : '',
        excludedDates: [],
        gcalEventId: null,
        needsCalendarSync: true,
        updatedAt: now,
        gcalUpdatedAt: null,
        notifiedAt: null,
        createdAt: now
      };
      S.events.push(item);
    } else if (kind === 'daily') {
      let dailyQuest = S.quests.find(q => q && q.type === 'daily');
      if (!dailyQuest) {
        dailyQuest = {
          id: genId(),
          title: 'Daily',
          note: '',
          type: 'daily',
          status: 'belum',
          items: [],
          updatedAt: now
        };
        S.quests.unshift(dailyQuest);
      }
      if (!Array.isArray(dailyQuest.items)) dailyQuest.items = [];
      parentId = dailyQuest.id;
      const baseCoin = (typeof Economy !== 'undefined' && Economy && Economy.RULES && Economy.RULES.daily)
        ? Economy.RULES.daily.nonPriorityCoin
        : 1;
      item = {
        id,
        text: title.slice(0, 200),
        done: false,
        paid: false,
        coins: baseCoin,
        star: false,
        pri: false,
        sb: false,
        aturanLama: false
      };
      dailyQuest.items.push(item);
      if (typeof syncTodayLog === 'function') syncTodayLog();
    } else {
      kind = 'monster';
      const rec = normalizeRecurrence(parsed.recurrence, id, warn);
      item = {
        id,
        title: title.slice(0, 120),
        note: '',
        type: 'monster',
        status: 'belum',
        parentId: null,
        tautan: null,
        items: [],
        menit: 0,
        kesulitan: parsed.difficulty || 'easy',
        sisaDetik: 0,
        waktuSelesai: 0,
        waktuMulai: 0,
        statusSesi: 'idle',
        modeSesi: 'countdown',
        done: false,
        paid: false,
        scheduledDate: parsed.date || '',
        scheduledTime: parsed.time || '',
        reminderMinutes: null,
        recurrence: rec,
        seriesId: rec.freq !== 'none' ? id : '',
        excludedDates: [],
        updatedAt: now
      };
      if (typeof normQuest === 'function') normQuest(item);
      S.quests.unshift(item);
    }

    if (typeof save === 'function') save();
    if (typeof scheduleItemReminder === 'function') {
      if (kind === 'event' || (kind === 'monster' && item.scheduledDate)) scheduleItemReminder(item);
    }
    if (typeof syncItemCalendarSafe === 'function') {
      if (kind === 'event' || (kind === 'monster' && item.scheduledDate)) syncItemCalendarSafe(item, 'sync');
    }
    if (kind === 'monster' && item.recurrence && item.recurrence.freq !== 'none' && typeof syncRecurringMonsters === 'function') {
      syncRecurringMonsters();
    }

    const recentEntry = {
      undoToken,
      kind,
      id,
      parentId,
      createdAt: now,
      title: kind === 'daily' ? item.text : item.title
    };
    return clearDraft()
      .then(() => pushRecent(recentEntry))
      .then(() => ({ status: 'created', kind, id, parentId, item, undoToken, warnings: warn }));
  }

  // Memproses teks input tugas cepat, menangani batal/ambiguitas, atau langsung membuat item — input: rawText, opts — efek: menulis draft/state dan meta lokal
  function submitInput(rawText, opts) {
    if (typeof QuickParser === 'undefined' || !QuickParser) {
      return Promise.reject(new Error('QuickParser tidak tersedia'));
    }
    if (QuickParser.isCancelCommand(rawText)) {
      return clearDraft().then(() => ({ status: 'cancelled' }));
    }
    const ctx = buildContext(opts);
    const parsed = QuickParser.parse(rawText, ctx);
    const confirmChoice = opts && opts.confirmChoice ? opts.confirmChoice : null;

    if (confirmChoice && typeof confirmChoice === 'object') {
      Object.assign(parsed, confirmChoice);
      if (confirmChoice.date) {
        parsed.isBareDayName = false;
        parsed.missing = (parsed.missing || []).filter(m => m !== 'date');
      }
      if (confirmChoice.time !== undefined) {
        parsed.timeAmbiguous = false;
      }
    }

    if (parsed.type === 'event' && !parsed.date) {
      const draft = { reason: 'missing_date', parsed, options: null };
      return writeMeta(DRAFT_KEY, draft).then(() => ({
        status: 'needs_input',
        reason: 'missing_date',
        parsed,
        draft
      }));
    }
    if (parsed.timeAmbiguous) {
      const draft = { reason: 'ambiguous_time', parsed, options: parsed.timeCandidates || [] };
      return writeMeta(DRAFT_KEY, draft).then(() => ({
        status: 'needs_input',
        reason: 'ambiguous_time',
        parsed,
        options: parsed.timeCandidates || [],
        draft
      }));
    }
    if (parsed.isBareDayName) {
      const draft = { reason: 'confirm_date', parsed, options: { date: parsed.date, dateTokenRaw: parsed.dateTokenRaw } };
      return writeMeta(DRAFT_KEY, draft).then(() => ({
        status: 'needs_input',
        reason: 'confirm_date',
        parsed,
        options: draft.options,
        draft
      }));
    }

    return commitParsed(parsed, parsed.warnings);
  }

  // Melanjutkan draft tersimpan dengan tambalan pilihan pengguna lalu membuat item — input: patch — efek: mutasi S dan menghapus draft
  function resolveDraft(patch) {
    return getDraft().then(draft => {
      if (!draft || !draft.parsed) {
        return { status: 'no_draft' };
      }
      const p = { ...draft.parsed };
      const pt = patch && typeof patch === 'object' ? patch : {};
      if (pt.type !== undefined) p.type = pt.type;
      if (pt.difficulty !== undefined) p.difficulty = pt.difficulty;
      if (pt.date !== undefined) {
        p.date = pt.date;
        p.isBareDayName = false;
        p.missing = (p.missing || []).filter(m => m !== 'date');
      }
      if (pt.confirmDate) {
        p.isBareDayName = false;
      }
      if (pt.time !== undefined) {
        p.time = pt.time;
        p.timeAmbiguous = false;
      }
      if (pt.title !== undefined) p.title = pt.title;

      if (p.type === 'event' && !p.date) {
        const nextDraft = { reason: 'missing_date', parsed: p, options: null };
        return writeMeta(DRAFT_KEY, nextDraft).then(() => ({
          status: 'needs_input',
          reason: 'missing_date',
          parsed: p,
          draft: nextDraft
        }));
      }
      if (p.timeAmbiguous) {
        const nextDraft = { reason: 'ambiguous_time', parsed: p, options: p.timeCandidates || [] };
        return writeMeta(DRAFT_KEY, nextDraft).then(() => ({
          status: 'needs_input',
          reason: 'ambiguous_time',
          parsed: p,
          options: p.timeCandidates || [],
          draft: nextDraft
        }));
      }
      return commitParsed(p, p.warnings);
    });
  }

  // Membatalkan satu item terakhir yang baru dibuat selama belum berjalan atau selesai — input: undoToken — efek: menghapus dari S, membatalkan pengingat/kalender, menyimpan state
  function undoLast(undoToken) {
    return getRecent().then(list => {
      if (!list.length) return { status: 'nothing_to_undo' };
      const idx = undoToken ? list.findIndex(e => e && e.undoToken === undoToken) : 0;
      if (idx < 0) return { status: 'not_found' };
      const target = list[idx];
      if (typeof S === 'undefined' || !S) return { status: 'rejected', reason: 'no_state' };

      let removed = null;
      if (target.kind === 'event') {
        const eIdx = (S.events || []).findIndex(x => x && x.id === target.id);
        if (eIdx < 0) return { status: 'not_found' };
        removed = S.events.splice(eIdx, 1)[0];
      } else if (target.kind === 'monster') {
        const qIdx = (S.quests || []).findIndex(x => x && x.id === target.id);
        if (qIdx < 0) return { status: 'not_found' };
        const q = S.quests[qIdx];
        if (q.done || q.paid || q.status === 'selesai' || q.statusSesi !== 'idle') {
          return { status: 'rejected', reason: 'monster_active_or_done' };
        }
        removed = S.quests.splice(qIdx, 1)[0];
      } else if (target.kind === 'daily') {
        const dq = (S.quests || []).find(x => x && x.id === target.parentId);
        if (!dq || !Array.isArray(dq.items)) return { status: 'not_found' };
        const iIdx = dq.items.findIndex(x => x && x.id === target.id);
        if (iIdx < 0) return { status: 'not_found' };
        const it = dq.items[iIdx];
        if (it.done || it.paid) {
          return { status: 'rejected', reason: 'daily_done_or_paid' };
        }
        removed = dq.items.splice(iIdx, 1)[0];
        if (typeof syncTodayLog === 'function') syncTodayLog();
      }

      if (removed && typeof cancelItemReminder === 'function') {
        cancelItemReminder(target.id);
      }
      if (removed && typeof syncItemCalendarSafe === 'function' && (target.kind === 'event' || (target.kind === 'monster' && removed.scheduledDate))) {
        syncItemCalendarSafe(removed, 'delete');
      }
      if (typeof save === 'function') save();

      const nextList = list.filter((_, i) => i !== idx);
      return writeMeta(RECENT_KEY, nextList).then(() => ({ status: 'undone', kind: target.kind, id: target.id }));
    });
  }

  global.QuickTask = {
    submitInput,
    resolveDraft,
    getDraft,
    clearDraft,
    undoLast,
    getRecent
  };
})(typeof window !== 'undefined' ? window : globalThis);
