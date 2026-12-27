// @tugas: Tampilan pengaturan preferensi, aturan GM, tema warna, data cadangan, dan dialog refleksi
// Merender kartu akun, sinkronisasi, harga Google Calendar Sync, status Google Calendar, dan kontrol notifikasi lokal perangkat.
function vAccountSettings(){
  const account=S.account||DEFAULT_ACCOUNT,connected=!!S.ownerUid,identity=account.displayName||account.email||account.uid||'';
  const q=typeof premiumQuoteInfo==='function'?premiumQuoteInfo():(()=>{
    const lp=WeeklyWS.lifetimePrice(account.bestWeeklyWs);
    return{basePrice:lp.basePrice.toFixed(2),discountPct:lp.discountPct,price:lp.price.toFixed(2),bestWeeklyWs:account.bestWeeklyWs||0};
  })();
  const lastSync=account.lastSyncAt
    ?new Date(account.lastSyncAt).toLocaleString(loc(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
  const syncError=typeof AccountManager.getSyncError==='function'?AccountManager.getSyncError():'';
  const reloginRequired=connected&&/(?:AUTH_SESSION_MISSING|HTTP\s+(?:401|403)\b)/i.test(syncError);
  const calendar=account.isPremium
    ?account.gcalReconnectRequired
      ?`<div class="bar2"><button type="button" class="b s p" data-a="gcal-connect">${tx('acc_calendar_reconnect_btn')}</button><button type="button" class="b s b-danger-ghost" data-a="gcal-disconnect">${tx('acc_calendar_disconnect')}</button></div><p class="note" role="alert">${tx('acc_calendar_reconnect')}</p>`
      :account.gcalConnected
        ?`<button type="button" class="b s b-danger-ghost" data-a="gcal-disconnect">${tx('acc_calendar_disconnect')}</button><p class="note" style="color:var(--pri);font-weight:700">${account.gcalEmail?tx('acc_calendar_connected_email',esc(account.gcalEmail)):tx('acc_calendar_connected')}</p>`
        :`<button type="button" class="b s" data-a="gcal-connect">${tx('acc_calendar_connect')}</button><p class="note">${tx('acc_calendar_ready')}</p>`
    :`<p class="note">${tx('acc_calendar_locked')}</p>`;
  const premiumActions=account.isPremium
    ?`<p class="note" style="color:var(--pri);font-weight:700">${tx('acc_premium_active')}</p>`
    :connected
      ?`<div class="bar2"><button type="button" class="b p" data-a="buy-premium">${tx('acc_buy_premium',q.price)}</button><button type="button" class="b" data-a="check-premium">${tx('acc_check_premium')}</button></div>`
      :`<p class="note">${tx('acc_premium_login_req')}</p>`;
  const webPush=`<b style="display:block;margin-top:12px;margin-bottom:8px">${tx('acc_push_title')}</b>
      <div class="bar2">
        <button type="button" class="b s p" data-a="push-enable">${tx('acc_push_enable')}</button>
        <button type="button" class="b s" data-a="push-test">${tx('acc_push_test')}</button>
      </div>`;
  const accountCard=`<div class="c set-card"><b>${tx('acc_head')}</b>
      <div class="c nest"><p class="note">${connected?tx('acc_connected',esc(identity)):tx('acc_guest')}</p>
      <p class="note">${tx('acc_last_sync',lastSync)}</p>
      <div class="kv-row"><span>${S.lang==='en'?'Cloud Sync':'Status Sinkron Cloud'}</span><b>${connected?(S.lang==='en'?'Free · Active':'Gratis · Aktif'):(S.lang==='en'?'Free · Sign in to sync':'Gratis · Login untuk sinkron')}</b></div>
      <div class="kv-row"><span>${S.lang==='en'?'Skins & Cosmetics':'Koleksi Skin & Kosmetik'}</span><b>${Array.isArray(S.entitlementsCache?.ownedSkins)?S.entitlementsCache.ownedSkins.length:0} ${S.lang==='en'?'owned':'dimiliki'} · ${tx('skin_sync_badge')}</b></div>
      <div class="kv-row"><span>${tx('gcal_optional_lbl')}</span><b>${(account.isPremium||S.entitlementsCache?.gcalSync)?(S.lang==='en'?'Unlocked':'Aktif'):(S.lang==='en'?'Optional add-on':'Opsional')}</b></div></div>
      ${syncError?`<p class="note" role="alert">${tx(reloginRequired?'acc_sync_relogin':'acc_sync_failed')}</p><details class="info-fold"><summary>${S.lang==='en'?'Technical details':'Detail teknis'}</summary><div class="info-fold-body"><p class="note">${tx('acc_sync_error_label',esc(syncError))}</p></div></details>`:''}
      <div class="bar2">
        <button type="button" class="b p set-acc-login" data-a="account-login" ${connected&&!reloginRequired?'disabled':''}>${tx(reloginRequired?'acc_relogin_google':'acc_google')}</button>
        <button type="button" class="b" data-a="account-sync" ${connected?'':'disabled'}>${tx('acc_sync')}</button>
        <button type="button" class="b b-danger-ghost" data-a="account-logout" ${connected?'':'disabled'}>${tx('acc_logout')}</button>
      </div>
    </div>`;
  const premiumCard=`<section class="c set-card" id="acc-premium-card"><b>${tx('acc_premium_title')}</b>
      <div class="c nest"><p class="note">${tx('acc_base_price',q.basePrice)}</p>
      <p class="note">${tx('acc_ws_record',account.bestWeeklyWs||0)}</p>
      <p class="note">${tx('acc_discount',q.discountPct)}</p>
      <p class="note">${tx('acc_price',q.price)}</p></div>
      ${premiumActions}
    </section>`;
  const calendarCard=`<section class="c set-card"><b>${tx('acc_calendar')} <button type="button" class="b s" data-a="tutq" data-k="calendar" aria-label="?">?</button></b>${calendar}${webPush}
    </section>`;
  return account.isPremium?premiumCard+calendarCard+accountCard:accountCard+premiumCard+calendarCard}
// Merender sub-tab Kontak berisi tautan kirim saran/masukan dan daftar tautan media sosial BTLB.
function vContactSettings(){
  const socialLinks=[
    ['ct_soc_ig','https://instagram.com/brotowalistudio'],
    ['ct_soc_x','https://x.com/brotowalistudio'],
    ['ct_soc_tt','https://tiktok.com/@brotowalistudio'],
    ['ct_soc_em','mailto:btlb.support@gmail.com']
  ];
  return`<div class="c set-card"><b>${tx('ct_fb_t')}</b>
      <p class="note">${tx('ct_fb_d')}</p>
      <a class="b p" style="display:inline-flex;align-items:center;min-height:44px;border-radius:var(--r-pill);text-decoration:none" href="mailto:btlb.support@gmail.com?subject=BTLB%20Feedback" target="_blank" rel="noopener">${tx('ct_fb_btn')}</a>
    </div>
    <div class="c set-card"><b style="display:block;margin-bottom:8px">${tx('ct_soc_t')}</b>
      <div class="set-pills">${socialLinks.map(([key,url])=>`<a class="b s" style="text-decoration:none" href="${url}" target="_blank" rel="noopener">${tx(key)}</a>`).join('')}</div>
    </div>`}
const SET_TABS=[['pref','set_pref'],['akun','set_acc'],['tema','set_th'],['data','set_data'],['bantuan','set_help'],['kontak','set_contact']]; // daftar 6 sub-tab Pengaturan (sinkron dengan bottom sheet stm)
const PET_VAR_CLR={light:'#F3E9DC',dark:'#4A4039',pink:'#E8B7C2'}; // warna titik pratinjau varian Pet
const PET_BELT_CLR={default:'#6B7A69',cream:'#E8DEC8',dark:'#3A3430',pink:'#D98FA2',blue:'#5A7FA3',green:'#4F8A64',gold:'#C99A3B',purple:'#7C629C'}; // warna titik pratinjau sabuk Pet
// Merender halaman Pengaturan sesuai sub-tab aktif termasuk kontrol warna tema
function vSettings(){
  if(setTab==='gm')setTab='pref';
  const curTab=SET_TABS.find(([k])=>k===setTab)||SET_TABS[0];
  const sub=`<aside class="set-menu"><button type="button" class="b picker-btn set-toggle" data-a="stm" aria-haspopup="dialog"><span class="picker-btn-l"><span>${tx(curTab[1])}</span>${bkDue()?'<i class="bkd" aria-hidden="true"></i>':''}</span><svg class="picker-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="set-list" role="tablist">${SET_TABS.map(([k,t])=>`<button type="button" role="tab" class="jc ${setTab===k?'on':''}" data-a="st" data-k="${k}" aria-selected="${setTab===k}"><span>${tx(t)}</span>${k==='data'&&bkDue()?'<i class="bkd" aria-hidden="true"></i>':''}</button>`).join('')}</div></aside>`;
  let body='';
  if(setTab==='pref'){
    const pm=S.prefs.petMode||'full', pv=['dark','pink'].includes(S.prefs.petVariant)?S.prefs.petVariant:'light', pb=S.prefs.petBelt||'default';
    body=`<section class="c set-card"><b style="display:block;margin-bottom:8px">${tx('pf_lang')}</b>
      <div class="set-pills">${[['id','Bahasa Indonesia'],['en','English']].map(([k,n])=>`<button type="button" class="b s ${S.lang===k?'on':''}" data-a="lang" data-k="${k}" aria-pressed="${S.lang===k}">${n}</button>`).join('')}</div></section>
      <section class="c set-card"><b>${tx('pf_pet_head')}</b>
      <label>${tx('pf_petm')}</label>
      <div class="set-pills">${[['full','pf_pm_full'],['micro','pf_pm_micro'],['static','pf_pm_static']].map(([k,t])=>`<button type="button" class="b s ${pm===k?'on':''}" data-a="petm" data-k="${k}" aria-pressed="${pm===k}">${tx(t)}</button>`).join('')}</div>
      <div id="pf-petvar-row"${pm==='off'?' hidden':''}>
        <label>${tx('pf_petv')}</label>
        <div class="set-pills" role="group" aria-label="${esc(tx('pf_petv'))}">${[['light','pf_pv_light'],['dark','pf_pv_dark'],['pink','pf_pv_pink']].map(([k,t])=>`<button type="button" class="b s ${pv===k?'on':''}" data-a="petv" data-k="${k}" data-pet-var="${k}" aria-pressed="${pv===k}"><i class="pet-dot" style="background:${PET_VAR_CLR[k]}" aria-hidden="true"></i>${tx(t)}</button>`).join('')}</div>
        <label>${tx('pf_petb')}</label>
        <div class="set-pills" role="group" aria-label="${esc(tx('pf_petb'))}">${[['default','pf_pb_default'],['cream','pf_pb_cream'],['dark','pf_pb_dark'],['pink','pf_pb_pink'],['blue','pf_pb_blue'],['green','pf_pb_green'],['gold','pf_pb_gold'],['purple','pf_pb_purple']].map(([k,t])=>`<button type="button" class="b s ${pb===k?'on':''}" data-a="petb" data-k="${k}" aria-pressed="${pb===k}"><i class="pet-dot" style="background:${PET_BELT_CLR[k]}" aria-hidden="true"></i>${tx(t)}</button>`).join('')}</div>
      </div></section>`;
  } else if(setTab==='bantuan'){
    const isNative=typeof Capacitor!=='undefined'&&typeof Capacitor.isNativePlatform==='function'&&Capacitor.isNativePlatform();
    const notifCard=`<div class="c nest set-card">${isNative?`<p class="note" style="margin:0">${tx('apk_battery_hint')}</p>`:`<p class="note" style="margin:0 0 8px">${tx('web_notif_note')}</p><button type="button" class="b s" data-a="opencal" style="min-height:44px">${tx('home_open_cal')} ›</button>`}</div>`;
    const ul=(ks,st='margin:6px 0 0;padding-left:18px')=>`<ul style="${st}">${ks.map(k=>`<li style="margin:4px 0">${esc(tx(k))}</li>`).join('')}</ul>`;
    const exTree=[
      ['fg_ex_m1',[['fg_ex_e11',['fg_ex_e11_1','fg_ex_e11_2','fg_ex_e11_3']],['fg_ex_e12',['fg_ex_e12_1','fg_ex_e12_2','fg_ex_e12_3']]]],
      ['fg_ex_m2',[['fg_ex_e21',['fg_ex_e21_1','fg_ex_e21_2','fg_ex_e21_3']],['fg_ex_e22',['fg_ex_e22_1','fg_ex_e22_2','fg_ex_e22_3']]]],
      ['fg_ex_m3',[['fg_ex_e31',['fg_ex_e31_1','fg_ex_e31_2']],['fg_ex_e32',['fg_ex_e32_1','fg_ex_e32_2']]]]
    ].map(([mk,es])=>`<div style="margin-top:8px"><b>${esc(tx(mk))}</b>${es.map(([ek,ms])=>`<div style="margin:4px 0 0 12px">${esc(tx(ek))}${ul(ms,'margin:2px 0 0;padding-left:18px')}</div>`).join('')}</div>`).join('');
    const fullGuideCard=`<section class="c set-card"><details class="info-fold" id="help-full-guide"><summary><b>${esc(tx('fg_head'))}</b></summary><div class="info-fold-body"><p class="note" style="margin:0 0 8px">${esc(tx('fg_intro'))}</p>
      <details class="info-fold"><summary>${esc(tx('fg_s1_t'))}</summary><div class="info-fold-body">${ul(['fg_s1_daily','fg_s1_solo','fg_s1_boss','fg_s1_labos','fg_s1_relik'])}</div></details>
      <details class="info-fold"><summary>${esc(tx('fg_s2_t'))}</summary><div class="info-fold-body">${['fg_s2_p1','fg_s2_p2','fg_s2_p3','fg_s2_p4'].map(k=>`<p class="note" style="margin:6px 0 0">${esc(tx(k))}</p>`).join('')}</div></details>
      <details class="info-fold"><summary>${esc(tx('fg_s3_t'))}</summary><div class="info-fold-body"><p class="note" style="margin:4px 0"><b>${esc(tx('fg_ex_labos'))}</b></p><p class="note" style="margin:4px 0"><b>${esc(tx('fg_ex_relik'))}</b></p><p class="note" style="margin:8px 0 4px"><b>${esc(tx('fg_ex_bos'))}</b></p>${exTree}<p class="note" style="margin:10px 0 4px"><b>${esc(tx('fg_ex_extra'))}</b></p><div style="margin-top:4px"><b>${esc(tx('fg_ex_solo_t'))}</b>${ul(['fg_ex_solo_1','fg_ex_solo_2'],'margin:2px 0 0;padding-left:18px')}</div><div style="margin-top:6px"><b>${esc(tx('fg_ex_day_t'))}</b>${ul(['fg_ex_day_1','fg_ex_day_2','fg_ex_day_3'],'margin:2px 0 0;padding-left:18px')}</div></div></details>
      <details class="info-fold"><summary>${esc(tx('fg_s4_t'))}</summary><div class="info-fold-body">${ul(['fg_day_1','fg_day_2','fg_day_3','fg_day_4'])}</div></details>
    </div></details></section>`;
    body=`<section class="c set-card"><b style="display:block;margin-bottom:8px">${tx('tut_reset_lbl')}</b><button type="button" class="b s" style="min-height:44px;border-radius:var(--r-pill)" data-a="tut-reset">${tx('tut_reset_btn')}</button></section>
      ${notifCard}
      ${fullGuideCard}
      <section class="c set-card"><b style="display:block;margin-bottom:8px">${tx('qg_head')}</b>
        ${[['qg_g1',['home','hierarchy','quest','coin','monster','daily','link']],['qg_g2',['shop','shop_manage','shop_infl','kurs_advice','bonus_wait','lock_edit']],['qg_g3',['labos','relik','perjalanan','notes','story','profil','calendar','backup']]].map(([gk,ids])=>`<details class="info-fold"><summary>${tx(gk)}</summary><div class="info-fold-body"><div class="set-pills">${ids.map(id=>`<button type="button" class="b s" data-a="tutq" data-k="${id}"${id==='labos'||id==='relik'?' data-nogate="1"':''}>${tx('qg_'+id)}</button>`).join('')}</div></div></details>`).join('')}
      </section>`;
  } else if(setTab==='akun'){
    body=vAccountSettings();
  } else if(setTab==='kontak'){
    body=vContactSettings();
  } else if(setTab==='tema'){
    const{bg,pri}=S.theme, def=DEF().theme, fn=S.prefs.font||'default', sw=(a,cur,t)=>a.map(([c,n])=>`<button type="button" class="sw ${cur.toLowerCase()===c.toLowerCase()?'sel':''}" data-a="${t}" data-c="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join('');
    body=`<section class="c set-card"><b>${tx('th_color_head')}</b>
      <b style="display:block;margin-top:10px">${tx('th_bg')}</b><div class="sws">${sw(BGS,bg,'bg')}<span class="theme-custom"><input type="color" id="bgc" data-theme-color="bg" value="${bg}" aria-label="${tx('th_own')}"><input type="text" class="theme-hex" id="bghex" data-theme-color="bg" inputmode="text" maxlength="7" placeholder="#RRGGBB" value="${bg}" aria-label="${tx('th_hex')}"></span></div>
      <b style="display:block;margin-top:16px">${tx('th_ac')}</b><small>${tx('th_acn')}</small>
      <div class="sws">${sw(PRIS,pri,'pri')}<span class="theme-custom"><input type="color" id="pric" data-theme-color="pri" value="${pri}" aria-label="${tx('th_own')}"><input type="text" class="theme-hex" id="prihex" data-theme-color="pri" inputmode="text" maxlength="7" placeholder="#RRGGBB" value="${pri}" aria-label="${tx('th_hex')}"></span></div>
      <button type="button" class="b s" style="margin-top:14px;min-height:44px;border-radius:var(--r-pill)" data-a="th0" ${bg===def.bg&&pri===def.pri?'disabled':''}>${tx('th_reset')}</button></section>
      <section class="c set-card"><b style="display:block;margin-bottom:8px">${tx('th_font')}</b>
      <div class="set-pills" role="group" aria-label="${esc(tx('th_font'))}">${[['default','th_f_default'],['nunito','th_f_nunito'],['quicksand','th_f_quicksand'],['jakarta','th_f_jakarta'],['lora','th_f_lora']].map(([k,t])=>`<button type="button" class="b s ${fn===k?'on':''}" data-a="setfont" data-k="${k}" aria-pressed="${fn===k}">${tx(t)}${k==='default'?` <span class="bdg">${tx('th_default_bdg')}</span>`:''}</button>`).join('')}</div></section>`;
  } else {
    const bk=bkDue()?`<div class="c set-bk-rem" role="status">${tx('d_rem',bkAge())}</div>`:'';
    body=`<div class="c set-card"><b style="display:block;margin-bottom:8px">${tx('d_t')} <button type="button" class="b s" data-a="tutq" data-k="backup" aria-label="?">?</button></b>${bk}<small id="data-size" role="status" style="display:block;margin-bottom:10px">${tx('d_sz_loading')}</small>
      <div class="set-data-acts"><button type="button" class="b p" data-a="exp">${tx('d_exp')}</button><button type="button" class="b" data-a="imp">${tx('d_imp')}</button><button type="button" class="b" data-a="cpj">${tx('d_cj')}</button></div>
      <details class="info-fold" style="margin-top:10px"><summary>${tx('d_pj')}</summary><div class="info-fold-body"><textarea id="pj" rows="3" placeholder="${esc(tx('d_pjh'))}"></textarea><div class="acts"><button type="button" class="b s" data-a="pji">${tx('d_pjb')}</button></div></div></details></div>
      <div class="c nest set-card"><b>${tx('sync_info_title')}</b><p class="note" style="margin:6px 0 0">${tx('sync_info_body')}</p></div>
      <div class="c set-card set-danger-card"><b>${tx('d_z')}</b><p class="note">${tx('d_zn')}</p><button type="button" class="b b-danger-outline" data-a="zero">${tx('d_zb')}</button></div>`;
  }
  return `<div class="set-split">${sub}<section class="set-pane" role="tabpanel">${body}</section></div>`;
}

/* ===== 11b. TEMA WARNA: ubah satu warna latar dan satu warna aksen, warna lain dihitung otomatis ===== */
const BGS=[['#F6F0EA',tx('bg0')],['#FAF8F5',tx('bg1')],['#EEF4F0',tx('bg2')],['#EEF2F6',tx('bg3')],['#F3EFF7',tx('bg4')],['#1F1C1A',tx('bg5')]];
const PRIS=[['#3F7A5C',tx('ac0')],['#3C6E8C',tx('ac1')],['#2E7D78',tx('ac2')],['#B87624',tx('ac3')],['#6B5B95',tx('ac4')],['#9E4A63',tx('ac5')]];
const rgb=h=>{let s=String(h||'').trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(s))s=s.split('').map(c=>c+c).join('');if(!/^[0-9a-f]{6}$/i.test(s))s='3F7A5C';return[0,2,4].map(i=>parseInt(s.slice(i,i+2),16))};
const hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return hex(A.map((v,i)=>v+(B[i]-v)*t))}; // campur warna a ke b sebesar t
const lum=h=>{const[r,g,b]=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
// Menerapkan warna tema ke variabel CSS dan warna bilah browser dari state aktif.
function applyTheme(){
  const{bg,pri}=S.theme, dark=lum(bg)<.22, r=document.documentElement.style, s=(k,v)=>r.setProperty(k,v);
  document.body.dataset.themePack=S.theme.pack||'default';
  r.colorScheme=dark?'dark':'light';
  s('--bg',bg);s('--pri',pri);
  const ink=dark?'#F2ECE6':'#2F2622';
  const card=dark?mix(bg,'#ffffff',.08):mix(bg,'#ffffff',.82);
  s('--surface-sunk',dark?mix(bg,'#ffffff',.055):mix(bg,'#000000',.045));
  s('--pri-hover',mix(pri,dark?'#ffffff':'#000000',.10));
  s('--pri-ink',dark?mix(pri,'#ffffff',.48):mix(pri,'#000000',.18));
  s('--card',card);
  s('--card-2',dark?mix(bg,'#ffffff',.12):'#ffffff');
  s('--line',dark?mix(bg,'#ffffff',.20):mix(bg,ink,.12));
  s('--line-soft',dark?mix(bg,'#ffffff',.13):mix(bg,ink,.08));
  s('--track',dark?mix(card,'#ffffff',.14):mix(card,ink,.12));
  s('--btn-dis-bg',dark?mix(card,'#ffffff',.08):mix(card,ink,.07));
  s('--btn-dis-ink',dark?mix(card,'#F2ECE6',.64):mix(card,ink,.62));
  s('--pet-glow',`radial-gradient(circle at 50% 62%,rgba(${rgb(pri).join(',')},${dark?.16:.11}) 0%,rgba(228,169,60,${dark?.09:.07}) 48%,var(--card) 82%)`);
  s('--backdrop',dark?'rgba(0,0,0,.55)':'rgba(47,38,34,.28)');
  s('--field',dark?mix(bg,'#ffffff',.09):'#ffffff');
  s('--ink',ink);
  s('--mut',dark?'#B8AEA6':'#60534B');
  s('--onpri',lum(pri)>.21?'#241F1C':'#ffffff');
  s('--sage',mix(pri,dark?'#ffffff':'#2d5a42',dark?.22:.12));
  s('--t-bg',dark?mix(bg,'#ffffff',.14):mix(bg,'#000000',.08));
  s('--t-ink',dark?'#DFD7CF':mix(bg,'#000000',.72));
  s('--bos-bg',mix(bg,pri,dark?.32:.2));
  s('--bos-ink',mix(pri,dark?'#ffffff':'#000000',dark?.55:.32));
  s('--mini-bg',mix(bg,'#E4A93C',dark?.26:.22));
  s('--mini-ink',dark?'#F3D28A':'#6E4B0C');
  s('--daily-bg',mix(bg,'#7B6FA8',dark?.3:.18));
  s('--daily-ink',dark?'#CFC7EE':'#463E6E');
  s('--elite-bg',mix(bg,'#3C6E8C',dark?.3:.18));
  s('--elite-ink',dark?'#B8D9EE':'#284A61');
  s('--monster-bg',mix(bg,'#8D796C',dark?.28:.15));
  s('--monster-ink',dark?'#DFD2C8':'#54463D');
  s('--sel-bg',mix(bg,'#4D8B62',dark?.3:.18));
  s('--sel-ink',dark?'#B9E3C6':'#285237');
  s('--ev-bg',mix(bg,'#2F6F9E',dark?.28:.14));
  s('--ev-ink',dark?'#A8D0EE':'#1F557D');
  s('--dl-bg',mix(bg,'#C87D24',dark?.28:.16));
  s('--dl-ink',dark?'#F2C583':'#8E5210');
  s('--ov-bg',mix(bg,'#C93B36',dark?.3:.15));
  s('--ov-ink',dark?'#F7A9A6':'#9B221E');
  s('--prem-bg',mix(bg,'#B88632',dark?.28:.16));
  s('--prem-ink',dark?'#ECD196':'#7A5318');
  s('--pri-soft',mix(bg,pri,dark?.22:.11));
  s('--chip-bg',mix(bg,pri,dark?.22:.11));
  s('--hc-act',mix(bg,pri,dark?.18:.08));
  s('--glass',`rgba(${rgb(bg).join(',')},${dark?.8:.78})`);
  s('--nav-bg',`rgba(${rgb(dark?mix(bg,'#ffffff',.09):'#ffffff').join(',')},${dark?.88:.9})`);
  s('--ring',`rgba(${rgb(pri).join(',')},${dark?.32:.22})`);
  s('--shadow-sm',dark?'0 1px 3px rgba(0,0,0,.28)':'0 1px 3px rgba(59,49,44,.05),0 4px 12px -4px rgba(59,49,44,.05)');
  s('--shadow-md',dark?'0 8px 24px -8px rgba(0,0,0,.50)':'0 8px 24px -12px rgba(59,49,44,.10),0 2px 6px rgba(59,49,44,.04)');
  s('--shadow-lg',dark?'0 18px 44px -12px rgba(0,0,0,.62)':'0 16px 40px -16px rgba(59,49,44,.14),0 4px 12px rgba(59,49,44,.05)');
  s('--shadow-pri',`0 6px 16px -6px rgba(${rgb(pri).join(',')},${dark?'.42':'.28'})`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',bg);
}

/* ===== 12. DIALOG: refleksi selesai & konfirmasi (seluruh form lain kini layar penuh di bagian 8 & 10) ===== */
// Menampilkan dialog refleksi beruntun untuk quest tuntas dan mencairkan bonus tertunda
function askNext(){
  if(!ask.length){
    if(typeof confirmQ==='undefined'||!confirmQ.length)return;
    const cq=Q(confirmQ[0]);
    if(!cq||cq.status==='selesai'||cq.tundaSelesai||!siapKonfirmasiSelesai(cq)){confirmQ.shift();askNext();return}
    const d=$('#dlg');
    d.innerHTML=`<form id="qcf" autocomplete="off"><h2>${tx('qc_t')}</h2><p class="note">${esc(tx('qc_msg',TP[cq.type],cq.title))}</p><div class="acts"><button type="button" class="b" id="qcno">${tx('qc_no')}</button><button class="b p">${tx('qc_yes')}</button></div></form>`;
    const tunda=()=>{d.oncancel=null;tundaKonfirmasiSelesai(cq.id);closeD();save();render();askNext()};
    d.oncancel=e=>{e.preventDefault();tunda()};
    $('#qcno').onclick=tunda;
    $('#qcf').onsubmit=e=>{e.preventDefault();d.oncancel=null;konfirmasiSelesai(cq.id);closeD();save();render();askNext()};
    showD();
    return;
  }
  const q=Q(ask[0]);
  if(!q||!(q.done===true||q.doneAt>0||q.status==='selesai')){ask.shift();askNext();return}
  const bos=q.type==='bos';
  const bns=(q.type==='mini'||q.type==='bos')&&(q.bonusState==='pending'||q.bonusStatus==='menunggu');
  const bonusAmt=Number.isFinite(q.bonus)?q.bonus:(Number(q.bonusAmount)||0);
  $('#dlg').innerHTML=`<form id="rf" autocomplete="off"><h2>${tx(bos?'r_bt':'r_mt')}</h2>
    <p class="note">${tx('r_msg',TP[q.type],q.title,bns?tx('r_bonus',bonusAmt):tx(bos?'r_qb':'r_qm'))}</p>
    <textarea id="rtxt" rows="3" maxlength="500" ${bns?'required':''} placeholder="${esc(tx(bos?'r_qb':'r_qm'))}">${esc(q.reflection||'')}</textarea>
    <div class="acts">${bns?'':`<button type="button" class="b" data-a="skip">${tx('skip')}</button>`}<button class="b p">${tx('save')}</button></div></form>`;
  $('#dlg').oncancel=e=>{if(bns)e.preventDefault();else{$('#dlg').oncancel=null;ask.shift();closeD();askNext()}};
  showD();
  $('#rf').onsubmit=e=>{
    e.preventDefault();
    const v=$('#rtxt').value.replace(/\s+/g,' ').trim().slice(0,500);
    if(bns&&!v){toast(tx('r_need'));$('#rtxt')?.focus();return}
    if(v)q.reflection=v;else delete q.reflection;
    if(bns){if(!q.bonusState)q.bonusState='pending';if(!Number.isFinite(q.bonus))q.bonus=bonusAmt;payBonus(q)}
    $('#dlg').oncancel=null;
    ask.shift();closeD();save();render();askNext();
  };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){flushSave();Pet.stop()}else if(storageReady&&!fs&&(tab==='home'||$('#pomo-ov:not([hidden])')))Pet.start()});
window.addEventListener('pagehide',flushSave);

/* ===== 13. EVENT TERPUSAT (satu listener per jenis aksi; ringkas dan mudah diikuti) ===== */
