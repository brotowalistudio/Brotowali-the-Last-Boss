// @tugas: Perenderan inti layar penuh, Beranda, navigasi, dan indikator cadangan
// Mengecek apakah state memiliki data pengguna selain nilai bawaan
const hasData=(st=S)=>{
  if(!isO(st))return false;
  const d=DEF(),e=isO(st.economy)?st.economy:d.economy;
  return (Array.isArray(st.quests)&&st.quests.length>0)
    ||(Array.isArray(st.events)&&st.events.length>0)
    ||(Array.isArray(st.relik)&&st.relik.length>0)
    ||(Array.isArray(st.chapters)&&st.chapters.length>0)
    ||(Array.isArray(st.menunggu)&&st.menunggu.length>0)
    ||(Array.isArray(st.ledger)&&st.ledger.length>0)
    ||(Array.isArray(st.notes)&&st.notes.length>0)
    ||(Number(st.coins)||0)>0
    ||(Array.isArray(st.coinLog)&&st.coinLog.length>0)
    ||(Array.isArray(st.buyLog)&&st.buyLog.length>0)
    ||(isO(st.dayLog)&&Object.keys(st.dayLog).length>0)
    ||JSON.stringify(st.profile)!==JSON.stringify(d.profile)||!!st.labos||(Array.isArray(st.labosArchive)&&st.labosArchive.length>0)
    ||st.lang!==d.lang||JSON.stringify(st.theme)!==JSON.stringify(d.theme)||JSON.stringify({...st.prefs,langChosen:false})!==JSON.stringify({...d.prefs,langChosen:false})
    ||JSON.stringify(st.shop)!==JSON.stringify(d.shop)||(st.rules?.changedAt||0)>0||(st.rules?.perItem??d.rules.perItem)!==d.rules.perItem
    ||e.kursGM!==d.economy.kursGM||(e.gmLockUntil||0)>0||(e.currentInflationPct||0)>0
    ||(e.streak?.n||0)>0
    ||(Array.isArray(e.dailyBalanceHistory)&&e.dailyBalanceHistory.some(h=>h.closingBalance>0||h.earnedCoins>0||h.completedMinutes>0))};
const LANG_CHOSEN_KEY='langChosen';
function isLangChosen(){
  try{if(localStorage.getItem(LANG_CHOSEN_KEY)==='1')return true}catch(_){}
  return Boolean(S?.prefs?.langChosen);
}
function markLangChosen(){
  try{localStorage.setItem(LANG_CHOSEN_KEY,'1')}catch(_){}
  if(S?.prefs)S.prefs.langChosen=true;
}
const bkAge=()=>Math.floor((Date.now()-S.lastBackup)/864e5), bkDue=()=>hasData()&&Date.now()-S.lastBackup>BK_DAYS*864e5;
function bkDot(){const g=$('#gear');if(!g)return;const due=bkDue();g.classList.toggle('dot',due);g.setAttribute('aria-label',tx('tab_pengaturan')+(due?' ('+tx('bk_dot')+')':''))} // titik penanda di ikon Pengaturan
let pendingBackgroundRender=false;
let lastScreenKey='', screenAnimBound=false;
// Memutar animasi masuk hanya saat kunci layar/tab berubah, tanpa replay saat render ulang.
function animateScreen(key){
  const app=$('#app');
  if(!app||!app.classList||!lastScreenKey){lastScreenKey=key;return}
  if(key===lastScreenKey)return;
  lastScreenKey=key;
  if(!screenAnimBound&&typeof app.addEventListener==='function'){
    screenAnimBound=true;
    app.addEventListener('animationend',ev=>{
      if(ev.target===app&&ev.animationName==='tabEnter')app.classList.remove('tab-enter');
    });
  }
  app.classList.remove('tab-enter');void app.offsetWidth;app.classList.add('tab-enter');
}
// Merender seluruh antarmuka aplikasi (header, layar penuh, tab aktif, navigasi, dan timer fokus)
function render(opts){
  if(opts&&opts.background&&typeof isModalOrInputActive==='function'&&isModalOrInputActive()){
    pendingBackgroundRender=true;
    return false;
  }
  pendingBackgroundRender=false;
  updateStorageAlert();
  if(bootFailed){
    Pet.stop();
    document.body.classList.remove('fsv');
  if(tab!=='quest'||typeof qTab==='undefined'||qTab!=='calendar'){if(typeof exitCalFs==='function')exitCalFs();else{if(typeof calExpanded!=='undefined')calExpanded=false;document.body.classList.remove('cal-fs')}}
    $('#coins').textContent='—';
    $('#gear').disabled=true;
    $('#app').innerHTML=`<section class="c" role="alert"><h2>${tx('db_title')}</h2><p class="note">${tx('db_failed')}</p>${storageFailureDetail?`<p class="note" style="font-family:monospace;font-size:.85em">${esc(storageFailureDetail)}</p>`:''}<button type="button" class="b p" data-a="retrydb" ${booting?'disabled':''}>${tx('db_retry')}</button></section>`;
    $('#nav').innerHTML='';
    updateStorageAlert();
    lastScreenKey='';
    $('#app')?.classList?.remove('tab-enter');
    return
  }
  $('#gear').disabled=false;
  document.documentElement.lang=S.lang;
  document.body.dataset.petMode=S.prefs.petMode||'full';
  document.body.dataset.font=S.prefs.font||'default';
  const langOv=$('#lang-ov'), showLang=storageReady&&!bootFailed&&!appOutdated&&!isLangChosen();
  if(langOv){
    langOv.hidden=!showLang;
    document.body.classList.toggle('lang-lock',showLang);
    if(showLang){
      langOv.innerHTML=`<div class="lang-box" role="dialog" aria-modal="true" aria-labelledby="lang-ov-t">
        <h2 id="lang-ov-t" class="lang-title">Choose Language / Pilih Bahasa</h2>
        <p class="lang-sub">Select your preferred language · Pilih bahasa tampilan</p>
        <div class="lang-opts">
          <button type="button" class="b p lang-btn" data-a="picklang" data-k="en"><span>English</span><span class="lang-badge">Default</span></button>
          <button type="button" class="b lang-btn" data-a="picklang" data-k="id"><span>Bahasa Indonesia</span></button>
        </div>
      </div>`;
    }else if(langOv.innerHTML){langOv.innerHTML=''}
  }
  $('#coins').textContent=S.coins;$('.coin').setAttribute('aria-label',tx('coin_a'));$('.ttlb').title='LABOS — Last Boss';
  const rb=$('#relik-btn');if(rb){rb.textContent=tx('hdr_relik');rb.title=tx('hdr_relik');}
  $('#phlb .phlbx')?.setAttribute('aria-label',tx('ph_close'));
  if(fs){Pet.stop();fsRead();document.body.classList.remove('cal-fs');document.body.classList.add('fsv');
    const FV={notes:vFsNotes,ritual:vFsRitual,labos:vFsLabos,relik:vFsRelik,reliks:vFsReliks,quest:vFsQuest,event:vFsEvent,prof:vFsProf,pcat:vFsPcat,pview:vFsPview,pedit:vFsPedit,picon:vFsPicon,pfrows:vFsPfrows};
    $('#app').innerHTML=(FV[fs.k]||vFsQuest)();
    const f=$('#fsf');if(f)f.onsubmit=fsSubmit;
    if(fs.k==='picon')$('#app .ic.sel')?.scrollIntoView?.({block:'nearest'});
    hydratePhotos();
    animateScreen('fs:'+fs.k);
    if(typeof QuickPet!=='undefined'&&typeof QuickPet.syncVisibility==='function')QuickPet.syncVisibility();
    if(typeof renderRecoveryBanner==='function')renderRecoveryBanner();
    return} // layar penuh menggantikan isi halaman; menu dan header disembunyikan lewat body.fsv
  document.body.classList.remove('fsv');
  if(tab!=='quest'||typeof qTab==='undefined'||qTab!=='calendar'){if(typeof exitCalFs==='function')exitCalFs();else{if(typeof calExpanded!=='undefined')calExpanded=false;document.body.classList.remove('cal-fs')}}
  const V={home:vHome,quest:vQuest,shop:vShop,perjalanan:vJourney,profil:vProfile,pengaturan:vSettings};
  if(!V[tab])tab='home';
  const navId=tab==='quest'&&typeof currentNavId==='function'?currentNavId():null;
  const navQ=navId?Q(navId):null;
  if(navQ){
    document.body.classList.add('fsv');
    $('#app').innerHTML=vQuestDetail(navQ);
  }else{
    document.body.classList.remove('fsv');
  if(tab!=='quest'||typeof qTab==='undefined'||qTab!=='calendar'){if(typeof exitCalFs==='function')exitCalFs();else{if(typeof calExpanded!=='undefined')calExpanded=false;document.body.classList.remove('cal-fs')}}
    if(typeof navStack!=='undefined'&&navStack.length)navStack.length=0;
    $('#app').innerHTML=(tab==='home'?'':`<div class="pgh"><h2>${tx('tab_'+tab)}${tab==='quest'?` <button type="button" class="b s qhelp" data-a="open-guide" aria-label="${esc(tx('tut_home_guide_cta'))}" title="${esc(tx('tut_home_guide_cta'))}">?</button>`:tab==='shop'?` <button type="button" class="b s qhelp" data-a="tutq" data-k="shop" aria-label="${esc(tx('shop_manage_link'))}" title="${esc(tx('shop_manage_link'))}">?</button>`:''}</h2>${tab==='quest'?`<button type="button" class="b s p" data-a="newq">${tx('newq')}</button>`:''}</div>`)+V[tab]();
  }
  animateScreen(navQ?'nav:'+navQ.id:'tab:'+tab);
  const pb=$('.pet-btn');if(pb)pb.setAttribute('aria-label',tx('pet_a'));
  if(tab==='home'&&$('#pet'))Pet.start();else Pet.stop();
  $('#nav').innerHTML=NAV.map(([k,ic])=>`<button type="button" class="nv${tab===k?' on':''}" data-a="${k==='home'?'home':'tab'}" data-k="${k}" ${tab===k?'aria-current="page"':''}>${ico(ic)}<span>${tx('tab_'+k)}</span></button>`).join('');
  const g=$('#gear');g.innerHTML=ico('gear');g.classList.toggle('on',tab==='pengaturan');bkDot();
  if(tab==='profil')fitBio();if(tab==='pengaturan')updateDataSize();hydratePhotos();syncPomoSession();
  if(tab==='home'&&!fs&&!navQ&&!showLang&&typeof openTutorialDeck==='function'){
    const dlgOpen=$('#dlg')?.open||$('#cdlg')?.open||$('#phlb')?.open;
    if(!dlgOpen)openTutorialDeck('home');
  }
  if(typeof QuickPet!=='undefined'&&typeof QuickPet.syncVisibility==='function')QuickPet.syncVisibility();}
const NAV=[['home','sun'],['quest','sword'],['perjalanan','compass'],['shop','bag'],['profil','idcard']]; // menu bawah; Pengaturan ada di ikon ⚙ header
function fitBio(){const b=$('#bio'),x=$('#biox');if(!b||!x)return;x.hidden=bioOpen?false:!(b.scrollHeight>b.clientHeight+1)} // tombol Selengkapnya hanya muncul bila Bio terpotong 3 baris
// Memformat jumlah detik menjadi string timer MM:SS; pemanggil memilih pembulatan untuk mode timer.
function fmtMMSS(sec){
  const s=Math.max(0,Math.ceil(Number(sec)||0));
  return pad(Math.floor(s/60))+':'+pad(s%60);
}
// Merender baris aksi ringkas untuk Monster tanpa kotak centang (Mulai atau Lanjutkan)
function vMonsterActionRow(m){
  const done=typeof m.done==='boolean'?m.done:m.status==='selesai';
  if(done){
    const rawSrc=m.menit!==undefined?m.menit:m.minutes;
    const mnt=Number.isInteger(m.menitSelesai)&&m.menitSelesai>=0?m.menitSelesai:(rawSrc===0||rawSrc===null?0:(Number(rawSrc)||15));
    return `<div class="mrow"><span class="mrow-t dn">${esc(m.title)}</span><div class="mrow-act"><small class="tg">${mnt}${tx('d_min')}</small></div></div>`;
  }
  const paused=m.statusSesi==='paused';
  const rem=paused?`<small class="tg">${tx(m.modeSesi==='countup'?'m_paused_elapsed':'m_paused_rem',fmtMMSS(m.sisaDetik||0))}</small>`:'';
  const btn=paused
    ?`<button type="button" class="b s p" data-a="mresume" data-q="${m.id}">${tx('m_resume')}</button>`
    :`<button type="button" class="b s p" data-a="mstart" data-q="${m.id}">${tx('m_start')}</button>`;
  return `<div class="mrow"><span class="mrow-t">${esc(m.title)}</span><div class="mrow-act">${rem}${btn}</div></div>`;
}
// Menentukan sapaan kembali alami: kemarin kurang produktif (<=20%) atau absen >=3 hari dari data lokal.
function isWelcomeBack(){
  const todayStr=today();
  const yd=new Date();yd.setDate(yd.getDate()-1);
  const yestStr=yd.getFullYear()+'-'+pad(yd.getMonth()+1)+'-'+pad(yd.getDate());
  const yl=S.dayLog?.[yestStr];
  if(yl&&Number(yl.t)>0&&Number(yl.d)/Number(yl.t)<=0.2)return true;
  if(!yl&&S.dailyYesterday?.date===yestStr&&S.dailyYesterday.items){
    const it=S.dailyYesterday.items, vals=Array.isArray(it)?it:Object.values(it);
    const total=vals.length, done=vals.filter(x=>x&&x.done).length;
    if(total>0&&done/total<=0.2)return true;
  }
  const ds=new Set(), dateOf=ts=>{const n=Number(ts);if(!Number.isFinite(n)||n<=0)return '';const d=new Date(n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
  const add=s=>{if(typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s<todayStr)ds.add(s)};
  Object.keys(S.dayLog||{}).forEach(add);
  if(typeof S.economy?.actDay==='string')add(S.economy.actDay);
  (S.quests||[]).forEach(q=>add(dateOf(q.doneAt)));
  (S.notes||[]).forEach(n=>add(dateOf(n.t)));
  (S.coinLog||[]).forEach(x=>add(dateOf(x.t)));
  (S.buyLog||[]).forEach(x=>add(dateOf(x.t)));
  if(!ds.size)return false;
  const lastStr=[...ds].sort().pop();
  const [ty,tm,td]=todayStr.split('-').map(Number), [ly,lm,ld]=lastStr.split('-').map(Number);
  const dayDiff=Math.round((Date.UTC(ty,tm-1,td)-Date.UTC(ly,lm-1,ld))/864e5);
  return dayDiff>=3;
}
// Merender halaman Beranda berisi tombol tambah Monster cepat, ritual harian, dan fokus Bos berjalan
function vHome(){
  const old=bkDue()&&!bkHide;
  const bk=old?`<div class="c" role="status"><div class="zt"><span class="t dl">${tx('bk_badge')}</span></div><p class="note" style="margin-top:0">${tx('d_rem',bkAge())}</p><div class="acts"><button type="button" class="b s" data-a="bkx">${tx('bk_later')}</button><button type="button" class="b s p" data-a="bkgo">${tx('bk_go')}</button></div></div>`:'';
  const lastN=S.notes.reduce((a,x)=>!a||x.t>a.t?x:a,null);
  const greetKey=isWelcomeBack()?'welcome_back':'hisub';
  const zl=`<button type="button" class="c hcard hpet hpet-stage pet-btn" data-a="petc" aria-label="${esc(tx('pet_a'))}"><span id="pet-say" class="pet-say">${tx(greetKey)}</span><span class="pet-stage">${Pet.markup()}</span></button>`;
  const noteSnip=lastN&&lastN.text?esc(lastN.text.replace(/\s+/g,' ').trim()):tx('hn_empty');
  const zr=`<div class="hright hright-col"><button type="button" class="hnote-l" data-a="to_notes" aria-label="${esc(tx('jt_catatan'))}"><span class="hnote-top">${ico('pen')}<b class="hnote-title">${tx('hn_note')}</b>${S.notes.length>0?`<span class="bdg hnote-cnt">${S.notes.length}</span>`:''}</span><span class="hnote-snip hnote-mid">${noteSnip}</span><span class="hcf">${lastN?fmt(lastN.t):`<b style="color:var(--pri-ink)">+ ${tx('j_write')}</b>`}</span></button><button id="home-add-monster" type="button" class="b p home-add-m" data-a="newm" aria-label="${esc(tx('home_add_m'))}"><span aria-hidden="true">+</span> ${tx('f_monster')}</button></div>`;
  const z1=`<div class="htop2">${zl}${zr}</div>`;
  const ds=S.quests.filter(q=>q.type==='daily'), all=ds.flatMap(q=>q.items);
  const yestSnap=getYestSnap();
  if(homeDailyDay==='yesterday'&&!yestSnap)homeDailyDay='today';
  const isYest=homeDailyDay==='yesterday'&&!!yestSnap;
  const dn=isYest?all.filter(i=>yestSnap.items?.[i.id]?.done).length:all.filter(i=>i.done).length;
  const pr=isYest?yestPrioIds(yestSnap):prio();
  const sn=isYest?`<p class="note">${esc(tx('hz_yest_note',yestSnap.date))}</p>`:stNote();
  const yBtn=yestSnap&&all.length?`<button type="button" class="b s${isYest?' on':''}" data-a="dyest" aria-pressed="${isYest}">${tx(isYest?'hz_today_btn':'hz_yest_btn')}</button>`:'';
  const z2=`<section class="home-flat home-daily"><div class="zt-top"><h3>${tx('hz_daily')} <button type="button" class="b s" data-a="tutq" data-k="daily" aria-label="?">?</button></h3><span class="zt-top-r">${all.length?`<small class="qcard-pct">${dn}/${all.length}</small>`:''}${yBtn||''}</span></div>${sn?`<div class="zt-meta">${sn}</div>`:''}`
    +(ds.length?ds.map(q=>{const gDn=q.items.filter(i=>isYest?yestSnap.items?.[i.id]?.done:i.done).length;return `<div class="dq-grp">${ds.length>1?`<div class="dq-grp-hd"><b class="dq-grp-t">${esc(q.title)}</b><small class="qcard-pct">${gDn}/${q.items.length}</small></div>`:''}`+(q.items.length?`<div class="dq-items">${q.items.map(it=>isYest?dRowYest(q,it,yestSnap,pr):dRow(q,it,pr)).join('')}</div>`:`<p class="note">${tx('hz_noit')}</p><button type="button" class="b s" data-a="toq" data-f="daily" data-q="${q.id}">${tx('hz_open')}</button>`)+`</div>`}).join('')
    :`<p class="note">${tx('hz_nod')}</p><button type="button" class="b s p" data-a="newd">${tx('hz_newd')}</button>`)+`</section>`;
  const isMonsterDone=m=>m.done===true||m.doneAt>0||m.status==='selesai';
  const isBossDone=q=>q.done===true||q.doneAt>0||q.status==='selesai';
  const bo=S.quests.filter(q=>q.type==='bos'&&!isBossDone(q)).sort((a,b)=>((prog(b)[0]>0||b.status==='berjalan')?1:0)-((prog(a)[0]>0||a.status==='berjalan')?1:0)||(b.tautan?1:0)-(a.tautan?1:0))[0];
  let z3=`<section class="c"><div class="zt"><h3>${tx('hz_boss')}</h3>`;
  if(bo){
    const[pn,pt]=prog(bo), tt=tautanInfo(bo);
    const steps=S.quests.filter(m=>m.type==='monster'&&!isMonsterDone(m)&&leluhur(m).some(a=>a.id===bo.id)).slice(0,3);
    z3+=`<button type="button" class="b s" data-a="toq" data-f="bos" data-q="${bo.id}">${tx('hz_open')}</button></div><b class="bt">${tt?`<span class="lbm" title="${esc(tt.label)}">${tt.icon}</span>`:''}${esc(bo.title)}</b> <small>${tx('q_prog',pn,pt,pt?Math.round(pn/pt*100):0)}</small><div class="bar"><i style="width:${pt?pn/pt*100:0}%"></i></div>${photoView(bo.photoIds)}`
      +(steps.length?`<h4 class="sub">${tx('hz_next')}</h4>`+steps.map(m=>vMonsterActionRow(m)).join(''):`<p class="note">${tx(pt?'hz_nost':'hz_nost0')}</p>`)+`</section>`;
  }else{
    z3+=`</div><p class="note">${tx('hz_nob')}</p><button type="button" class="b s p" data-a="newb">${tx('hz_newb')}</button></section>`;
  }
  const z4=`<section id="home-next-agenda" class="c nest home-agenda">${vHomeAgendaInner()}</section>`;
  const onbSteps=[
    {ok:ds.length>0,lbl:'onb_s1',cta:'onb_s1_cta',act:'data-a="newd"'},
    {ok:S.quests.some(q=>q.type==='monster'&&isMonsterDone(q)),lbl:'onb_s2',cta:'onb_s2_cta',act:'data-a="newm"'},
    {ok:Array.isArray(S.buyLog)&&S.buyLog.length>0,lbl:'onb_s3',cta:'onb_s3_cta',act:'data-a="tab" data-k="shop"'}
  ];
  const onbDone=onbSteps.filter(x=>x.ok).length;
  const onbNext=onbSteps.findIndex(x=>!x.ok);
  const onbCanSeed=!ds.length&&!S.quests.some(q=>q.type==='monster');
  const onb=(!(S.prefs&&S.prefs.onbHide)&&onbDone<3)?`<section id="home-onboarding" class="c onb-card" aria-label="${esc(tx('onb_title'))}"><div class="onb-head"><h3>${tx('onb_title')}</h3><div class="onb-meta"><small class="qcard-pct">${onbDone}/3</small><button type="button" class="onb-close" data-a="onb_hide" aria-label="${esc(tx('onb_hide'))}" title="${esc(tx('onb_hide'))}">×</button></div></div><div class="bar onb-bar"><i style="width:${Math.round(onbDone/3*100)}%"></i></div><div class="onb-list">${onbSteps.map((st,i)=>`<div class="onb-row${st.ok?' is-done':i===onbNext?' is-next':''}"><span class="onb-ico" aria-hidden="true">${st.ok?'✓':''}</span><span class="onb-lbl">${tx(st.lbl)}</span>${st.ok?'':i===onbNext?`<button type="button" class="b s p onb-cta" ${st.act}>${tx(st.cta)}</button>`:`<button type="button" class="onb-link" ${st.act}>${tx(st.cta)} <span aria-hidden="true">›</span></button>`}</div>`).join('')}</div><div class="onb-foot">${onbCanSeed?`<button type="button" class="onb-seed" data-a="onb_seed">${tx('onb_seed')}</button>`:''}<button type="button" class="onb-guide" data-a="open-guide">${tx('onb_guide')} <span aria-hidden="true">›</span></button></div></section>`:'';
  syncAgendaTimer();
  return '<div class="home">'+bk+z1+onb+z4+z2+z3+'</div>'}

let agendaTimerId=0;
// Merender isi kartu Jadwal Terdekat Beranda khusus jadwal mendatang — efek: membaca upcomingAgenda().
function vHomeAgendaInner(){
  const items=upcomingAgenda(3,{upcomingOnly:true});
  const rows=items.map(it=>{
    const badge=it.kind==='event'?`<span class="t ev">${tx('cal_ev_badge')}</span>`:it.kind==='monster'?`<span class="t monster">${tx('cal_mon_badge')}</span>`:`<span class="t dl">${tx('cal_dl_badge')}</span>`;
    const isActive=it.kind==='monster'&&['running','paused'].includes(it.obj?.statusSesi);
    return `<button type="button" class="cal-item home-agenda-row" data-a="opencal" data-date="${esc(it.date)}" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;min-height:36px;align-items:center;width:100%;text-align:left"><span class="cal-item-badges" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${badge}<b>${esc(it.title)}</b></span><small class="note home-agenda-time" data-agenda-date="${esc(it.date)}" data-agenda-time="${esc(it.time||'')}" data-agenda-done="${it.done?'1':'0'}" data-agenda-active="${isActive?'1':'0'}" style="margin:0;font-variant-numeric:tabular-nums;white-space:nowrap">${esc(agendaHomeLabel(it))}</small></button>`;
  }).join('');
  return `<div class="zt"><h3>${tx('home_next_agenda')}</h3><button type="button" class="b s ghost" data-a="opencal" style="min-height:44px">${tx('home_open_cal')} ›</button></div>${items.length?rows:`<p class="note" style="margin:0;min-height:40px;display:flex;align-items:center">${tx('hz_agenda_empty')}</p>`}`;
}
// Memperbarui label waktu relatif agenda saat tab Beranda atau Kalender terlihat.
function refreshAgendaBadges(){
  const onAgenda=!document.hidden&&(tab==='home'||(tab==='quest'&&typeof qTab!=='undefined'&&qTab==='calendar'));
  if(!onAgenda){if(agendaTimerId){clearInterval(agendaTimerId);agendaTimerId=0}return}
  if(tab==='home'){
    const box=document.getElementById('home-next-agenda');
    if(!box)return;
    const nodes=box.querySelectorAll('.home-agenda-time');
    const hasExpired=Array.from(nodes).some(el=>el.dataset.agendaActive!=='1'&&isAgendaTimePast(el.dataset.agendaDate||'',el.dataset.agendaTime||''));
    if(hasExpired){box.innerHTML=vHomeAgendaInner();return}
    nodes.forEach(el=>{
      el.textContent=agendaHomeLabel({date:el.dataset.agendaDate||'',time:el.dataset.agendaTime||'',done:el.dataset.agendaDone==='1'});
    });
    return;
  }
  document.querySelectorAll('.cal-item-rel').forEach(el=>{
    el.textContent=agendaRelLabel({date:el.dataset.agendaDate||'',time:el.dataset.agendaTime||'',done:el.dataset.agendaDone==='1'});
  });
}
// Menjaga interval refresh 30 detik hanya aktif saat Beranda atau Kalender terlihat.
function syncAgendaTimer(){
  const shouldRun=!document.hidden&&(tab==='home'||(tab==='quest'&&typeof qTab!=='undefined'&&qTab==='calendar'));
  if(shouldRun&&!agendaTimerId)agendaTimerId=setInterval(refreshAgendaBadges,30000);
  else if(!shouldRun&&agendaTimerId){clearInterval(agendaTimerId);agendaTimerId=0}
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',syncAgendaTimer);

let pomoTimerId=0, pomoWakeLock=null;
// Meminta screen wake lock saat timer fokus berjalan agar layar perangkat tidak cepat redup
async function acquireWakeLock(){
  if(pomoWakeLock||typeof navigator==='undefined'||!navigator.wakeLock||typeof navigator.wakeLock.request!=='function')return;
  try{
    pomoWakeLock=await navigator.wakeLock.request('screen');
    pomoWakeLock.addEventListener('release',()=>{pomoWakeLock=null},{once:true});
  }catch(_){}
}
// Melepas screen wake lock ketika sesi fokus dijeda atau ditutup
function releaseWakeLock(){
  if(!pomoWakeLock)return;
  try{pomoWakeLock.release()}catch(_){}
  pomoWakeLock=null;
}
// Menutup overlay layar fokus Pomodoro dan menghentikan interval serta wake lock
function tutupLayarFokus(){
  fokusMonsterId=null;
  clearInterval(pomoTimerId);pomoTimerId=0;
  releaseWakeLock();
  const ov=$('#pomo-ov');
  if(ov){ov.hidden=true;ov.innerHTML=''}
  document.body.classList.remove('pomo-lock');
  if($('#pet'))Pet.start();else Pet.stop();
  if(typeof QuickPet!=='undefined'&&typeof QuickPet.syncVisibility==='function')QuickPet.syncVisibility();
}
// Menyelesaikan sesi Monster secara alami atau dengan menit aktif manual, lalu menampilkan ringkasan koin.
function selesaikanDanTampilkan(id,minutesOverride){
  const q=Q(id);
  if(!q||q.type!=='monster')return;
  const coinsBefore=S.coins;
  selesaikanMonster(id,minutesOverride);
  tutupLayarFokus();
  evaluasiBonusMenunggu();
  save();render();askNext();
  const coinsGot=S.coins-coinsBefore;
  const mins=Math.max(0,Math.round(Number(q.menitSelesai)||0));
  const msg=mins>0?tx('pomo_done_min',coinsGot,mins):tx('pomo_done',coinsGot);
  const dlg=$('#dlg');
  if(dlg&&!dlg.open){
    dlg.innerHTML=`<h2>${tx('pomo_done_title')}</h2><p><b>${esc(q.title)}</b></p><p class="note">${esc(msg)}</p><div class="acts"><button type="button" class="b p" data-a="close">${tx('pomo_ok')}</button></div>`;
    showD();
  }else{
    toast(msg);
  }
}
// Memperbarui timer overlay; hitung naik mengikuti timestamp dan hitung mundur selesai otomatis saat habis.
function tickPomoOverlay(){
  if(!fokusMonsterId)return;
  const q=Q(fokusMonsterId);
  if(!q||q.done||q.status==='selesai'){tutupLayarFokus();return}
  const wrap=$('#pomo-ov .pomo-ring-wrap'), fg=$('#pomo-ov .pomo-ring-fg');
  const isCountup=q.modeSesi==='countup';
  if(wrap){
    wrap.classList.toggle('is-countup',isCountup);
    wrap.classList.toggle('is-paused',q.statusSesi==='paused');
  }
  if(q.statusSesi==='running'){
    const el=$('#pomo-time');
    if(isCountup){
      if(el)el.textContent=fmtMMSS(Math.floor(durasiAktifMonster(q)));
      if(fg)fg.style.strokeDashoffset='0';
      return;
    }
    const sisaMs=Number(q.waktuSelesai)-Date.now();
    if(sisaMs<=0){selesaikanDanTampilkan(q.id);return}
    if(el)el.textContent=fmtMMSS(Math.ceil(sisaMs/1000));
    if(fg){
      const rawM=q.menit!==undefined?q.menit:q.minutes;
      const total=(rawM===0||rawM===null?0:(Number(rawM)||15))*60;
      const ratio=total>0?Math.max(0,Math.min(1,(sisaMs/1000)/total)):0;
      fg.style.strokeDashoffset=(326.73*(1-ratio)).toFixed(2);
    }
  }
}
// Memulihkan sesi Monster setelah render/buka ulang dan menampilkan timer sesuai mode hitungnya.
function syncPomoSession(){
  const runningQ=S.quests.find(q=>q.type==='monster'&&!q.done&&q.status!=='selesai'&&q.statusSesi==='running');
  if(runningQ){
    if(runningQ.modeSesi!=='countup'&&Date.now()>=Number(runningQ.waktuSelesai)){
      selesaikanDanTampilkan(runningQ.id);
      return;
    }
    fokusMonsterId=runningQ.id;
  }
  const ov=$('#pomo-ov');
  if(!ov)return;
  const q=fokusMonsterId?Q(fokusMonsterId):null;
  if(!q||q.type!=='monster'||q.done||q.status==='selesai'||(q.statusSesi!=='running'&&q.statusSesi!=='paused')){
    tutupLayarFokus();
    return;
  }
  const isRun=q.statusSesi==='running';
  const isCountup=q.modeSesi==='countup';
  const elapsed=isCountup?durasiAktifMonster(q):0;
  const sisa=isCountup
    ?Math.floor(elapsed)
    :isRun?Math.max(0,Math.ceil((Number(q.waktuSelesai)-Date.now())/1000)):Math.max(0,Number(q.sisaDetik)||0);
  if(isRun&&!isCountup&&sisa<=0){selesaikanDanTampilkan(q.id);return}
  const dif=q.kesulitan||q.difficulty||'easy';
  const difKey='df_s_'+( ['easy','medium','hard'].includes(dif)?dif:'easy' );
  const rawM=q.menit!==undefined?q.menit:q.minutes;
  const total=isCountup?0:(rawM===0||rawM===null?0:(Number(rawM)||15))*60;
  const ratio=isCountup?1:(total>0?Math.max(0,Math.min(1,sisa/total)):0);
  const dashOffset=isCountup?'0':(326.73*(1-ratio)).toFixed(2);
  document.body.classList.add('pomo-lock');
  ov.hidden=false;
  if(typeof QuickPet!=='undefined'&&typeof QuickPet.syncVisibility==='function')QuickPet.syncVisibility();
  ov.innerHTML=`<div class="pomo-box">
    <div class="pomo-meta"><span class="t monster">${TP.monster}</span><span class="t">${tx(difKey)}</span>${isCountup?`<span class="t">${tx('pomo_countup')}</span>`:''}${!isRun?`<span class="t mini">${tx('pomo_paused_lbl')}</span>`:''}</div>
    <h2 class="pomo-title">${esc(q.title)}</h2>
    <button type="button" class="pomo-pet pet-btn" aria-label="${esc(tx('pet_a'))}">${Pet.markup()}</button>
    <div class="pomo-ring-wrap${isCountup?' is-countup':''}${q.statusSesi==='paused'?' is-paused':''}">
      <svg class="pomo-ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="pomo-ring-track" cx="60" cy="60" r="52"></circle>
        <circle class="pomo-ring-fg" cx="60" cy="60" r="52" style="stroke-dasharray:326.73;stroke-dashoffset:${dashOffset}"></circle>
      </svg>
      <div class="pomo-time" id="pomo-time" aria-live="off">${fmtMMSS(sisa)}</div>
    </div>
    <div class="pomo-acts">
      <button type="button" class="b p pomo-btn" data-a="${isRun?'mpause':'mresume'}" data-q="${q.id}">${tx(isRun?'pomo_pause':'pomo_resume')}</button>
      <div class="pomo-acts-sec">
        <button type="button" class="b pomo-btn pomo-btn-fin" data-a="mfinish" data-q="${q.id}">${tx('pomo_finish_now')}</button>
        <button type="button" class="b pomo-btn pomo-btn-lat" data-a="mlater" data-q="${q.id}">${tx('pomo_later')}</button>
      </div>
    </div>
  </div>`;
  Pet.start();
  clearInterval(pomoTimerId);pomoTimerId=0;
  if(isRun){
    acquireWakeLock();
    pomoTimerId=setInterval(tickPomoOverlay,500);
  }else{
    releaseWakeLock();
  }
}

/* ===== LABOS & LAYAR PENUH BERTINGKAT (fs + fsStack): menggantikan <dialog> untuk form LABOS, Quest, Catatan, dan seluruh alur Profil ===== */
