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
  let panelView = 'room'; // 'room' | 'menu' | 'task'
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

  function renderPanelBody() {
    if (!panelEl) return;
    const closeLbl = escapeHtml(t('qt_close'));
    const backLbl = escapeHtml(t('qt_back'));

    if (panelView === 'room') {
      const roomTitle = escapeHtml(t('qt_room_title'));
      const msgLbl = escapeHtml(t('qt_msg_btn'));
      const petHtml = (typeof Pet !== 'undefined' && Pet && typeof Pet.markup === 'function')
        ? Pet.markup()
        : getPetIconMarkup();
      const moodKey = (typeof Pet !== 'undefined' && Pet && typeof Pet.mood === 'function')
        ? Pet.mood(Date.now())
        : 'calm';
      const moodLbl = escapeHtml(t('qt_mood_' + moodKey));
      const curVar = (typeof S !== 'undefined' && S && S.prefs && S.prefs.petVariant) ? S.prefs.petVariant : 'light';
      const curBelt = (typeof S !== 'undefined' && S && S.prefs && S.prefs.petBelt) ? S.prefs.petBelt : 'default';
      const varMap = (typeof PET_VAR_CLR !== 'undefined' && PET_VAR_CLR) ? PET_VAR_CLR : null;
      const beltMap = (typeof PET_BELT_CLR !== 'undefined' && PET_BELT_CLR) ? PET_BELT_CLR : null;
      const varDots = varMap ? Object.keys(varMap).map(k => `<button type="button" class="qt-dot-btn${curVar === k ? ' on' : ''}" data-qt="set-variant" data-val="${escapeHtml(k)}" aria-label="${escapeHtml(t('qt_var_lbl'))} ${escapeHtml(k)}" aria-pressed="${curVar === k ? 'true' : 'false'}" style="background:${escapeHtml(varMap[k])}"></button>`).join('') : '';
      const beltDots = beltMap ? Object.keys(beltMap).map(k => `<button type="button" class="qt-dot-btn${curBelt === k ? ' on' : ''}" data-qt="set-belt" data-val="${escapeHtml(k)}" aria-label="${escapeHtml(t('qt_belt_lbl'))} ${escapeHtml(k)}" aria-pressed="${curBelt === k ? 'true' : 'false'}" style="background:${escapeHtml(beltMap[k])}"></button>`).join('') : '';
      const custHtml = (varDots || beltDots)
        ? `<div class="qt-cust">
            ${varDots ? `<div class="qt-cust-row"><span class="qt-cust-lbl">${escapeHtml(t('qt_var_lbl'))}</span><div class="qt-dots">${varDots}</div></div>` : ''}
            ${beltDots ? `<div class="qt-cust-row"><span class="qt-cust-lbl">${escapeHtml(t('qt_belt_lbl'))}</span><div class="qt-dots">${beltDots}</div></div>` : ''}
          </div>`
        : '';
      panelEl.setAttribute('aria-label', t('qt_room_title'));
      panelEl.innerHTML = `<div class="qt-head">
          <h2 class="qt-title">${roomTitle}</h2>
          <button type="button" class="b s qt-close" data-qt="close" aria-label="${closeLbl}">${closeLbl}</button>
        </div>
        <div class="qt-room">
          <p class="qt-mood" aria-live="polite">${moodLbl}</p>
          <div class="qt-room-pet" data-qt="poke-pet">${petHtml}</div>
          ${custHtml}
          <div class="qt-room-actions">
            <button type="button" class="b s qt-msg-btn" data-qt="open-menu" aria-label="${msgLbl}" title="${msgLbl}">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </button>
          </div>
        </div>`;
      if (typeof Pet !== 'undefined' && Pet && typeof Pet.bind === 'function') {
        Pet.bind(panelEl);
      }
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
    if (act === 'set-variant') {
      const val = btn.getAttribute('data-val');
      if (val && typeof S !== 'undefined' && S && S.prefs) S.prefs.petVariant = val;
      if (typeof Pet !== 'undefined' && Pet && typeof Pet.setVariant === 'function') Pet.setVariant(val);
      if (typeof save === 'function') save();
      else if (typeof saveSoon === 'function') saveSoon();
      updateFabContent();
      renderPanelBody();
      return;
    }
    if (act === 'set-belt') {
      const val = btn.getAttribute('data-val');
      if (val && typeof S !== 'undefined' && S && S.prefs) S.prefs.petBelt = val;
      if (typeof Pet !== 'undefined' && Pet && typeof Pet.setBelt === 'function') Pet.setBelt(val);
      if (typeof save === 'function') save();
      else if (typeof saveSoon === 'function') saveSoon();
      updateFabContent();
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
