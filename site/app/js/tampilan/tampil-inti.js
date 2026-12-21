// @tugas: Perenderan inti layar penuh, Beranda, navigasi, dan indikator cadangan
// Mengecek apakah state memiliki data pengguna selain nilai bawaan
const hasData=(st=S)=>{
  if(!isO(st))return false;
  const d=DEF(),e=isO(st.economy)?st.economy:d.economy;
  return (Array.isArray(st.quests)&&st.quests.length>0)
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
const HOME_FAB_POS_KEY='btlb.homeFab.pos', HOME_FAB_GAP=12, HOME_FAB_NAV_GAP=8, HOME_FAB_DRAG_PX=7;
let homeFabDrag=null, homeFabSuppressClick=false, homeFabSuppressTimer=0, homeFabInsetsCache=null, homeFabGlobalBound=false;
// Mengambil/membuat elemen tunggal tombol "+ Monster" di luar #app agar tidak ikut transform tab.
function homeFabEl(){
  let el=document.getElementById('home-fab');
  if(el)return el;
  el=document.createElement('button');
  el.type='button';el.id='home-fab';el.className='b p home-fab';el.dataset.a='newm';el.hidden=true;
  document.body.appendChild(el);
  return el;
}
// Membaca posisi FAB tersimpan; data belum ada atau tidak valid mengembalikan null.
function readHomeFabPos(){
  try{
    const raw=localStorage.getItem(HOME_FAB_POS_KEY);
    if(!raw)return null;
    const p=JSON.parse(raw);
    if(!p||typeof p!=='object')return null;
    const x=Number(p.x), y=Number(p.y);
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0)return null;
    return {x,y};
  }catch(_){return null}
}
// Menyimpan posisi terakhir FAB ke localStorage.
function writeHomeFabPos(x,y){
  try{localStorage.setItem(HOME_FAB_POS_KEY,JSON.stringify({x:Math.round(x),y:Math.round(y)}))}catch(_){}
}
// Mengukur inset aman layar (safe-area) untuk batas geser FAB.
function homeFabInsets(){
  if(homeFabInsetsCache)return homeFabInsetsCache;
  const p=document.createElement('div');
  p.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(p);
  const cs=getComputedStyle(p), n=v=>parseFloat(v)||0;
  homeFabInsetsCache={top:n(cs.paddingTop),right:n(cs.paddingRight),bottom:n(cs.paddingBottom),left:n(cs.paddingLeft)};
  p.remove();
  return homeFabInsetsCache;
}
// Membatasi posisi FAB agar tetap dalam viewport dan tidak menumpuk #nav.
function clampHomeFab(el,x,y){
  const r=el.getBoundingClientRect(), w=r.width||el.offsetWidth, h=r.height||el.offsetHeight;
  const vw=document.documentElement.clientWidth||window.innerWidth, vh=document.documentElement.clientHeight||window.innerHeight;
  const ins=homeFabInsets();
  let minX=HOME_FAB_GAP+ins.left, maxX=vw-w-HOME_FAB_GAP-ins.right;
  let minY=HOME_FAB_GAP+ins.top, maxY=vh-h-HOME_FAB_GAP-ins.bottom;
  if(maxX<minX)minX=maxX=Math.max(0,(vw-w)/2);
  if(maxY<minY)minY=maxY=Math.max(0,(vh-h)/2);
  x=Math.min(Math.max(x,minX),maxX);
  y=Math.min(Math.max(y,minY),maxY);
  const nav=$('#nav'), nr=nav&&nav.getClientRects().length?nav.getBoundingClientRect():null;
  if(nr&&nr.width>0&&nr.height>0){
    const nx1=nr.left-HOME_FAB_NAV_GAP, nx2=nr.right+HOME_FAB_NAV_GAP, nTop=nr.top-HOME_FAB_NAV_GAP;
    if(x<nx2&&x+w>nx1&&y+h>nTop&&y<nr.bottom+HOME_FAB_NAV_GAP){
      const above=nTop-h;
      if(above>=minY)y=above;
      else{
        const below=nr.bottom+HOME_FAB_NAV_GAP;
        if(below<=maxY)y=below;
      }
    }
  }
  return {x:Math.round(x),y:Math.round(y)};
}
// Menerapkan posisi FAB dalam px (left/top) dan opsional menyimpannya.
function placeHomeFab(el,x,y,persist){
  const p=clampHomeFab(el,x,y);
  el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.right='auto';el.style.bottom='auto';
  if(persist)writeHomeFabPos(p.x,p.y);
  return p;
}
// Mengembalikan FAB ke posisi default CSS (kanan bawah).
function resetHomeFabPos(el){el.style.left=el.style.top=el.style.right=el.style.bottom=''}
// Memulihkan posisi FAB dari localStorage atau fallback ke default CSS.
function restoreHomeFabPos(el){
  const p=readHomeFabPos();
  if(p)placeHomeFab(el,p.x,p.y,false);else resetHomeFabPos(el);
}
// Membatasi ulang posisi FAB yang sedang memakai left/top saat viewport berubah.
function reclampHomeFab(){
  const el=document.getElementById('home-fab');
  if(!el||el.hidden||!el.style.left||!el.style.top)return;
  const x=parseFloat(el.style.left), y=parseFloat(el.style.top);
  if(!Number.isFinite(x)||!Number.isFinite(y)){resetHomeFabPos(el);return}
  placeHomeFab(el,x,y,true);
}
// Memasang Pointer Events drag/geser FAB beserta penjaga klik setelah drag dan re-clamp resize.
function bindHomeFabDrag(el){
  if(el.dataset.fabBound==='1')return;
  el.dataset.fabBound='1';
  if(!homeFabGlobalBound){
    homeFabGlobalBound=true;
    document.addEventListener('click',e=>{
      if(!homeFabSuppressClick)return;
      homeFabSuppressClick=false;clearTimeout(homeFabSuppressTimer);
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    },true);
    window.addEventListener('resize',()=>{homeFabInsetsCache=null;reclampHomeFab()});
    window.addEventListener('orientationchange',()=>{homeFabInsetsCache=null;setTimeout(reclampHomeFab,120)});
  }
  el.addEventListener('pointerdown',e=>{
    if((e.pointerType==='mouse'&&e.button!==0)||homeFabDrag)return;
    const r=el.getBoundingClientRect();
    homeFabDrag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:r.left,oy:r.top,moved:false};
    homeFabSuppressClick=false;clearTimeout(homeFabSuppressTimer);
    try{el.setPointerCapture(e.pointerId)}catch(_){}
  });
  el.addEventListener('pointermove',e=>{
    const d=homeFabDrag;if(!d||e.pointerId!==d.id)return;
    const dx=e.clientX-d.x, dy=e.clientY-d.y;
    if(!d.moved){
      if(Math.hypot(dx,dy)<HOME_FAB_DRAG_PX)return;
      d.moved=true;el.classList.add('dragging');
    }
    e.preventDefault();
    placeHomeFab(el,d.ox+dx,d.oy+dy,false);
  });
  const finish=e=>{
    const d=homeFabDrag;if(!d||e.pointerId!==d.id)return;
    homeFabDrag=null;el.classList.remove('dragging');
    try{if(el.hasPointerCapture&&el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId)}catch(_){}
    if(!d.moved)return;
    const x=parseFloat(el.style.left), y=parseFloat(el.style.top);
    if(Number.isFinite(x)&&Number.isFinite(y))writeHomeFabPos(x,y);
    homeFabSuppressClick=true;
    clearTimeout(homeFabSuppressTimer);
    homeFabSuppressTimer=setTimeout(()=>{homeFabSuppressClick=false},400);
  };
  el.addEventListener('pointerup',finish);
  el.addEventListener('pointercancel',finish);
  el.addEventListener('lostpointercapture',e=>{if(homeFabDrag&&homeFabDrag.id===e.pointerId)finish(e)});
}
// Menampilkan/menyembunyikan FAB (hanya Beranda), memperbarui teks bahasa, dan memulihkan posisinya.
function syncHomeFab(show){
  const el=homeFabEl(), lang=(typeof S!=='undefined'&&S&&S.lang)||'';
  if(el.dataset.lang!==lang){
    el.dataset.lang=lang;
    el.setAttribute('aria-label',tx('home_add_m'));
    el.innerHTML=`<span aria-hidden="true">+</span>${tx('f_monster')}`;
  }
  bindHomeFabDrag(el);
  if(!show){el.hidden=true;return}
  const wasHidden=el.hidden;
  el.hidden=false;
  if(homeFabDrag)return;
  if(wasHidden||!el.style.left)restoreHomeFabPos(el);
  else reclampHomeFab();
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
    $('#coins').textContent='—';
    $('#gear').disabled=true;
    $('#app').innerHTML=`<section class="c" role="alert"><h2>${tx('db_title')}</h2><p class="note">${tx('db_failed')}</p>${storageFailureDetail?`<p class="note" style="font-family:monospace;font-size:.85em">${esc(storageFailureDetail)}</p>`:''}<button type="button" class="b p" data-a="retrydb" ${booting?'disabled':''}>${tx('db_retry')}</button></section>`;
    $('#nav').innerHTML='';
    const hf=$('#home-fab');if(hf)hf.hidden=true;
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
  if(fs){Pet.stop();fsRead();document.body.classList.add('fsv');
    const FV={notes:vFsNotes,ritual:vFsRitual,labos:vFsLabos,relik:vFsRelik,reliks:vFsReliks,quest:vFsQuest,event:vFsEvent,prof:vFsProf,pcat:vFsPcat,pview:vFsPview,pedit:vFsPedit,picon:vFsPicon,pfrows:vFsPfrows};
    $('#app').innerHTML=(FV[fs.k]||vFsQuest)();
    const f=$('#fsf');if(f)f.onsubmit=fsSubmit;
    if(fs.k==='picon')$('#app .ic.sel')?.scrollIntoView?.({block:'nearest'});
    hydratePhotos();
    const hf=$('#home-fab');if(hf)hf.hidden=true;
    animateScreen('fs:'+fs.k);
    return} // layar penuh menggantikan isi halaman; menu dan header disembunyikan lewat body.fsv
  document.body.classList.remove('fsv');
  const V={home:vHome,quest:vQuest,shop:vShop,perjalanan:vJourney,profil:vProfile,pengaturan:vSettings};
  if(!V[tab])tab='home';
  const navId=tab==='quest'&&typeof currentNavId==='function'?currentNavId():null;
  const navQ=navId?Q(navId):null;
  if(navQ){
    document.body.classList.add('fsv');
    $('#app').innerHTML=vQuestDetail(navQ);
  }else{
    document.body.classList.remove('fsv');
    if(typeof navStack!=='undefined'&&navStack.length)navStack.length=0;
    $('#app').innerHTML=(tab==='home'?'':`<div class="pgh"><h2>${tx('tab_'+tab)}</h2>${tab==='quest'?`<button type="button" class="b s p" data-a="newq">${tx('newq')}</button>`:''}</div>`)+V[tab]();
  }
  animateScreen(navQ?'nav:'+navQ.id:'tab:'+tab);
  const pb=$('.pet-btn');if(pb)pb.setAttribute('aria-label',tx('pet_a'));
  if(tab==='home'&&$('#pet'))Pet.start();else Pet.stop();
  $('#nav').innerHTML=NAV.map(([k,ic])=>`<button type="button" class="nv${tab===k?' on':''}" data-a="${k==='home'?'home':'tab'}" data-k="${k}" ${tab===k?'aria-current="page"':''}>${ico(ic)}<span>${tx('tab_'+k)}</span></button>`).join('');
  syncHomeFab(tab==='home');
  const g=$('#gear');g.innerHTML=ico('gear');g.classList.toggle('on',tab==='pengaturan');bkDot();
  if(tab==='profil')fitBio();if(tab==='pengaturan')updateDataSize();hydratePhotos();syncPomoSession();
  if(tab==='home'&&!fs&&!navQ&&!showLang&&typeof openTutorialDeck==='function'){
    const dlgOpen=$('#dlg')?.open||$('#cdlg')?.open||$('#phlb')?.open;
    if(!dlgOpen)openTutorialDeck('home');
  }}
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
    const mnt=Number.isInteger(m.menitSelesai)&&m.menitSelesai>=0?m.menitSelesai:(Number(m.menit!==undefined?m.menit:m.minutes)||15);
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
  const zl=`<button type="button" class="c hcard hpet pet-btn" data-a="petc" aria-label="${esc(tx('pet_a'))}"><span id="pet-say" class="pet-say">${tx(greetKey)}</span><span class="pet-stage">${Pet.markup()}</span></button>`;
  const zr=`<div class="hright"><button type="button" class="hnote-l" data-a="to_notes" aria-label="${esc(tx('jt_catatan'))}">${ico('pen')}<b class="hnote-title">${tx('hn_note')}</b>${S.notes.length>0?`<span class="bdg hnote-cnt">${S.notes.length}</span>`:''}${lastN&&lastN.text?`<span class="hnote-snip">${esc(lastN.text.replace(/\s+/g,' ').trim())}</span>`:''}<span class="hcf">${lastN?fmt(lastN.t):`<b style="color:var(--pri)">+ ${tx('j_write')}</b>`}</span></button></div>`;
  const z1=`<div class="htop2">${zl}${zr}</div>`;
  const ds=S.quests.filter(q=>q.type==='daily'), all=ds.flatMap(q=>q.items);
  const yestSnap=getYestSnap();
  if(homeDailyDay==='yesterday'&&!yestSnap)homeDailyDay='today';
  const isYest=homeDailyDay==='yesterday'&&!!yestSnap;
  const dn=isYest?all.filter(i=>yestSnap.items?.[i.id]?.done).length:all.filter(i=>i.done).length;
  const pr=isYest?yestPrioIds(yestSnap):prio();
  const sn=isYest?`<p class="note">${esc(tx('hz_yest_note',yestSnap.date))}</p>`:stNote();
  const yBtn=yestSnap&&all.length?`<button type="button" class="b s${isYest?' on':''}" data-a="dyest" aria-pressed="${isYest}">${tx(isYest?'hz_today_btn':'hz_yest_btn')}</button>`:'';
  const z2=`<section class="c"><div class="zt-top"><h3>${tx('hz_daily')} <button type="button" class="b s" data-a="tutq" data-k="daily" aria-label="?">?</button></h3>${all.length?`<small class="qcard-pct">${dn}/${all.length}</small>`:''}</div>${sn||yBtn?`<div class="zt-meta">${sn||''}${yBtn||''}</div>`:''}`
    +(ds.length?ds.map(q=>(ds.length>1?`<b class="sub">${esc(q.title)}</b>`:'')+(q.items.length?q.items.map(it=>isYest?dRowYest(q,it,yestSnap,pr):dRow(q,it,pr)).join(''):`<p class="note">${tx('hz_noit')}</p><button type="button" class="b s" data-a="toq" data-f="daily" data-q="${q.id}">${tx('hz_open')}</button>`)).join('')
    :`<p class="note">${tx('hz_nod')}</p><button type="button" class="b s p" data-a="newd">${tx('hz_newd')}</button>`)+`</section>`;
  const isMonsterDone=m=>typeof m.done==='boolean'?m.done:m.status==='selesai';
  const isBossDone=q=>{const[pn,pt]=prog(q);return q.done===true||(pt>0&&pn>=pt)||q.doneAt>0||q.status==='selesai'};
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
  const isPrem=typeof isCalendarPremium==='function'&&isCalendarPremium();
  let z4='';
  if(isPrem){
    const items=upcomingAgenda(3);
    const rows=items.map(it=>{
      const badge=it.kind==='event'?`<span class="t ev">${tx('cal_ev_badge')}</span>`:it.kind==='monster'?`<span class="t monster">${tx('cal_mon_badge')}</span>`:`<span class="t dl">${tx('cal_dl_badge')}</span>`;
      const ov=it.overdue?`<span class="t ov">${tx('cal_overdue')}</span>`:'';
      return `<div class="cal-item"><div class="cal-item-top"><span class="cal-item-badges">${badge}${ov}<b>${esc(it.title)}</b></span><small class="note" style="margin:0">${esc(it.date)}${it.time?' · '+esc(it.time)+(it.endTime?'–'+esc(it.endTime):''):''}</small></div></div>`;
    }).join('');
    z4=`<section class="c"><div class="zt"><h3>${tx('hz_agenda')}</h3><button type="button" class="b s" data-a="tocal">${tx('hz_agenda_open')}</button></div>${items.length?rows:`<p class="note">${tx('hz_agenda_empty')}</p>`}</section>`;
  }else{
    const qp=premiumQuoteInfo();
    z4=`<section class="c cal-lock"><div class="zt"><h3>${tx('hz_agenda')}</h3><span class="t prem">${tx('cal_prem_badge')}</span></div><p class="note" style="margin-top:0">${tx('hz_agenda_lock')}</p><p class="note"><b>${tx('cal_lock_ws',qp.price,qp.discountPct)}</b></p><button type="button" class="b s p" data-a="toprem">${tx('cal_go_prem')}</button></section>`;
  }
  return '<div class="home">'+bk+z1+(isPrem?z4+z2+z3:z2+z3+z4)+'</div>'}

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
      const total=(Number(q.menit!==undefined?q.menit:q.minutes)||15)*60;
      const ratio=total>0?Math.max(0,Math.min(1,(sisaMs/1000)/total)):1;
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
  const total=isCountup?0:(Number(q.menit!==undefined?q.menit:q.minutes)||15)*60;
  const ratio=(!isCountup&&total>0)?Math.max(0,Math.min(1,sisa/total)):1;
  const dashOffset=isCountup?'0':(326.73*(1-ratio)).toFixed(2);
  document.body.classList.add('pomo-lock');
  ov.hidden=false;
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
