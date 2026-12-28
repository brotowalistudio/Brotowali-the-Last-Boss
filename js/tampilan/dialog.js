// @tugas: Manajemen dialog modal, riwayat tombol Back, dan kartu tutorial terpusat.
let dlgD=0, cdlgD=0, skip=0, wantF=0, fsDepth=0, qSearch='', nSearch='', doneOpen=null, doneAuto=true, questLim=PAGE, doneLim=PAGE, nLim=PAGE, qSearchTimer=0, nSearchTimer=0, bkHide=false, cbFn=null, historyBackCallbacks=[];
let calFsD=0;
// Membuka mode layar penuh kalender dengan entri riwayat Back — efek: calExpanded=true & body.cal-fs
function enterCalFs(){if(typeof calExpanded==='undefined'||calExpanded)return;calExpanded=true;if(skip>0)wantF++;else if(hp({calFs:1}))calFsD++;document.body.classList.add('cal-fs')}
// Menutup mode layar penuh kalender dan menyinkronkan langkah mundur riwayat Back.
function exitCalFs(){const wasOpen=typeof calExpanded!=='undefined'&&calExpanded;if(typeof calExpanded!=='undefined')calExpanded=false;document.body.classList.remove('cal-fs');if(!wasOpen)return;if(calFsD>0){calFsD--;hback()}else if(wantF>0)wantF--}
// Membuka dialog konfirmasi dengan entri riwayat Back — efek: tampilkan #cdlg
function showC(){const d=$('#cdlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({cdlg:1}))cdlgD++}}
function askConfirm(msg,fn,yesLbl){const d=$('#cdlg');d.classList.remove('tut');cbFn=fn;d.innerHTML=`<p class="cm">${esc(msg)}</p><div class="acts"><button type="button" class="b" data-a="no">${tx('cancel')}</button><button type="button" class="b p" data-a="yes">${esc(yesLbl||tx('yes'))}</button></div>`;showC()}
// Menutup dialog konfirmasi dan menjalankan aksi setelah riwayat browser tersinkron.
function closeC(run){const c=$('#cdlg'),f=cbFn;cbFn=null;c.classList.remove('tut');c.oncancel=null;if(c.open)c.close();if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--;if(run&&f)afterHistoryBack(f)}
$('#cdlg').addEventListener('close',()=>{const c=$('#cdlg');if(c.open)return;cbFn=null;c.classList.remove('tut');c.oncancel=null;if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--});
$('#busyDlg').addEventListener('cancel',e=>e.preventDefault());
const hp=s=>{try{history.pushState(s,'');return true}catch(e){return false}};
// Menjadwalkan satu langkah mundur pada riwayat browser sambil menandai popstate yang tertunda.
function hback(){skip++;try{history.back()}catch(e){skip=Math.max(0,skip-1);flushHistoryBackCallbacks()}}
// Menjalankan callback langsung atau menahannya hingga seluruh popstate penutupan selesai.
function afterHistoryBack(fn){if(typeof fn!=='function')return;if(skip>0)historyBackCallbacks.push(fn);else fn()}
// Mengosongkan callback navigasi setelah semua langkah riwayat tertunda selesai.
function flushHistoryBackCallbacks(){if(skip!==0||!historyBackCallbacks.length)return;const callbacks=historyBackCallbacks;historyBackCallbacks=[];callbacks.forEach(fn=>fn())}
// Membuka dialog utama dengan entri riwayat Back — efek: tampilkan #dlg
function showD(html){const d=$('#dlg');if(typeof html==='string')d.innerHTML=html;if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({dlg:1}))dlgD++}}
// Menutup dialog utama dan menjalankan callback opsional setelah popstate penutupan selesai.
function closeD(onAfterClose){const d=$('#dlg');if(d.open)d.close();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--;if(typeof pendingBackgroundRender!=='undefined'&&pendingBackgroundRender&&typeof isModalOrInputActive==='function'&&!isModalOrInputActive())render();if(typeof onAfterClose==='function')afterHistoryBack(onAfterClose)}
$('#dlg').addEventListener('close',()=>{abandonNoteEdit();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--});
$('#phlb').addEventListener('click',e=>{if(e.target.id==='phlb')e.currentTarget.close()});
window.addEventListener('popstate',()=>{
  if(skip>0){skip--;if(wantF>0){wantF--;if($('#cdlg').open){if(hp({cdlg:1}))cdlgD++}else if($('#dlg').open){if(hp({dlg:1}))dlgD++}else if(fsDepth>0){if(hp({fs:fsDepth}))fsDepth++}else if(typeof calExpanded!=='undefined'&&calExpanded){if(hp({calFs:1}))calFsD++}}if(skip===0)flushHistoryBackCallbacks();return}
  if(cdlgD>0||$('#cdlg').open){cdlgD=0;closeC(0);return}
  if(dlgD>0){dlgD=0;const d=$('#dlg');if(d.open)d.close();return}
  if(fs&&fsDepth>0){fsDepth--;fsPop()}
  else if(calFsD>0||(typeof calExpanded!=='undefined'&&calExpanded)){calFsD=0;if(typeof calExpanded!=='undefined')calExpanded=false;document.body.classList.remove('cal-fs');render();return}});

const TUTORIAL_TIPS=['home','quest','shop','perjalanan','profil','pengaturan','labos','relik','coin','gm'];
// Helper label tombol tutorial dengan fallback aman bila kunci bahasa belum tersedia.
function tutLabel(k,fb){const v=typeof tx==='function'?tx(k):'';return v&&v!==k?v:fb}
// Sumber tunggal 21 deck (36 slide) dengan kontrak key <id>_<N>_t dan <id>_<N>_b.
const TUTORIAL_DECKS=Object.freeze({
  home:6,hierarchy:3,quest:1,coin:1,monster:2,daily:2,link:1,
  shop:3,shop_manage:2,shop_infl:1,kurs_advice:1,bonus_wait:1,lock_edit:1,
  labos:1,relik:1,perjalanan:1,notes:1,story:1,profil:1,
  calendar:3,backup:2
});
const AUTO_TUTORIAL_DECKS=Object.freeze(['home','hierarchy','monster','daily','shop','backup']);
let _tutSuppressUntil=0;
// Membuka deck tutorial terpusat berdasarkan id dan jumlah slide resmi; opts diteruskan ke maybeShowTutorial.
function openTutorialDeck(id,opts={}){
  const count=TUTORIAL_DECKS[id];
  if(!count)return false;
  const isManual=Boolean(opts.force||opts.manual);
  if(!isManual&&Date.now()<_tutSuppressUntil)return false;
  const slides=[];
  for(let i=1;i<=count;i++){
    const s={t:tx(id+'_'+i+'_t'),b:tx(id+'_'+i+'_b')};
    if(id==='shop'&&i===2){
      s.cta={label:tx('tut_shop_cta'),onClick:()=>{
        _tutSuppressUntil=Date.now()+600;
        if(typeof fs!=='undefined'&&fs)fsClear();
        tab='shop';shTab='atur';render();
      }};
    }else if(id==='home'&&i===6){
      s.cta={label:tx('tut_home_guide_cta'),onClick:()=>{
        _tutSuppressUntil=Date.now()+600;
        if(typeof fs!=='undefined'&&fs)fsClear();
        draft=null;tab='pengaturan';setTab='bantuan';render();
        const el=document.getElementById('help-full-guide');
        if(el){el.open=true;if(typeof el.scrollIntoView==='function')el.scrollIntoView({behavior:'smooth',block:'start'});}
      }};
    }
    slides.push(s);
  }
  const after=opts.noGate?null:(opts.onAfterClose||null);
  return maybeShowTutorial(id,after,{...opts,slides});
}
// Menampilkan kartu tutorial (tunggal atau multi-slide) di atas dialog bila perlu; opts: { slides:[{t,b,cta?}], force, manual, allowFs, allowOverDlg }.
function maybeShowTutorial(key,onAfterClose,opts={}){
  if(!key||typeof S==='undefined'||!S?.prefs)return false;
  if(!TUTORIAL_DECKS[key]&&typeof TUTORIAL_KEYS!=='undefined'&&!TUTORIAL_KEYS.includes(key))return false;
  if(!Array.isArray(S.prefs.tutSeen))S.prefs.tutSeen=[];
  const isManual=Boolean(opts.force||opts.manual);
  if(!isManual&&S.prefs.tutSeen.includes(key))return false;
  const c=$('#cdlg'), d=$('#dlg');
  if(!c||c.open||(!isManual&&!opts.allowOverDlg&&d?.open)||(typeof fs!=='undefined'&&fs&&!isManual&&opts.allowFs!==true))return false;
  const slides=Array.isArray(opts.slides)&&opts.slides.length?opts.slides:[{t:tx('tut_'+key+'_t'),b:tx('tut_'+key+'_b')}];
  if(!S.prefs.tutSeen.includes(key)){
    S.prefs.tutSeen=[...new Set([...S.prefs.tutSeen,key])];
    if(typeof saveSoon==='function')saveSoon();else if(typeof save==='function')save();
  }
  let idx=0, closed=false;
  const finish=()=>{if(closed)return;closed=true;if(typeof onAfterClose==='function')onAfterClose()};
  const draw=()=>{
    const s=slides[idx], total=slides.length, isFirst=idx===0, isLast=idx===total-1;
    const dots=total>1?`<div class="tut-dots" aria-hidden="true">${slides.map((_,i)=>`<span class="tut-dot${i===idx?' on':''}"></span>`).join('')}</div>`:'';
    const cta=s.cta&&s.cta.label?`<div class="tut-cta"><button type="button" class="b" data-tut-cta="1">${esc(s.cta.label)}</button></div>`:'';
    const nav=total>1
      ?`<div class="acts tut-nav">${isFirst?`<button type="button" class="b" data-tut-skip="1">${esc(tutLabel('tut_skip','Lewati'))}</button>`:`<button type="button" class="b" data-tut-prev="1">${esc(tutLabel('tut_prev','Kembali'))}</button>`}${isLast?`<button type="button" class="b p" data-a="yes">${esc(tutLabel('tut_ok','Oke, paham'))}</button>`:`<button type="button" class="b p" data-tut-next="1">${esc(tutLabel('tut_next','Lanjut'))}</button>`}</div>`
      :`<div class="acts"><button type="button" class="b p" data-a="yes">${esc(tutLabel('tut_ok','Oke, paham'))}</button></div>`;
    c.innerHTML=`<div class="tut-box"><h2 style="margin:0 0 8px;font-size:1.1rem">${esc(s.t||'')}</h2><p class="cm" style="margin:0 0 12px">${esc(s.b||'')}</p>${cta}${dots}${nav}</div>`;
    const btnPrev=c.querySelector('[data-tut-prev]');if(btnPrev)btnPrev.onclick=()=>{if(idx>0){idx--;draw()}};
    const btnNext=c.querySelector('[data-tut-next]');if(btnNext)btnNext.onclick=()=>{if(idx<total-1){idx++;draw()}};
    const btnSkip=c.querySelector('[data-tut-skip]');if(btnSkip)btnSkip.onclick=()=>{closed=true;closeC(0)};
    const btnCta=c.querySelector('[data-tut-cta]');if(btnCta)btnCta.onclick=()=>{closed=true;if(!S.prefs.tutSeen.includes(key))S.prefs.tutSeen=[...new Set([...S.prefs.tutSeen,key])];if(typeof save==='function')save();const fn=s.cta&&s.cta.onClick;cbFn=null;closeC(0);if(typeof fn==='function')afterHistoryBack(fn)};
  };
  cbFn=finish;
  c.classList.add('tut');
  draw();
  c.oncancel=e=>{e.preventDefault();closeC(1)};
  showC();
  return true;
}
// Memformat ringkasan status dan durasi aktif untuk opsi konflik sesi fokus Monster.
function formatSessionChoiceLabel(side,minutes,isEn){
  const sec=Math.max(0,typeof durasiAktifMonster==='function'?durasiAktifMonster({type:'monster',...side,menit:minutes},Date.now()):0);
  const mm=String(Math.floor(sec/60)).padStart(2,'0');
  const ss=String(Math.floor(sec%60)).padStart(2,'0');
  const st=side?.statusSesi==='running'?(isEn?'Running':'Berjalan'):side?.statusSesi==='paused'?(isEn?'Paused':'Dijeda'):(isEn?'Not started':'Belum mulai');
  return`${st} ${mm}:${ss}`;
}
// Menampilkan dialog pilihan singkat saat kedua perangkat sama-sama mengubah sesi fokus Monster.
function maybeShowSessionConflict(){
  const item=typeof AccountManager!=='undefined'&&typeof AccountManager.getPendingSessionConflict==='function'?AccountManager.getPendingSessionConflict():null;
  const c=$('#cdlg');
  if(!item||!c||c.open)return false;
  const isEn=typeof S!=='undefined'&&S.lang==='en';
  const labelLocal=formatSessionChoiceLabel(item.local,item.minutes,isEn);
  const labelRemote=formatSessionChoiceLabel(item.remote,item.minutes,isEn);
  c.classList.remove('tut');
  cbFn=null;
  c.innerHTML=`<h2 style="margin:0 0 8px;font-size:1.1rem">${isEn?'Focus session conflict':'Sesi fokus bentrok'}</h2><p class="cm" style="margin:0 0 12px">${isEn?`Both devices changed the focus session for "${esc(item.title)}".`:`Kedua perangkat mengubah sesi fokus untuk "${esc(item.title)}".`}</p><div class="acts"><button type="button" class="b p" data-a="sc-local" data-q="${esc(item.questId)}">${isEn?'Use this device':'Pakai perangkat ini'} · ${esc(labelLocal)}</button><button type="button" class="b" data-a="sc-remote" data-q="${esc(item.questId)}">${isEn?'Use cloud':'Pakai cloud'} · ${esc(labelRemote)}</button><button type="button" class="b" data-a="sc-later">${isEn?'Later':'Nanti'}</button></div>`;
  c.oncancel=e=>{e.preventDefault();closeC(0)};
  showC();
  return true;
}
// Alias kompatibilitas untuk memanggil maybeShowTutorial — input: tipId
function triggerTip(tipId){return maybeShowTutorial(tipId==='gear'?'pengaturan':tipId)}
