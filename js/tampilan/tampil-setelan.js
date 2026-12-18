// @tugas: Tampilan pengaturan preferensi, aturan GM, tema warna, data cadangan, dan dialog refleksi
// Merender kartu akun, sinkronisasi, harga Lifetime Premium, dan status kesiapan Google Calendar.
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
      ?`<div class="bar2"><button type="button" class="b s p" data-a="gcal-connect">${tx('acc_calendar_reconnect_btn')}</button><button type="button" class="b s" data-a="gcal-disconnect">${tx('acc_calendar_disconnect')}</button></div><p class="note" role="alert">${tx('acc_calendar_reconnect')}</p>`
      :account.gcalConnected
        ?`<button type="button" class="b s" data-a="gcal-disconnect">${tx('acc_calendar_disconnect')}</button><p class="note" style="color:var(--pri);font-weight:700">${account.gcalEmail?tx('acc_calendar_connected_email',esc(account.gcalEmail)):tx('acc_calendar_connected')}</p>`
        :`<button type="button" class="b s" data-a="gcal-connect">${tx('acc_calendar_connect')}</button><p class="note">${tx('acc_calendar_ready')}</p>`
    :`<p class="note">${tx('acc_calendar_locked')}</p>`;
  const premiumActions=account.isPremium
    ?`<p class="note" style="color:var(--pri);font-weight:700">${tx('acc_premium_active')}</p>`
    :connected
      ?`<div class="bar2"><button type="button" class="b p" data-a="buy-premium">${tx('acc_buy_premium',q.price)}</button><button type="button" class="b" data-a="check-premium">${tx('acc_check_premium')}</button></div>`
      :`<p class="note">${tx('acc_premium_login_req')}</p>`;
  const webPush=account.isPremium
    ?`<b style="display:block;margin-top:12px">${tx('acc_push_title')}</b>
      <p class="note">${tx('acc_push_desc')}</p>
      <div class="bar2">
        <button type="button" class="b s p" data-a="push-enable">${tx('acc_push_enable')}</button>
        <button type="button" class="b s" data-a="push-test">${tx('acc_push_test')}</button>
      </div>`
    :'';
  const accountCard=`<div class="c"><b>${tx('acc_head')}</b>
      <p class="note">${connected?tx('acc_connected',esc(identity)):tx('acc_guest')}</p>
      <p class="note">${tx('acc_last_sync',lastSync)}</p>
      ${syncError?`<p class="note" role="alert">${tx('acc_sync_error_label',esc(syncError))}</p>`:''}
      <div class="bar2">
        <button type="button" class="b p" data-a="account-login" ${connected&&!reloginRequired?'disabled':''}>${tx(reloginRequired?'acc_relogin_google':'acc_google')}</button>
        <button type="button" class="b" data-a="account-sync" ${connected?'':'disabled'}>${tx('acc_sync')}</button>
        <button type="button" class="b" data-a="account-logout" ${connected?'':'disabled'}>${tx('acc_logout')}</button>
      </div>
    </div>`;
  const premiumCard=`<div class="c" id="acc-premium-card"><b>${tx('acc_premium_title')}</b>
      <p class="note">${tx('acc_base_price',q.basePrice)}</p>
      <p class="note">${tx('acc_ws_record',account.bestWeeklyWs||0)}</p>
      <p class="note">${tx('acc_discount',q.discountPct)}</p>
      <p class="note">${tx('acc_price',q.price)}</p>
      ${premiumActions}
      <b>${tx('acc_calendar')}</b>${calendar}${webPush}
    </div>`;
  return account.isPremium?premiumCard+accountCard:accountCard+premiumCard}
// Merender sub-tab Kontak berisi tautan kirim saran/masukan dan daftar tautan media sosial BTLB.
function vContactSettings(){
  const socialLinks=[
    ['ct_soc_ig','https://instagram.com/brotowalistudio'],
    ['ct_soc_x','https://x.com/brotowalistudio'],
    ['ct_soc_tt','https://tiktok.com/@brotowalistudio'],
    ['ct_soc_em','mailto:btlb.support@gmail.com']
  ];
  return`<div class="c"><b>${tx('ct_fb_t')}</b>
      <p class="note">${tx('ct_fb_d')}</p>
      <a class="b p" style="display:inline-block;text-decoration:none" href="mailto:btlb.support@gmail.com?subject=BTLB%20Feedback" target="_blank" rel="noopener">${tx('ct_fb_btn')}</a>
    </div>
    <div class="c"><b>${tx('ct_soc_t')}</b>
      <p class="note">${tx('ct_soc_d')}</p>
      <div class="bar2">${socialLinks.map(([key,url])=>`<a class="b s" style="text-decoration:none" href="${url}" target="_blank" rel="noopener">${tx(key)}</a>`).join('')}</div>
    </div>`}
// Merender halaman Pengaturan sesuai sub-tab aktif termasuk kontrol warna tema
function vSettings(){
  const sub=`<div class="bar2">${[['pref','set_pref'],['akun','set_acc'],['gm','set_gm'],['tema','set_th'],['data','set_data'],['kontak','set_contact']].map(([k,t])=>`<button type="button" class="b s ${setTab===k?'on':''}" data-a="st" data-k="${k}">${tx(t)}${k==='data'&&bkDue()?'<i class="bkd" aria-hidden="true"></i>':''}</button>`).join('')}</div>`;
  if(setTab==='pref'){
    const pm=S.prefs.petMode||'full', pv=['dark','pink'].includes(S.prefs.petVariant)?S.prefs.petVariant:'light', pb=S.prefs.petBelt||'default';
    return sub+`<div class="c"><b>${tx('pf_head')}</b>
      <label>${tx('pf_lang')}</label><small>${tx('pf_langs')}</small>
      <div class="bar2">${[['id','Bahasa Indonesia'],['en','English']].map(([k,n])=>`<button type="button" class="b s ${S.lang===k?'on':''}" data-a="lang" data-k="${k}" aria-pressed="${S.lang===k}">${n}</button>`).join('')}</div>
      <label>${tx('pf_petm')}</label><small>${tx('pf_petmd')}</small>
      <div class="bar2">${[['full','pf_pm_full'],['micro','pf_pm_micro'],['static','pf_pm_static']].map(([k,t])=>`<button type="button" class="b s ${pm===k?'on':''}" data-a="petm" data-k="${k}" aria-pressed="${pm===k}">${tx(t)}</button>`).join('')}</div>
      <div id="pf-petvar-row"${pm==='off'?' hidden':''}>
        <label>${tx('pf_petv')}</label><small>${tx('pf_petvd')}</small>
        <div class="bar2" role="group" aria-label="${esc(tx('pf_petv'))}">${[['light','pf_pv_light'],['dark','pf_pv_dark'],['pink','pf_pv_pink']].map(([k,t])=>`<button type="button" class="b s ${pv===k?'on':''}" data-a="petv" data-k="${k}" data-pet-var="${k}" aria-pressed="${pv===k}">${tx(t)}</button>`).join('')}</div>
        <label>${tx('pf_petb')}</label><small>${tx('pf_petbd')}</small>
        <div class="bar2" role="group" aria-label="${esc(tx('pf_petb'))}">${[['default','pf_pb_default'],['cream','pf_pb_cream'],['dark','pf_pb_dark'],['pink','pf_pb_pink'],['blue','pf_pb_blue'],['green','pf_pb_green'],['gold','pf_pb_gold'],['purple','pf_pb_purple']].map(([k,t])=>`<button type="button" class="b s ${pb===k?'on':''}" data-a="petb" data-k="${k}" aria-pressed="${pb===k}">${tx(t)}</button>`).join('')}</div>
      </div>
      <div style="margin-top:16px"><b style="display:block">${tx('tut_reset_lbl')}</b><p class="note">${tx('tut_reset_desc')}</p><button type="button" class="b s" data-a="tut-reset">${tx('tut_reset_btn')}</button></div></div>`;
  }
  if(setTab==='akun')return sub+vAccountSettings();
  if(setTab==='kontak')return sub+vContactSettings();
  if(setTab==='gm'){
    const R=defaultRules(), lk=locked(), until=new Date(lockedUntil()).toLocaleDateString(loc(),{day:'numeric',month:'long',year:'numeric'}), E=ECO();
    if(!draft)draft={kurs:E.kursGM,shop:S.shop.map(x=>({...x}))};
    const kv=clampN(Math.round(+draft.kurs)||E.kursGM,R.minKurs,R.maxKurs);
    return sub+`<div class="c"><b>${tx('gm_t')}</b>
      <p class="note">${lk?tx('gm_lk',until):tx('gm_ul',R.gmLockDays)}</p>
      <label for="gkurs">${tx('gm_kurs')}</label><select id="gkurs" data-sel="gkurs" ${lk?'disabled':''}>${R.kursOptions.map(k=>`<option value="${k}" ${kv===k?'selected':''}>${k}:1</option>`).join('')}</select>
      ${kv===R.minKurs?`<p class="note" style="margin-top:6px">${tx('gm_kurs2_warn',kv)}</p>`:''}
      <small class="note">${tx('gm_formula')}</small>
      <label>${tx('gm_shop')}</label>${draft.shop.map((x,n)=>{const raw=Number(x.minutes), m=Math.round(raw), ok=Number.isInteger(raw)&&m>=1&&m<=R.maxShopMinutes, b=ok?Economy.hargaItemShop(m,kv,0).hargaDasar:0;return`<div class="gmr"><input type="text" maxlength="80" placeholder="${esc(tx('gm_name'))}" aria-label="${esc(tx('gm_name'))}" value="${esc(x.name)}" data-a="sn" data-n="${n}" ${lk?'disabled':''}><div class="row"><input type="number" class="pr" min="1" max="${R.maxShopMinutes}" step="1" placeholder="${esc(tx('gm_min'))}" aria-label="${esc(tx('gm_min'))}" value="${x.minutes}" data-a="sp" data-n="${n}" ${lk?'disabled':''}><small style="flex:1" data-shop-preview="${n}">${ok?`${tx('s_min',m)} · ${tx('s_price',b)}`:''}</small><button type="button" class="b s" data-a="sdel" data-n="${n}" ${lk?'disabled':''} aria-label="${tx('gm_del')}">✕</button></div></div>`}).join('')}
      <div class="bar2"><button type="button" class="b s" data-a="sadd" ${lk?'disabled':''}>${tx('gm_add')}</button>
        <button type="button" class="b p push" data-a="gmsave" ${lk?'disabled':''}>${tx('gm_save')}</button></div></div>`;
  }
  if(setTab==='tema'){
    const{bg,pri}=S.theme, def=DEF().theme, fn=S.prefs.font||'default', sw=(a,cur,t)=>a.map(([c,n])=>`<button type="button" class="sw ${cur.toLowerCase()===c.toLowerCase()?'sel':''}" data-a="${t}" data-c="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join('');
    return sub+`<div class="c"><b>${tx('th_bg')}</b><div class="sws">${sw(BGS,bg,'bg')}<span class="theme-custom"><input type="color" id="bgc" data-theme-color="bg" value="${bg}" aria-label="${tx('th_own')}"><input type="text" class="theme-hex" id="bghex" data-theme-color="bg" inputmode="text" maxlength="7" placeholder="#RRGGBB" value="${bg}" aria-label="${tx('th_hex')}"></span></div>
      <b style="display:block;margin-top:16px">${tx('th_ac')}</b><small>${tx('th_acn')}</small>
      <div class="sws">${sw(PRIS,pri,'pri')}<span class="theme-custom"><input type="color" id="pric" data-theme-color="pri" value="${pri}" aria-label="${tx('th_own')}"><input type="text" class="theme-hex" id="prihex" data-theme-color="pri" inputmode="text" maxlength="7" placeholder="#RRGGBB" value="${pri}" aria-label="${tx('th_hex')}"></span></div>
      <b style="display:block;margin-top:16px">${tx('th_font')}</b><small>${tx('th_fontd')}</small>
      <div class="bar2" role="group" aria-label="${esc(tx('th_font'))}">${[['default','th_f_default'],['nunito','th_f_nunito'],['quicksand','th_f_quicksand'],['jakarta','th_f_jakarta'],['lora','th_f_lora']].map(([k,t])=>`<button type="button" class="b s ${fn===k?'on':''}" data-a="setfont" data-k="${k}" aria-pressed="${fn===k}">${tx(t)}</button>`).join('')}</div>
      <p class="note" style="margin-top:14px">${tx('th_note')}</p>
      <button type="button" class="b s" data-a="th0" ${bg===def.bg&&pri===def.pri?'disabled':''}>${tx('th_reset')}</button></div>`;
  }
  const bk=bkDue()?`<p class="note" role="status" style="color:var(--pri);font-weight:600">${tx('d_rem',bkAge())}</p>`:'';
  return sub+`<div class="c"><b>${tx('d_t')}</b><p class="note">${tx('d_n')}</p>${bk}<small id="data-size" role="status" style="display:block;margin-bottom:10px">${tx('d_sz_loading')}</small>
    <div class="bar2"><button type="button" class="b p" data-a="exp">${tx('d_exp')}</button><button type="button" class="b" data-a="imp">${tx('d_imp')}</button><button type="button" class="b" data-a="cpj">${tx('d_cj')}</button></div>
    <label for="pj">${tx('d_pj')}</label><textarea id="pj" rows="3" placeholder="${esc(tx('d_pjh'))}"></textarea>
    <div class="acts"><button type="button" class="b s" data-a="pji">${tx('d_pjb')}</button></div></div>
    <div class="c"><b>${tx('d_z')}</b><p class="note">${tx('d_zn')}</p><button type="button" class="b" data-a="zero">${tx('d_zb')}</button></div>`;
}

/* ===== 11b. TEMA WARNA: ubah satu warna latar dan satu warna aksen, warna lain dihitung otomatis ===== */
const BGS=[['#F6F0EA',tx('bg0')],['#FAF8F5',tx('bg1')],['#EEF4F0',tx('bg2')],['#EEF2F6',tx('bg3')],['#F3EFF7',tx('bg4')],['#1F1C1A',tx('bg5')]];
const PRIS=[['#3F7A5C',tx('ac0')],['#3C6E8C',tx('ac1')],['#2E7D78',tx('ac2')],['#B87624',tx('ac3')],['#6B5B95',tx('ac4')],['#9E4A63',tx('ac5')]];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return hex(A.map((v,i)=>v+(B[i]-v)*t))}; // campur warna a ke b sebesar t
const lum=h=>{const[r,g,b]=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
// Menerapkan warna tema ke variabel CSS dan warna bilah browser dari state aktif.
function applyTheme(){
  const{bg,pri}=S.theme, dark=lum(bg)<.22, r=document.documentElement.style, s=(k,v)=>r.setProperty(k,v);
  r.colorScheme=dark?'dark':'light';
  s('--bg',bg);s('--pri',pri);
  s('--card',dark?mix(bg,'#ffffff',.07):mix(bg,'#ffffff',.72));
  s('--line',dark?mix(bg,'#ffffff',.16):mix(bg,'#000000',.12));
  s('--field',dark?mix(bg,'#ffffff',.1):'#ffffff');
  s('--ink',dark?'#EFE9E3':'#3B312C');
  s('--mut',dark?'#A89E96':'#7F7068');
  s('--onpri',lum(pri)>.42?'#241F1C':'#ffffff');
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
  s('--chip-bg',mix(bg,pri,dark?.25:.14));
  s('--hc-act',mix(bg,pri,dark?.2:.1));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',bg);
}

/* ===== 12. DIALOG: refleksi selesai & konfirmasi (seluruh form lain kini layar penuh di bagian 8 & 10) ===== */
// Menampilkan dialog refleksi beruntun untuk quest tuntas dan mencairkan bonus tertunda
function askNext(){
  if(!ask.length)return;
  const q=Q(ask[0]);
  if(!q||!(q.done===true||(prog(q)[1]>0&&prog(q)[0]>=prog(q)[1])||q.doneAt>0||q.status==='selesai')){ask.shift();askNext();return}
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
