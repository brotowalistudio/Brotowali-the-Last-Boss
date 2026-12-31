// @tugas: Tombol Pet mengambang dan panel UI input tugas cepat offline.
(function (global) {
  'use strict';

  const WARN_KEYS = {
    type_conflict: 'qt_warn_type_conflict',
    time_range: 'qt_warn_time_range',
    multiple_dates: 'qt_warn_multiple_dates',
    ambiguous_date_time: 'qt_warn_ambig_dt',
    daily_date_ignored: 'qt_warn_daily_date',
    daily_recurrence_unsupported: 'qt_warn_daily_rec'
  };

  const MENTION_OPTIONS = [
    { token: 'event', labelKey: 'qt_type_event' },
    { token: 'daily', labelKey: 'qt_type_daily' },
    { token: 'monster', labelKey: 'qt_type_monster' }
  ];

  let fabEl = null;
  let panelEl = null;
  let initialized = false;
  let openState = false;
  let panelView = 'room'; // 'room' | 'menu' | 'task' | 'recovery'
  let rcNoteError = '';
  let rcConfirmCancel = false;
  let rcBannerTimer = 0;
  let currentDraft = null;
  let draftRestored = false;
  let feedbackState = null; // { text, isError, undoToken, warnings }
  let recentList = [];
  let pickOtherDate = false;
  let busy = false;
  let lastScope = null;
  let scopeEpoch = 0;
  let overlayObserver = null;
  let mentionOpen = false;
  let mentionQuery = '';
  let mentionStart = -1;
  let mentionEnd = -1;
  let mentionActiveIdx = 0;
  let mentionItems = [];

  function currentScope() {
    return (typeof S !== 'undefined' && S && S.ownerUid) ? S.ownerUid : 'guest';
  }

  function syncScopeState() {
    const scope = currentScope();
    if (lastScope === null) {
      lastScope = scope;
      return false;
    }
    if (scope === lastScope) return false;
    lastScope = scope;
    scopeEpoch++;
    currentDraft = null;
    draftRestored = false;
    feedbackState = null;
    recentList = [];
    pickOtherDate = false;
    busy = false;
    const inp = panelEl ? panelEl.querySelector('#qt-input') : null;
    if (inp) inp.value = '';
    resetMention();
    if (openState) {
      openState = false;
      if (panelEl) panelEl.hidden = true;
      if (fabEl) {
        fabEl.setAttribute('aria-expanded', 'false');
        fabEl.hidden = isBlockedByOverlay();
      }
      if (typeof document !== 'undefined' && document.body && document.body.classList) {
        document.body.classList.remove('qt-open');
      }
    }
    return true;
  }

  function isStale(reqScope, reqEpoch) {
    syncScopeState();
    return reqEpoch !== scopeEpoch || currentScope() !== reqScope;
  }

  function t(key) {
    if (typeof tx === 'function') return tx.apply(null, arguments);
    return key;
  }

  function escapeHtml(val) {
    if (typeof esc === 'function') return esc(val);
    return String(val === undefined || val === null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayStr() {
    if (typeof today === 'function') return today();
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getPetIconMarkup() {
    return '<svg class="qt-fab-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path stroke-width="1.7" d="M9.1 8.2L6.8 5.3Q5.7 4.3 5.5 5.6L5 10.8C3.9 12.6 3.8 15.8 5.9 17.5C7.6 18.8 9.7 19 12 19C14.3 19 16.4 18.8 18.1 17.5C20.2 15.8 20.1 12.6 19 10.8L18.5 5.6Q18.3 4.3 17.2 5.3L14.9 8.2Q12 7.2 9.1 8.2Z"/><path stroke-width="1.6" d="M8.1 13.6a1.3 1.3 0 0 1 2.6 0M13.3 13.6a1.3 1.3 0 0 1 2.6 0"/><path stroke-width="1.5" d="M11 15.5q1 .9 2 0"/></svg>';
  }

  function isBlockedByOverlay() {
    if (typeof document === 'undefined' || !document.body) return false;
    if (document.body.classList && document.body.classList.contains('fsv')) return true;
    const dlgIds = ['dlg', 'cdlg', 'phlb', 'busyDlg'];
    for (let i = 0; i < dlgIds.length; i++) {
      const el = document.getElementById(dlgIds[i]);
      if (el && (el.open || el.classList.contains('open'))) return true;
    }
    const ovIds = ['pomo-ov', 'lang-ov'];
    for (let i = 0; i < ovIds.length; i++) {
      const el = document.getElementById(ovIds[i]);
      if (el && !el.hidden) return true;
    }
    return false;
  }

  function safeCall(fn) {
    try {
      const res = fn();
      return res && typeof res.then === 'function' ? res : Promise.resolve(res);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function kindLabel(kind) {
    if (kind === 'event') return t('qt_type_event');
    if (kind === 'daily') return t('qt_type_daily');
    return t('qt_type_monster');
  }

  function renderDraftHtml() {
    if (!currentDraft || !currentDraft.parsed) return '';
    const reason = currentDraft.reason;
    const parsed = currentDraft.parsed;
    const restoredNote = draftRestored
      ? `<p class="qt-draft-note">${escapeHtml(t('qt_draft_restored'))}</p>`
      : '';
    let body = '';

    if (reason === 'missing_date') {
      const dVal = escapeHtml(parsed.date || todayStr());
      const tmVal = escapeHtml(parsed.time || '');
      body = `<p class="qt-draft-msg">${escapeHtml(t('qt_need_date'))}</p>
        <div class="qt-draft-fields">
          <label class="qt-lbl" for="qt-draft-date">${escapeHtml(t('qt_date_lbl'))}</label>
          <input id="qt-draft-date" class="qt-input" type="date" value="${dVal}">
          <label class="qt-lbl" for="qt-draft-time">${escapeHtml(t('qt_time_lbl'))}</label>
          <input id="qt-draft-time" class="qt-input" type="time" value="${tmVal}">
        </div>
        <div class="qt-opts">
          <button type="button" class="b p s" data-qt="confirm-date-fields">${escapeHtml(t('qt_send'))}</button>
          <button type="button" class="b s" data-qt="discard-draft">${escapeHtml(t('qt_discard_draft'))}</button>
        </div>`;
    } else if (reason === 'ambiguous_time') {
      const opts = Array.isArray(currentDraft.options) ? currentDraft.options : (Array.isArray(parsed.timeCandidates) ? parsed.timeCandidates : []);
      const todayIso = todayStr();
      const btns = opts.map((opt, idx) => {
        const dt = opt && typeof opt === 'object' ? (opt.date || '') : '';
        const tm = opt && typeof opt === 'object' ? (opt.time || '') : String(opt || '');
        const label = dt && dt !== todayIso ? `${dt} ${tm}` : tm;
        return `<button type="button" class="b s" data-qt="pick-time" data-idx="${idx}">${escapeHtml(label)}</button>`;
      }).join('');
      const canSkip = parsed.type === 'event' || parsed.type !== 'monster' || !parsed.date;
      const skipBtn = canSkip
        ? `<button type="button" class="b s" data-qt="skip-time">${escapeHtml(t('qt_time_skip'))}</button>`
        : '';
      body = `<p class="qt-draft-msg">${escapeHtml(t('qt_need_time'))}</p>
        <div class="qt-opts">${btns}${skipBtn}
          <button type="button" class="b s" data-qt="discard-draft">${escapeHtml(t('qt_discard_draft'))}</button>
        </div>`;
    } else if (reason === 'confirm_date') {
      const opts = currentDraft.options && typeof currentDraft.options === 'object' ? currentDraft.options : {};
      const dateStr = opts.date || parsed.date || '';
      const rawTok = opts.dateTokenRaw || parsed.dateTokenRaw || '';
      const otherHtml = pickOtherDate
        ? `<div class="qt-draft-fields">
            <label class="qt-lbl" for="qt-draft-date">${escapeHtml(t('qt_date_lbl'))}</label>
            <input id="qt-draft-date" class="qt-input" type="date" value="${escapeHtml(dateStr || todayStr())}">
            <button type="button" class="b p s" data-qt="confirm-other-date">${escapeHtml(t('qt_send'))}</button>
          </div>`
        : '';
      body = `<p class="qt-draft-msg">${escapeHtml(t('qt_confirm_date', dateStr, rawTok))}</p>
        ${otherHtml}
        <div class="qt-opts">
          <button type="button" class="b p s" data-qt="confirm-yes">${escapeHtml(t('qt_confirm_yes'))}</button>
          <button type="button" class="b s" data-qt="pick-other">${escapeHtml(t('qt_pick_other'))}</button>
          <button type="button" class="b s" data-qt="discard-draft">${escapeHtml(t('qt_discard_draft'))}</button>
        </div>`;
    } else {
      return '';
    }

    return `<div class="qt-draft" role="region" aria-live="polite">${restoredNote}${body}</div>`;
  }

  function renderFeedbackHtml() {
    if (!feedbackState || !feedbackState.text) return '';
    const undoBtn = feedbackState.undoToken
      ? `<button type="button" class="b s" data-qt="undo" data-token="${escapeHtml(feedbackState.undoToken)}">${escapeHtml(t('qt_undo'))}</button>`
      : '';
    const warns = Array.isArray(feedbackState.warnings) ? feedbackState.warnings : [];
    const warnHtml = warns.length
      ? `<ul class="qt-warns">${warns.map(w => `<li>${escapeHtml(t(WARN_KEYS[w] || w))}</li>`).join('')}</ul>`
      : '';
    return `<div class="qt-feedback${feedbackState.isError ? ' is-error' : ''}" role="status" aria-live="polite">
      <div class="qt-feedback-row"><span>${escapeHtml(feedbackState.text)}</span>${undoBtn}</div>
      ${warnHtml}
    </div>`;
  }

  function renderRecentHtml() {
    const items = Array.isArray(recentList) ? recentList : [];
    const listBody = items.length
      ? `<ul class="qt-recent-list">${items.map(it => {
          const title = escapeHtml(it && it.title ? it.title : '');
          const kind = escapeHtml(kindLabel(it && it.kind));
          return `<li class="qt-recent-item"><span class="qt-recent-kind">${kind}</span><span class="qt-recent-title">${title}</span></li>`;
        }).join('')}</ul>`
      : `<p class="qt-recent-empty">${escapeHtml(t('qt_recent_empty'))}</p>`;
    return `<div class="qt-recent">
      <h3 class="qt-recent-head">${escapeHtml(t('qt_recent_title'))}</h3>
      ${listBody}
    </div>`;
  }

  function renderMentionList() {
    if (!panelEl) return;
    const listEl = panelEl.querySelector('#qt-mention-list');
    const inp = panelEl.querySelector('#qt-input');
    if (!listEl) return;
    if (!mentionOpen || !mentionItems.length) {
      listEl.hidden = true;
      listEl.innerHTML = '';
      if (inp) inp.setAttribute('aria-expanded', 'false');
      return;
    }
    listEl.innerHTML = mentionItems.map((opt, idx) => {
      const active = idx === mentionActiveIdx;
      return `<button type="button" class="qt-mention-opt${active ? ' is-active' : ''}" role="option" aria-selected="${active ? 'true' : 'false'}" data-qt-mention="${idx}"><span class="qt-mention-tok">@${opt.token}</span><span class="qt-mention-lbl">${escapeHtml(t(opt.labelKey))}</span></button>`;
    }).join('');
    listEl.hidden = false;
    if (inp) inp.setAttribute('aria-expanded', 'true');
  }

  function resetMention() {
    mentionOpen = false;
    mentionQuery = '';
    mentionStart = -1;
    mentionEnd = -1;
    mentionActiveIdx = 0;
    mentionItems = [];
    renderMentionList();
  }

  function updateMentionFromInput(inputEl) {
    if (!inputEl) {
      resetMention();
      return;
    }
    const val = String(inputEl.value || '');
    const pos = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : val.length;
    const before = val.slice(0, pos);
    const m = /(^|\s)@([a-zA-Z]*)$/.exec(before);
    if (!m) {
      resetMention();
      return;
    }
    const query = m[2].toLowerCase();
    const filtered = MENTION_OPTIONS.filter(o => o.token.indexOf(query) === 0);
    if (!filtered.length) {
      resetMention();
      return;
    }
    const queryChanged = query !== mentionQuery || !mentionOpen;
    mentionOpen = true;
    mentionQuery = query;
    mentionStart = pos - query.length - 1;
    mentionEnd = pos;
    mentionItems = filtered;
    mentionActiveIdx = queryChanged ? 0 : Math.min(mentionActiveIdx, filtered.length - 1);
    renderMentionList();
  }

  function applyMention(idx) {
    if (!panelEl || !mentionOpen || !mentionItems[idx]) return false;
    const inputEl = panelEl.querySelector('#qt-input');
    if (!inputEl) return false;
    const opt = mentionItems[idx];
    const val = String(inputEl.value || '');
    const replacement = '@' + opt.token + ' ';
    const nextVal = val.slice(0, mentionStart) + replacement + val.slice(mentionEnd);
    const nextPos = mentionStart + replacement.length;
    inputEl.value = nextVal;
    if (typeof inputEl.setSelectionRange === 'function') {
      inputEl.setSelectionRange(nextPos, nextPos);
    } else {
      inputEl.selectionStart = nextPos;
      inputEl.selectionEnd = nextPos;
    }
    resetMention();
    if (typeof inputEl.focus === 'function') inputEl.focus();
    return true;
  }

  function getRoomBackdropMarkup() {
    return `<svg class="qt-room-bg" viewBox="0 0 360 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <rect width="360" height="640" fill="var(--qt-sky)"/>
      <g stroke="none">
        <path d="M26 108a18 18 0 0 1 34-8 22 22 0 0 1 40 6 15 15 0 0 1 3 29H31a14 14 0 0 1-5-27z" fill="var(--qt-cloud)"/>
        <path d="M31 128h70a8 8 0 0 1-2 7H33a8 8 0 0 1-2-7z" fill="var(--qt-ink)" opacity="0.08"/>
        <path d="M208 158a10 10 0 0 1 18-5 13 13 0 0 1 22 3 9 9 0 0 1 2 17h-40a8 8 0 0 1-2-15z" fill="var(--qt-cloud)" opacity="0.9"/>
      </g>
      <g>
        <circle cx="288" cy="100" r="22" fill="var(--qt-orb)"/>
        <path d="M277 92a14 14 0 0 1 13-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.5"/>
      </g>
      <path d="M0 304 Q88 268 184 296 T360 282 L360 640 L0 640 Z" fill="var(--qt-hill-far)" stroke="var(--qt-ink)" stroke-opacity="0.16" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M0 350 Q114 318 232 348 T360 332 L360 640 L0 640 Z" fill="var(--qt-hill-near)" stroke="var(--qt-ink)" stroke-opacity="0.22" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M0 364 Q114 334 232 362 T360 348 L360 400 L0 400 Z" fill="var(--qt-ink)" opacity="0.06"/>
      <g opacity="0.9">
        <rect x="314" y="348" width="7" height="26" rx="2.5" fill="var(--qt-trunk)" stroke="var(--qt-ink)" stroke-opacity="0.45" stroke-width="1.4"/>
        <path d="M300 346a13 13 0 0 1 7-19 14 14 0 0 1 22 2 12 12 0 0 1 5 20z" fill="var(--qt-tree-b)" stroke="var(--qt-ink)" stroke-opacity="0.45" stroke-width="1.5" stroke-linejoin="round"/>
      </g>
      <g transform="translate(18,-42) scale(0.96)">
        <rect x="241" y="365" width="13" height="25" rx="2.5" fill="var(--qt-house-roof)" stroke="var(--qt-ink)" stroke-opacity="0.62" stroke-width="1.9" stroke-linejoin="round"/>
        <rect x="175" y="392" width="90" height="54" rx="8" fill="var(--qt-house-wall)" stroke="var(--qt-ink)" stroke-opacity="0.62" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M177 433 h86 v7 a6 6 0 0 1 -6 6 h-74 a6 6 0 0 1 -6 -6 z" fill="var(--qt-ink)" opacity="0.12"/>
        <path d="M180 404h80M180 416h12M254 422h8M180 428h12" stroke="var(--qt-ink)" stroke-width="1.1" stroke-linecap="round" opacity="0.18"/>
        <path d="M165 397 Q220 350 275 397 Q273 402 267 401 H173 Q167 402 165 397 Z" fill="var(--qt-house-roof)" stroke="var(--qt-ink)" stroke-opacity="0.62" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M184 388q7 5 14 0M206 382q7 5 14 0M228 386q7 5 14 0M198 372q7 5 14 0M220 374q7 5 14 0" fill="none" stroke="var(--qt-ink)" stroke-width="1.5" stroke-linecap="round" opacity="0.34"/>
        <path d="M195 446 V422 a12 12 0 0 1 24 0 V446 Z" fill="var(--qt-house-door)" stroke="var(--qt-ink)" stroke-opacity="0.62" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="213" cy="434" r="2.1" fill="var(--qt-house-win)"/>
        <rect x="229" y="408" width="22" height="20" rx="4" fill="var(--qt-house-win)" stroke="var(--qt-ink)" stroke-opacity="0.58" stroke-width="1.7"/>
        <path d="M240 408v20M229 418h22" stroke="var(--qt-ink)" stroke-opacity="0.48" stroke-width="1.4"/>
        <path d="M232 415l5-5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/>
        <rect x="226" y="427" width="28" height="4.5" rx="2" fill="var(--qt-trunk)" stroke="var(--qt-ink)" stroke-opacity="0.55" stroke-width="1.5"/>
      </g>
      <g>
        <rect x="49" y="346" width="14" height="48" rx="4" fill="var(--qt-trunk)" stroke="var(--qt-ink)" stroke-opacity="0.58" stroke-width="1.9"/>
        <path d="M54 358v24M59 366v14" stroke="var(--qt-ink)" stroke-width="1.3" stroke-linecap="round" opacity="0.28"/>
        <path d="M20 344a16 16 0 0 1 11-24 18 18 0 0 1 21-15 18 18 0 0 1 22 14 15 15 0 0 1 11 25c-15 9-49 9-65 0z" fill="var(--qt-tree-a)" stroke="var(--qt-ink)" stroke-opacity="0.58" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M24 342c15 7 41 7 56-1-3 7-12 11-28 11s-25-3-28-10z" fill="var(--qt-ink)" opacity="0.2"/>
        <ellipse cx="42" cy="316" rx="8" ry="4.5" fill="#fff" opacity="0.38"/>
        <ellipse cx="64" cy="324" rx="5" ry="3" fill="#fff" opacity="0.28"/>
      </g>
      <g fill="var(--qt-trunk)" stroke="var(--qt-ink)" stroke-opacity="0.52" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <rect x="10" y="388" width="178" height="5" rx="2"/>
        <rect x="10" y="400" width="178" height="5" rx="2"/>
        <rect x="18" y="378" width="7" height="32" rx="2.5" transform="rotate(-1.5 21 394)"/>
        <rect x="52" y="380" width="7" height="30" rx="2.5" transform="rotate(1 55 395)"/>
        <rect x="86" y="376" width="7" height="34" rx="2.5" transform="rotate(-1 89 393)"/>
        <rect x="120" y="379" width="7" height="31" rx="2.5" transform="rotate(1.5 123 394)"/>
        <rect x="154" y="377" width="7" height="33" rx="2.5" transform="rotate(-0.8 157 394)"/>
        <rect x="180" y="380" width="7" height="30" rx="2.5" transform="rotate(1 183 395)"/>
        <circle cx="21.5" cy="390.5" r="0.9" fill="var(--qt-ink)"/>
        <circle cx="55.5" cy="390.5" r="0.9" fill="var(--qt-ink)"/>
        <circle cx="89.5" cy="390.5" r="0.9" fill="var(--qt-ink)"/>
        <circle cx="123.5" cy="390.5" r="0.9" fill="var(--qt-ink)"/>
        <circle cx="157.5" cy="390.5" r="0.9" fill="var(--qt-ink)"/>
        <rect x="298" y="390" width="54" height="5" rx="2"/>
        <rect x="298" y="402" width="54" height="5" rx="2"/>
        <rect x="304" y="381" width="7" height="30" rx="2.5" transform="rotate(-1 307 396)"/>
        <rect x="336" y="382" width="7" height="29" rx="2.5" transform="rotate(1.2 339 396)"/>
      </g>
      <g fill="var(--qt-bush)" stroke="var(--qt-ink)" stroke-opacity="0.48" stroke-width="1.6" stroke-linejoin="round">
        <path d="M12 406a12 12 0 0 1 18-12 13 13 0 0 1 22 4 10 10 0 0 1 8 10z"/>
        <path d="M304 408a11 11 0 0 1 17-11 14 14 0 0 1 24 3 10 10 0 0 1 9 10z"/>
      </g>
      <path d="M0 404 Q44 391 90 404 Q138 396 188 408 Q248 394 312 406 Q338 401 360 405 L360 426 Q296 416 238 424 Q170 416 102 426 Q48 416 0 424 Z" fill="var(--qt-grass)" stroke="var(--qt-ink)" stroke-opacity="0.42" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M36 404q-2-5 1-8M39 404q2-4 4-6M138 405q-1-5 2-8M141 405q2-4 5-6M288 403q-2-5 1-8M291 403q2-4 5-6" fill="none" stroke="var(--qt-ink)" stroke-opacity="0.42" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M0 420 Q60 414 128 422 Q204 426 276 416 Q322 414 360 420 L360 640 L0 640 Z" fill="var(--qt-ground)"/>
      <g fill="var(--qt-ink)" opacity="0.14">
        <ellipse cx="42" cy="434" rx="2.6" ry="1.1"/>
        <ellipse cx="48" cy="439" rx="1.8" ry="0.9"/>
        <ellipse cx="98" cy="446" rx="2.2" ry="1"/>
        <ellipse cx="308" cy="434" rx="3" ry="1.2"/>
        <ellipse cx="294" cy="444" rx="2" ry="0.9"/>
        <ellipse cx="326" cy="456" rx="2.2" ry="1"/>
      </g>
      <g fill="var(--qt-house-wall)" stroke="var(--qt-ink)" stroke-opacity="0.24" stroke-width="1.1" opacity="0.86">
        <ellipse cx="218" cy="422" rx="12" ry="3.4"/>
        <ellipse cx="212" cy="434" rx="14.5" ry="4"/>
        <ellipse cx="202" cy="448" rx="16.5" ry="4.5"/>
      </g>
    </svg>`;
  }

  function renderPanelBody() {
    if (!panelEl) return;
    const closeLbl = escapeHtml(t('qt_close'));
    const backLbl = escapeHtml(t('qt_back'));
    if (panelEl.classList) {
      const isRoom = panelView === 'room';
      const isDark = (typeof lum === 'function' && typeof S !== 'undefined' && S && S.theme && S.theme.bg)
        ? lum(S.theme.bg) < 0.22
        : false;
      panelEl.classList.toggle('qt-mode-room', isRoom);
      panelEl.classList.toggle('qt-room--dark', isRoom && isDark);
      panelEl.classList.toggle('qt-room--light', isRoom && !isDark);
    }

    if (panelView === 'room') {
      const roomTitle = escapeHtml(t('qt_room_title'));
      const msgLbl = escapeHtml(t('qt_msg_btn'));
      const petHtml = (typeof Pet !== 'undefined' && Pet && typeof Pet.markup === 'function')
        ? Pet.markup()
        : getPetIconMarkup();
      panelEl.setAttribute('aria-label', t('qt_room_title'));
      panelEl.innerHTML = `<div class="qt-head">
          <h2 class="qt-title">${roomTitle}</h2>
          <button type="button" class="b s qt-close" data-qt="close" aria-label="${closeLbl}">${closeLbl}</button>
        </div>
        <div class="qt-room">
          <div class="qt-room-pet" data-qt="poke-pet">
            <div class="qt-room-shadow" aria-hidden="true"></div>
            ${petHtml}
          </div>
          <div class="qt-room-actions">
            <button type="button" class="b p qt-msg-btn" data-qt="open-menu" aria-label="${msgLbl}" title="${msgLbl}">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </button>
            <button type="button" class="b qt-rc-btn" data-qt="open-recovery" aria-label="${escapeHtml(t('rc_title'))}" title="${escapeHtml(t('rc_title'))}">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 19.5h17"/><path d="M5 19.5 12 6.5l7 13"/><path d="M10 4.5l4 4m0-4-4 4" opacity=".85"/><path d="M9.5 19.5v-3.5a2.5 2.5 0 0 1 5 0v3.5"/></svg>
            </button>
          </div>
        </div>`;
      if (typeof Pet !== 'undefined' && Pet && typeof Pet.bind === 'function') {
        Pet.bind(panelEl);
      }
      return;
    }

    if (panelView === 'recovery') {
      const rec = (typeof S !== 'undefined' && S && S.recovery) ? S.recovery : {};
      const tDay = todayStr();
      const rdEntry = rec.restDays && rec.restDays[tDay] ? rec.restDays[tDay] : null;
      const rdActive = Boolean(rdEntry && rdEntry.canceledAt == null);
      const nowMs = Date.now();
      const sb = rec.shortBreak && Number(rec.shortBreak.endsAt) > nowMs ? rec.shortBreak : null;
      const allowImp = Boolean(rec.allowImportantEvents);
      const remStr = sb ? formatRemainingShortBreak(Number(sb.endsAt) - nowMs) : '';
      const preNote = rdEntry && rdEntry.note ? escapeHtml(rdEntry.note) : '';
      const isLate = new Date().getHours() >= 20;
      const sbSection = sb
        ? `<p>${escapeHtml(t('rc_sb_active', remStr))}</p>
           <button type="button" class="b s" data-qt="rc-sb-end">${escapeHtml(t('rc_sb_end'))}</button>`
        : rdActive
          ? `<p class="rc-warn">${escapeHtml(t('rc_sb_blocked'))}</p>`
          : `<div class="rc-presets">
               <button type="button" class="b s" data-qt="rc-sb-start" data-ms="3600000">${escapeHtml(t('rc_sb_1h'))}</button>
               <button type="button" class="b s" data-qt="rc-sb-start" data-ms="7200000">${escapeHtml(t('rc_sb_2h'))}</button>
               <button type="button" class="b s" data-qt="rc-sb-start" data-ms="14400000">${escapeHtml(t('rc_sb_4h'))}</button>
             </div>`;
      const rdSection = rdActive
        ? `<p><b>${escapeHtml(t('rc_rd_active'))}</b></p>
           <p class="note" style="color:var(--ink)">${escapeHtml(rdEntry.note || '')}</p>
           ${rcConfirmCancel
             ? `<p class="rc-warn">${escapeHtml(t('rc_rd_cancel_confirm'))}</p>
                <div class="rc-confirm">
                  <button type="button" class="b s p" data-qt="rc-rd-cancel-yes">${escapeHtml(t('rc_rd_cancel_yes'))}</button>
                  <button type="button" class="b s" data-qt="rc-rd-cancel-no">${escapeHtml(t('rc_rd_cancel_no'))}</button>
                </div>`
             : `<button type="button" class="b s" data-qt="rc-rd-cancel">${escapeHtml(t('rc_rd_cancel'))}</button>`}`
        : `<label class="qt-lbl" for="rc-note">${escapeHtml(t('rc_rd_note_lbl'))}</label>
           <textarea id="rc-note" class="rc-note-input" maxlength="500" placeholder="${escapeHtml(t('rc_rd_note_ph'))}">${preNote}</textarea>
           ${rcNoteError ? `<div class="rc-err">${escapeHtml(rcNoteError)}</div>` : ''}
           ${isLate ? `<div class="rc-warn">${escapeHtml(t('rc_rd_midnight_note'))}</div>` : ''}
           <button type="button" class="b p s" data-qt="rc-rd-activate">${escapeHtml(t('rc_rd_activate'))}</button>`;
      panelEl.setAttribute('aria-label', t('rc_title'));
      panelEl.innerHTML = `<div class="qt-head">
          <button type="button" class="b s qt-back" data-qt="back" aria-label="${backLbl}">${backLbl}</button>
          <h2 class="qt-title">${escapeHtml(t('rc_title'))}</h2>
          <button type="button" class="b s qt-close" data-qt="close" aria-label="${closeLbl}">${closeLbl}</button>
        </div>
        <div class="rc-panel">
          <p class="note" style="margin:0">${escapeHtml(t('rc_sub'))}</p>
          <div class="rc-card">
            <h3>${escapeHtml(t('rc_sb_head'))}</h3>
            <p>${escapeHtml(t('rc_sb_desc'))}</p>
            ${sbSection}
          </div>
          <div class="rc-card">
            <h3>${escapeHtml(t('rc_rd_head'))}</h3>
            <p>${escapeHtml(t('rc_rd_desc'))}</p>
            ${rdSection}
          </div>
          <div class="rc-card">
            <label class="rc-toggle">
              <span>${escapeHtml(t('rc_allow_imp'))}</span>
              <input type="checkbox" id="rc-allow-imp" data-qt="rc-allow-imp"${allowImp ? ' checked' : ''}>
            </label>
          </div>
        </div>`;
      return;
    }

    if (panelView === 'menu') {
      const menuTitle = escapeHtml(t('qt_menu_title'));
      const taskLbl = escapeHtml(t('qt_menu_task'));
      const chatLbl = escapeHtml(t('qt_menu_chat'));
      const soonLbl = escapeHtml(t('qt_soon'));
      const chatEnabled = typeof SPEC_FLAGS !== 'undefined' && SPEC_FLAGS && SPEC_FLAGS.petChat === true;
      panelEl.setAttribute('aria-label', t('qt_menu_title'));
      panelEl.innerHTML = `<div class="qt-head">
          <button type="button" class="b s qt-back" data-qt="back" aria-label="${backLbl}">${backLbl}</button>
          <h2 class="qt-title">${menuTitle}</h2>
          <button type="button" class="b s qt-close" data-qt="close" aria-label="${closeLbl}">${closeLbl}</button>
        </div>
        <div class="qt-menu" role="menu">
          <button type="button" class="b p qt-menu-btn" data-qt="open-task" role="menuitem">${taskLbl}</button>
          <button type="button" class="b s qt-menu-btn"${chatEnabled ? '' : ' disabled aria-disabled="true"'} role="menuitem">
            <span>${chatLbl}</span>
            ${chatEnabled ? '' : `<span class="qt-soon-badge">${soonLbl}</span>`}
          </button>
        </div>`;
      return;
    }

    const prevInput = panelEl.querySelector('#qt-input');
    const savedVal = prevInput ? prevInput.value : '';
    const title = escapeHtml(t('qt_title'));
    const placeholder = escapeHtml(t('qt_placeholder'));
    const sendLbl = escapeHtml(t('qt_send'));
    const hint = escapeHtml(t('qt_hint'));
    const cancelTip = escapeHtml(t('qt_cancel_tip'));
    const mentionLbl = escapeHtml(t('qt_mention_lbl'));

    panelEl.setAttribute('aria-label', t('qt_title'));
    panelEl.innerHTML = `<div class="qt-head">
        <button type="button" class="b s qt-back" data-qt="back" aria-label="${backLbl}">${backLbl}</button>
        <h2 class="qt-title">${title}</h2>
        <button type="button" class="b s qt-close" data-qt="close" aria-label="${closeLbl}">${closeLbl}</button>
      </div>
      <form class="qt-form" novalidate>
        <input id="qt-input" class="qt-input" type="text" autocomplete="off" aria-autocomplete="list" aria-controls="qt-mention-list" aria-expanded="${mentionOpen ? 'true' : 'false'}" placeholder="${placeholder}" value="${escapeHtml(savedVal)}">
        <button type="submit" class="b p qt-submit"${busy ? ' disabled' : ''}>${sendLbl}</button>
      </form>
      <div id="qt-mention-list" class="qt-mention-list" role="listbox" aria-label="${mentionLbl}" hidden></div>
      <p class="qt-hint">${hint}</p>
      <p class="qt-hint">${cancelTip}</p>
      ${renderFeedbackHtml()}
      ${renderDraftHtml()}
      ${renderRecentHtml()}`;
    renderMentionList();
  }

  function updateFabContent() {
    if (!fabEl) return;
    const lbl = t('qt_fab_lbl');
    fabEl.setAttribute('aria-label', lbl);
    fabEl.setAttribute('aria-expanded', openState ? 'true' : 'false');
    fabEl.innerHTML = getPetIconMarkup();
  }

  function refresh() {
    if (!initialized) return;
    syncScopeState();
    updateFabContent();
    renderPanelBody();
  }

  function loadData() {
    if (typeof QuickTask === 'undefined' || !QuickTask) return Promise.resolve();
    const reqScope = currentScope();
    const reqEpoch = scopeEpoch;
    const pDraft = typeof QuickTask.getDraft === 'function'
      ? safeCall(() => QuickTask.getDraft()).then(d => {
          if (isStale(reqScope, reqEpoch)) return;
          currentDraft = d && d.parsed ? d : null;
          draftRestored = !!currentDraft;
        }).catch(() => {
          if (isStale(reqScope, reqEpoch)) return;
          currentDraft = null;
          draftRestored = false;
        })
      : Promise.resolve();
    const pRecent = typeof QuickTask.getRecent === 'function'
      ? safeCall(() => QuickTask.getRecent()).then(list => {
          if (isStale(reqScope, reqEpoch)) return;
          recentList = Array.isArray(list) ? list : [];
        }).catch(() => {
          if (isStale(reqScope, reqEpoch)) return;
          recentList = [];
        })
      : Promise.resolve();
    return Promise.all([pDraft, pRecent]);
  }

  function loadRecentOnly() {
    if (typeof QuickTask === 'undefined' || !QuickTask || typeof QuickTask.getRecent !== 'function') {
      return Promise.resolve();
    }
    const reqScope = currentScope();
    const reqEpoch = scopeEpoch;
    return safeCall(() => QuickTask.getRecent())
      .then(list => {
        if (isStale(reqScope, reqEpoch)) return;
        recentList = Array.isArray(list) ? list : [];
      })
      .catch(() => {
        if (isStale(reqScope, reqEpoch)) return;
        recentList = [];
      });
  }

  function handleResult(res) {
    if (!res || typeof res !== 'object') {
      feedbackState = { text: t('qt_err'), isError: true, undoToken: '', warnings: [] };
      renderPanelBody();
      return;
    }
    if (res.status === 'cancelled') {
      currentDraft = null;
      draftRestored = false;
      pickOtherDate = false;
      resetMention();
      feedbackState = { text: t('qt_cancelled'), isError: false, undoToken: '', warnings: [] };
      renderPanelBody();
      return;
    }
    if (res.status === 'needs_input') {
      currentDraft = res.draft || { reason: res.reason, parsed: res.parsed, options: res.options || null };
      draftRestored = false;
      pickOtherDate = false;
      feedbackState = null;
      renderPanelBody();
      return;
    }
    if (res.status === 'created') {
      currentDraft = null;
      draftRestored = false;
      pickOtherDate = false;
      resetMention();
      const inputEl = panelEl ? panelEl.querySelector('#qt-input') : null;
      if (inputEl) inputEl.value = '';
      const savedKey = res.kind === 'event' ? 'qt_saved_event' : (res.kind === 'daily' ? 'qt_saved_daily' : 'qt_saved_monster');
      const itemTitle = (res.item && (res.item.title || res.item.text)) || '';
      feedbackState = {
        text: t(savedKey, itemTitle),
        isError: false,
        undoToken: res.undoToken || '',
        warnings: Array.isArray(res.warnings) ? res.warnings : []
      };
      const reqScope = currentScope();
      const reqEpoch = scopeEpoch;
      if (typeof render === 'function') render();
      loadRecentOnly().then(() => {
        if (isStale(reqScope, reqEpoch)) return;
        renderPanelBody();
        const inp = panelEl ? panelEl.querySelector('#qt-input') : null;
        if (inp && openState && typeof inp.focus === 'function') inp.focus();
      });
      return;
    }
    feedbackState = { text: t('qt_err'), isError: true, undoToken: '', warnings: [] };
    renderPanelBody();
  }

  function handleSubmit(ev) {
    ev.preventDefault();
    if (busy || !panelEl) return;
    const inputEl = panelEl.querySelector('#qt-input');
    const raw = inputEl ? inputEl.value.trim() : '';
    if (!raw) {
      feedbackState = { text: t('qt_empty'), isError: true, undoToken: '', warnings: [] };
      renderPanelBody();
      return;
    }
    if (typeof QuickTask === 'undefined' || !QuickTask || typeof QuickTask.submitInput !== 'function') {
      feedbackState = { text: t('qt_err'), isError: true, undoToken: '', warnings: [] };
      renderPanelBody();
      return;
    }
    const reqScope = currentScope();
    const reqEpoch = scopeEpoch;
    busy = true;
    safeCall(() => QuickTask.submitInput(raw))
      .then(res => {
        if (isStale(reqScope, reqEpoch)) return;
        busy = false;
        handleResult(res);
      })
      .catch(() => {
        if (isStale(reqScope, reqEpoch)) return;
        busy = false;
        feedbackState = { text: t('qt_err'), isError: true, undoToken: '', warnings: [] };
        renderPanelBody();
      });
  }

  function resolveDraftWith(patch) {
    if (busy || typeof QuickTask === 'undefined' || !QuickTask || typeof QuickTask.resolveDraft !== 'function') return;
    const reqScope = currentScope();
    const reqEpoch = scopeEpoch;
    busy = true;
    safeCall(() => QuickTask.resolveDraft(patch))
      .then(res => {
        if (isStale(reqScope, reqEpoch)) return;
        busy = false;
        handleResult(res);
      })
      .catch(() => {
        if (isStale(reqScope, reqEpoch)) return;
        busy = false;
        feedbackState = { text: t('qt_err'), isError: true, undoToken: '', warnings: [] };
        renderPanelBody();
      });
  }

  function handlePanelClick(ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-qt]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-qt');
    if (act === 'close') {
      close();
      return;
    }
    if (act === 'open-recovery') {
      rcNoteError = '';
      rcConfirmCancel = false;
      panelView = 'recovery';
      renderPanelBody();
      return;
    }
    if (act === 'rc-sb-start') {
      const ms = Number(btn.getAttribute('data-ms'));
      if (typeof startShortBreak === 'function') startShortBreak(ms);
      renderRecoveryBanner();
      renderPanelBody();
      return;
    }
    if (act === 'rc-sb-end') {
      if (typeof endShortBreak === 'function') endShortBreak();
      renderRecoveryBanner();
      renderPanelBody();
      return;
    }
    if (act === 'rc-rd-activate') {
      const noteEl = panelEl.querySelector('#rc-note');
      const noteVal = noteEl ? noteEl.value.trim() : '';
      if (!noteVal) {
        rcNoteError = t('rc_rd_note_req');
        renderPanelBody();
        return;
      }
      rcNoteError = '';
      rcConfirmCancel = false;
      if (typeof activateRestDay === 'function') activateRestDay(noteVal);
      renderRecoveryBanner();
      if (typeof render === 'function') render();
      renderPanelBody();
      return;
    }
    if (act === 'rc-rd-cancel') {
      rcConfirmCancel = true;
      renderPanelBody();
      return;
    }
    if (act === 'rc-rd-cancel-no') {
      rcConfirmCancel = false;
      renderPanelBody();
      return;
    }
    if (act === 'rc-rd-cancel-yes') {
      rcConfirmCancel = false;
      if (typeof cancelRestDay === 'function') cancelRestDay();
      renderRecoveryBanner();
      if (typeof render === 'function') render();
      renderPanelBody();
      return;
    }
    if (act === 'rc-allow-imp') {
      if (typeof setAllowImportantEvents === 'function') setAllowImportantEvents(Boolean(btn.checked));
      return;
    }
    if (act === 'open-menu') {
      panelView = 'menu';
      if (typeof Pet !== 'undefined' && Pet && typeof Pet.bind === 'function') Pet.bind();
      renderPanelBody();
      return;
    }
    if (act === 'poke-pet') {
      if (typeof Pet !== 'undefined' && Pet && typeof Pet.poke === 'function') {
        Pet.poke();
        renderPanelBody();
      }
      return;
    }
    if (act === 'open-task') {
      panelView = 'task';
      renderPanelBody();
      const inp = panelEl.querySelector('#qt-input');
      if (inp && typeof inp.focus === 'function') inp.focus();
      return;
    }
    if (act === 'back') {
      panelView = 'room';
      resetMention();
      renderPanelBody();
      return;
    }
    if (act === 'discard-draft') {
      currentDraft = null;
      draftRestored = false;
      pickOtherDate = false;
      if (typeof QuickTask !== 'undefined' && QuickTask && typeof QuickTask.clearDraft === 'function') {
        safeCall(() => QuickTask.clearDraft()).catch(() => {});
      }
      feedbackState = { text: t('qt_cancelled'), isError: false, undoToken: '', warnings: [] };
      renderPanelBody();
      return;
    }
    if (act === 'confirm-date-fields') {
      const dEl = panelEl.querySelector('#qt-draft-date');
      const tmEl = panelEl.querySelector('#qt-draft-time');
      const patch = { date: dEl ? dEl.value : '' };
      if (tmEl && tmEl.value) patch.time = tmEl.value;
      resolveDraftWith(patch);
      return;
    }
    if (act === 'pick-time') {
      const idx = Number(btn.getAttribute('data-idx'));
      const opts = currentDraft && Array.isArray(currentDraft.options) ? currentDraft.options : [];
      const opt = opts[idx];
      const patch = opt && typeof opt === 'object' ? { time: opt.time || '' } : { time: String(opt || '') };
      if (opt && typeof opt === 'object' && opt.date) patch.date = opt.date;
      resolveDraftWith(patch);
      return;
    }
    if (act === 'skip-time') {
      resolveDraftWith({ time: '' });
      return;
    }
    if (act === 'confirm-yes') {
      const opts = currentDraft && currentDraft.options && typeof currentDraft.options === 'object' ? currentDraft.options : {};
      resolveDraftWith({ confirmDate: true, date: opts.date || (currentDraft && currentDraft.parsed && currentDraft.parsed.date) || '' });
      return;
    }
    if (act === 'pick-other') {
      pickOtherDate = true;
      renderPanelBody();
      return;
    }
    if (act === 'confirm-other-date') {
      const dEl = panelEl.querySelector('#qt-draft-date');
      resolveDraftWith({ confirmDate: true, date: dEl ? dEl.value : '' });
      return;
    }
    if (act === 'undo') {
      const token = btn.getAttribute('data-token') || '';
      if (typeof QuickTask === 'undefined' || !QuickTask || typeof QuickTask.undoLast !== 'function') return;
      const reqScope = currentScope();
      const reqEpoch = scopeEpoch;
      safeCall(() => QuickTask.undoLast(token))
        .then(res => {
          if (isStale(reqScope, reqEpoch)) return;
          if (res && res.status === 'undone') {
            feedbackState = { text: t('qt_undone'), isError: false, undoToken: '', warnings: [] };
            if (typeof render === 'function') render();
          } else {
            feedbackState = { text: t('qt_undo_blocked'), isError: true, undoToken: '', warnings: [] };
          }
          return loadRecentOnly().then(() => {
            if (isStale(reqScope, reqEpoch)) return;
            renderPanelBody();
          });
        })
        .catch(() => {
          if (isStale(reqScope, reqEpoch)) return;
          feedbackState = { text: t('qt_err'), isError: true, undoToken: '', warnings: [] };
          renderPanelBody();
        });
    }
  }

  function open() {
    if (!initialized) init();
    if (!panelEl || !fabEl) return;
    syncScopeState();
    openState = true;
    panelView = 'room';
    panelEl.hidden = false;
    fabEl.hidden = true;
    fabEl.setAttribute('aria-expanded', 'true');
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.add('qt-open');
    }
    renderPanelBody();
    const reqScope = currentScope();
    const reqEpoch = scopeEpoch;
    loadData().then(() => {
      if (isStale(reqScope, reqEpoch) || !openState) return;
      renderPanelBody();
      if (panelView === 'task') {
        const inp = panelEl.querySelector('#qt-input');
        if (inp && typeof inp.focus === 'function') inp.focus();
      }
    });
  }

  function handlePanelInput(ev) {
    if (ev.target && ev.target.id === 'qt-input') {
      updateMentionFromInput(ev.target);
    }
  }

  function handlePanelKeydown(ev) {
    if (!ev.target || ev.target.id !== 'qt-input') return;
    if (!mentionOpen || !mentionItems.length) return;
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      mentionActiveIdx = (mentionActiveIdx + 1) % mentionItems.length;
      renderMentionList();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      mentionActiveIdx = (mentionActiveIdx - 1 + mentionItems.length) % mentionItems.length;
      renderMentionList();
    } else if (ev.key === 'Enter' || ev.key === 'Tab') {
      ev.preventDefault();
      applyMention(mentionActiveIdx);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      resetMention();
    }
  }

  function handlePanelPointerDown(ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-qt-mention]') : null;
    if (!btn) return;
    ev.preventDefault();
    applyMention(Number(btn.getAttribute('data-qt-mention')));
  }

  function handleDocKeydown(ev) {
    if (ev.key !== 'Escape' || !openState) return;
    ev.preventDefault();
    if (mentionOpen) {
      resetMention();
      return;
    }
    if (panelView !== 'room') {
      panelView = 'room';
      renderPanelBody();
      return;
    }
    close();
  }

  function close() {
    if (!panelEl || !fabEl) return;
    openState = false;
    panelView = 'room';
    resetMention();
    panelEl.hidden = true;
    fabEl.setAttribute('aria-expanded', 'false');
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.remove('qt-open');
    }
    fabEl.hidden = isBlockedByOverlay();
    if (typeof Pet !== 'undefined' && Pet && typeof Pet.bind === 'function') Pet.bind();
    if (!fabEl.hidden && typeof fabEl.focus === 'function') fabEl.focus();
  }

  function toggle() {
    if (openState) close();
    else open();
  }

  function isOpen() {
    return !!openState;
  }

  function syncVisibility() {
    if (!initialized || !fabEl || !panelEl) return;
    if (syncScopeState()) renderPanelBody();
    const blocked = isBlockedByOverlay();
    if (blocked && openState) {
      openState = false;
      panelEl.hidden = true;
      fabEl.setAttribute('aria-expanded', 'false');
      if (typeof document !== 'undefined' && document.body && document.body.classList) {
        document.body.classList.remove('qt-open');
      }
    }
    fabEl.hidden = blocked || openState;
  }

  function observeOverlays() {
    if (overlayObserver || typeof MutationObserver !== 'function') return;
    overlayObserver = new MutationObserver(() => {
      syncVisibility();
    });
    overlayObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const dlgIds = ['dlg', 'cdlg', 'phlb', 'busyDlg'];
    for (let i = 0; i < dlgIds.length; i++) {
      const el = document.getElementById(dlgIds[i]);
      if (el) overlayObserver.observe(el, { attributes: true, attributeFilter: ['open'] });
    }
    const ovIds = ['pomo-ov', 'lang-ov'];
    for (let i = 0; i < ovIds.length; i++) {
      const el = document.getElementById(ovIds[i]);
      if (el) overlayObserver.observe(el, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function init() {
    if (initialized) return;
    if (typeof document === 'undefined' || !document.body) return;
    fabEl = document.getElementById('qt-fab');
    if (!fabEl) {
      fabEl = document.createElement('button');
      fabEl.id = 'qt-fab';
      fabEl.type = 'button';
      fabEl.className = 'qt-fab';
      fabEl.setAttribute('aria-controls', 'qt-panel');
      fabEl.setAttribute('aria-expanded', 'false');
      document.body.appendChild(fabEl);
    }
    panelEl = document.getElementById('qt-panel');
    if (!panelEl) {
      panelEl = document.createElement('section');
      panelEl.id = 'qt-panel';
      panelEl.className = 'qt-panel';
      panelEl.setAttribute('role', 'dialog');
      panelEl.setAttribute('aria-modal', 'false');
      panelEl.hidden = true;
      document.body.appendChild(panelEl);
    }
    fabEl.addEventListener('click', toggle);
    panelEl.addEventListener('submit', handleSubmit);
    panelEl.addEventListener('click', handlePanelClick);
    panelEl.addEventListener('input', handlePanelInput);
    panelEl.addEventListener('keydown', handlePanelKeydown);
    panelEl.addEventListener('pointerdown', handlePanelPointerDown);
    panelEl.addEventListener('mousedown', handlePanelPointerDown);
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', handleDocKeydown);
    }
    lastScope = currentScope();
    initialized = true;
    observeOverlays();
    refresh();
    syncVisibility();
  }

  function formatRemainingShortBreak(ms) {
    const totalMin = Math.max(1, Math.ceil(ms / 60000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return h > 0 ? (h + 'j ' + m + 'm') : (m + 'm');
  }

  function renderRecoveryBanner() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('recovery-banner');
    if (!el) return;
    if (typeof flushExpiredShortBreak === 'function') flushExpiredShortBreak(Date.now());
    const rec = (typeof S !== 'undefined' && S && S.recovery) ? S.recovery : null;
    const tDay = todayStr();
    const rdActive = Boolean(rec && rec.restDays && rec.restDays[tDay] && rec.restDays[tDay].canceledAt == null);
    const nowMs = Date.now();
    const sb = rec && rec.shortBreak && Number(rec.shortBreak.endsAt) > nowMs ? rec.shortBreak : null;

    if (rcBannerTimer) {
      clearInterval(rcBannerTimer);
      rcBannerTimer = 0;
    }

    if (!rdActive && !sb) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }

    el.hidden = false;
    if (rdActive) {
      el.innerHTML = `<div class="rc-banner" role="status">
        <span class="rc-banner-lbl">${escapeHtml(t('rc_banner_rd'))}</span>
        <div class="rc-banner-acts">
          <button type="button" class="b s" data-rc-banner="open">${escapeHtml(t('rc_open_btn'))}</button>
        </div>
      </div>`;
    } else if (sb) {
      const rem = formatRemainingShortBreak(Number(sb.endsAt) - nowMs);
      el.innerHTML = `<div class="rc-banner" role="status">
        <span class="rc-banner-lbl">${escapeHtml(t('rc_banner_sb', rem))}</span>
        <div class="rc-banner-acts">
          <button type="button" class="b s" data-rc-banner="open">${escapeHtml(t('rc_open_btn'))}</button>
          <button type="button" class="b s" data-rc-banner="end-sb">${escapeHtml(t('rc_sb_end'))}</button>
        </div>
      </div>`;
      rcBannerTimer = setInterval(() => {
        renderRecoveryBanner();
      }, 60000);
    }

    if (!el._rcBound) {
      el._rcBound = true;
      el.addEventListener('click', ev => {
        const b = ev.target && ev.target.closest ? ev.target.closest('[data-rc-banner]') : null;
        if (!b) return;
        const a = b.getAttribute('data-rc-banner');
        if (a === 'open') openRecoveryCamp();
        else if (a === 'end-sb') {
          if (typeof endShortBreak === 'function') endShortBreak();
          renderRecoveryBanner();
          if (openState && panelView === 'recovery') renderPanelBody();
        }
      });
    }
  }

  function openRecoveryCamp() {
    rcNoteError = '';
    rcConfirmCancel = false;
    if (!initialized) init();
    panelView = 'recovery';
    openState = true;
    if (panelEl) panelEl.hidden = false;
    if (fabEl) fabEl.setAttribute('aria-expanded', 'true');
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.add('qt-open');
    }
    renderPanelBody();
  }

  global.renderRecoveryBanner = renderRecoveryBanner;
  global.openRecoveryCamp = openRecoveryCamp;
  global.QuickPet = {
    init,
    open,
    close,
    toggle,
    isOpen,
    syncVisibility,
    refresh
  };
})(typeof window !== 'undefined' ? window : globalThis);
