// @tugas: Penanganan aksi klik pengguna melalui atribut data-a
function readBackupFile(file){
  if(typeof file.text==='function')return file.text();
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||''));
    reader.onerror=()=>reject(reader.error||new Error('Could not read backup file.'));
    reader.readAsText(file);
  });
}
async function shareBackupWithWeb(json,filename,nativeError){
  try{
    if(typeof File!=='function')throw new Error('File API tidak tersedia.');
    const file=new File([json],filename,{type:'application/json'});
    if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function'||!navigator.canShare({files:[file]})){
      throw new Error('Web Share API tidak mendukung berbagi file.');
    }
    await navigator.share({files:[file],title:tx('d_share_title')});
  }catch(error){
    if(error?.name==='AbortError')throw error;
    const primary=String(nativeError?.message||nativeError||'unknown error');
    const fallback=String(error?.message||error||'unknown error');
    throw new Error(`Capacitor export failed: ${primary}; Web Share fallback failed: ${fallback}`);
  }
}
async function shareMarkdownFile(md,filename,title){
  if(window.Capacitor?.isNativePlatform?.()){
    try{
      const filesystem=getFilesystemPlugin(),share=getSharePlugin();
      if(!filesystem||!share)throw new Error('Capacitor Filesystem/Share plugin tidak tersedia.');
      await filesystem.writeFile({path:filename,data:md,directory:'CACHE',encoding:'utf8'});
      const {uri}=await filesystem.getUri({path:filename,directory:'CACHE'});
      await share.share({title:filename,files:[uri],dialogTitle:title||filename});
    }catch(error){
      const msg=String(error?.message||error||'');
      if(error?.name==='AbortError'||/cancel|abort|dismiss/i.test(msg))return;
      console.error('BTLB native markdown share failed',error);
      toast(tx('st_share_fail'));
    }
    return;
  }
  try{
    if(typeof File==='function'&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'){
      const file=new File([md],filename,{type:'text/markdown;charset=utf-8'});
      if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title});return}
    }
    if(typeof navigator.share==='function'){await navigator.share({title,text:md});return}
  }catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(md);toast(tx('st_share_fb'))}
  catch(e){try{const a=document.createElement('textarea');a.value=md;document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();toast(tx(ok?'st_share_fb':'st_share_fail'))}catch(_){toast(tx('st_share_fail'))}}
}
async function saveMarkdownFile(md,filename,title){
  if(window.Capacitor?.isNativePlatform?.()){
    try{
      const filesystem=getFilesystemPlugin();
      if(!filesystem)throw new Error('Capacitor Filesystem plugin tidak tersedia.');
      await filesystem.writeFile({path:'BTLB/'+filename,data:md,directory:'DOCUMENTS',encoding:'utf8',recursive:true});
      toast(`${tx('st_dl_ok')} (Documents/BTLB/${filename})`);
      return;
    }catch(error){
      console.error('BTLB native markdown save failed',error);
      const share=getSharePlugin();
      if(share){
        toast(`Gagal simpan ke Documents (${error?.message||'izin ditolak'}), membuka Share...`);
        await shareMarkdownFile(md,filename,title);
      }else{
        toast(`Gagal simpan ke Documents: ${error?.message||'error'}`);
      }
      return;
    }
  }
  const blob=new Blob([md],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast(tx('st_dl_ok'));
}
// Menampilkan pilihan resolusi konflik akun yang ditemukan saat login atau pemulihan sesi.
function showAccountConflict(result){
  pendingAccountConflict=result;
  $('#dlg').innerHTML=`<h2>${tx('acc_conflict_title')}</h2><p class="cm">${tx('acc_conflict_message')}</p><div class="acts"><button type="button" class="b" data-a="account-conflict-cancel">${tx('cancel')}</button><button type="button" class="b" data-a="account-resolve" data-mode="merge">${tx('acc_merge')}</button><button type="button" class="b p" data-a="account-resolve" data-mode="replace">${tx('acc_replace')}</button></div>`;
  showD();
}
// Membuat isi dialog penghapusan wadah dengan dua pilihan tindakan yang konsisten.
function containerDeleteChoicesMarkup(q){
  const typeLabel=tx(q.type==='bos'?'tp_bos':q.type==='mini'?'tp_mini':'q_container_elite');
  return `<h2>${tx('q_delete_container_title')}</h2><p class="cm">${tx('q_delete_container_message')}</p><div class="acts"><button type="button" class="b" data-a="delete-container-only" data-q="${esc(q.id)}">${tx('q_delete_container_only',esc(typeLabel))}</button><button type="button" class="b p" data-a="delete-container-all" data-q="${esc(q.id)}">${tx('q_delete_container_all')}</button></div>`;
}
// Membuka gerbang LABOS atau form LABOS aktif setelah kartu tutorial ditutup.
function openLabosGateOrForm(){
  if(!chapterAktif()){
    $('#dlg').innerHTML=`<p class="cm">${esc(tx('rt_q_labos'))}</p><div class="acts"><button type="button" class="b" data-a="lb_gate_no">${esc(tx('gate_no'))}</button><button type="button" class="b p" data-a="lb_gate_yes">${esc(tx('gate_yes'))}</button></div>`;
    showD();
    return;
  }
  const ch=chapterAktif();lbd=null;
  fsShow({k:'labos',photoIds:[...(ch?.photoIds||[])],photoBase:[...(ch?.photoIds||[])],photoAdded:[]});
}
// Membuka gerbang Relic atau layar tiga slot setelah kartu tutorial ditutup.
function openRelikGateOrList(){
  if(!(S.relik||[]).length){
    $('#dlg').innerHTML=`<p class="cm">${esc(tx('rt_q_relik'))}</p><div class="acts"><button type="button" class="b" data-a="rl_gate_no">${esc(tx('gate_no'))}</button><button type="button" class="b p" data-a="rl_gate_yes">${esc(tx('gate_yes'))}</button></div>`;
    showD();
    return;
  }
  lbd=null;fsShow({k:'reliks'});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  const d=b.dataset, q=Q(d.q);
  if(d.a==='reloadApp'){location.reload();return}
  if(bootFailed){if(d.a==='retrydb')boot();return}
  switch(d.a){
    case 'retrySave':retrySave();break;
    case 'home':leave();if(typeof navStack!=='undefined')navStack.length=0;tab='home';render();break; // tombol menu Beranda
    case 'tab':if(d.k==='pengaturan'&&tab==='pengaturan')return;leave();if(typeof navStack!=='undefined')navStack.length=0;if(d.k!=='pengaturan')draft=null;if(d.k==='perjalanan'&&tab!=='perjalanan'){jTab='daily';cbDay=0;jMenuOpen=false;}tab=d.k;render();if(tab==='quest'&&qTab==='calendar'&&typeof syncCalendarIfReady==='function')syncCalendarIfReady();if(typeof openTutorialDeck==='function'&&d.k==='shop')openTutorialDeck('shop');break;
    case 'coininfo':if(typeof openTutorialDeck==='function')openTutorialDeck('coin',{force:true});break;
    case 'tutq':if(typeof openTutorialDeck==='function'&&d.k)openTutorialDeck(d.k,{force:true,allowFs:true,allowOverDlg:d.over==='1',noGate:d.nogate==='1'});break;
    case 'open-guide':if(typeof _tutSuppressUntil!=='undefined')_tutSuppressUntil=Date.now()+600;leave();if(typeof navStack!=='undefined')navStack.length=0;if(typeof fs!=='undefined'&&fs)fsClear();draft=null;tab='pengaturan';setTab='bantuan';render();{const el=document.getElementById('help-full-guide');if(el){el.open=true;if(typeof el.scrollIntoView==='function')el.scrollIntoView({behavior:'smooth',block:'start'});}}break;
    case 'toq':leave();filter=d.f;if(typeof navStack!=='undefined')navStack=d.q&&d.f!=='daily'?[d.q]:[];if(d.q&&d.f==='daily')open.add(d.q);if(q&&(q.type==='bos'||q.type==='mini'))Pet.markFocus();tab='quest';render();break;
    case 'newd':openQ(null,{type:'daily',lockType:true});break;
    case 'dyest':if(getYestSnap()){homeDailyDay=homeDailyDay==='yesterday'?'today':'yesterday'}else{homeDailyDay='today'}render();break;
    case 'qtab':if(['list','calendar'].includes(d.k)){qTab=d.k;if(qTab!=='calendar'){if(typeof exitCalFs==='function')exitCalFs();else if(typeof calExpanded!=='undefined'){calExpanded=false;document.body.classList.remove('cal-fs')}}render();if(qTab==='calendar'&&typeof syncCalendarIfReady==='function')syncCalendarIfReady()}break;
    case 'toshop':if(fs)fsClear();leave();if(typeof navStack!=='undefined')navStack.length=0;tab='shop';render();break;
    case 'tocal':if(fs)fsClear();leave();if(typeof navStack!=='undefined')navStack.length=0;tab='quest';qTab='calendar';render();if(typeof syncCalendarIfReady==='function')syncCalendarIfReady();break;
    case 'calmode':if(typeof calView!=='undefined'){calView=d.v==='day'?'day':'month';render()}break;
    case 'calfs':if(typeof calExpanded!=='undefined'){if(calExpanded){if(typeof exitCalFs==='function')exitCalFs();else{calExpanded=false;document.body.classList.remove('cal-fs')}}else{if(typeof enterCalFs==='function')enterCalFs();else{calExpanded=true;document.body.classList.add('cal-fs')}}render()}break;
    case 'calics':{
      const raw=d.k==='event'?(Array.isArray(S.events)?S.events.find(e=>e.id===d.i):null):Q(d.i);
      if(raw&&typeof downloadIcs==='function'){
        const payload=d.k==='deadline'?{...raw,date:d.d||calSel||raw.deadline}:raw;
        downloadIcs(payload);
      }
      break;
    }
    case 'calprev':if(typeof calView!=='undefined'&&calView==='day'){const[y,m,dd]=calSel.split('-').map(Number);const dt=new Date(y,m-1,dd-1);calYr=dt.getFullYear();calMo=dt.getMonth();calSel=calYr+'-'+pad(calMo+1)+'-'+pad(dt.getDate())}else{calMo--;if(calMo<0){calMo=11;calYr--}}render();break;
    case 'calnext':if(typeof calView!=='undefined'&&calView==='day'){const[y,m,dd]=calSel.split('-').map(Number);const dt=new Date(y,m-1,dd+1);calYr=dt.getFullYear();calMo=dt.getMonth();calSel=calYr+'-'+pad(calMo+1)+'-'+pad(dt.getDate())}else{calMo++;if(calMo>11){calMo=0;calYr++}}render();break;
    case 'caltod':{const n=new Date();calYr=n.getFullYear();calMo=n.getMonth();calSel=today();render();break}
    // Membuka dialog info singkat perbedaan Monster (Task) dan Event (Acara) di Kalender
    case 'calinfo':{
      showD(`<div class="cal-info-box">
        <h3>${esc(tx('cal_info_t'))}</h3>
        <div class="cal-info-row"><span class="t monster">${tx('cal_mon_badge')}</span><p>${esc(tx('cal_info_task_d'))}</p></div>
        <div class="cal-info-row"><span class="t ev">${tx('cal_ev_badge')}</span><p>${esc(tx('cal_info_ev_d'))}</p></div>
        <p class="note">${esc(tx('cal_info_tip'))}</p>
        <button type="button" class="b p" style="width:100%" onclick="closeD()">${esc(tx('tut_ok'))}</button>
      </div>`);
      break;
    }
    // Membuka popup aksi item agenda kalender dengan hirarki tombol utama dan aksi sekunder tenang
    case 'calitem':{
      const kind=d.k||'monster', id=d.i||'', dt=d.d||calSel;
      const raw=kind==='event'?(Array.isArray(S.events)?S.events.find(e=>e.id===id):null):Q(id);
      if(!raw)break;
      const isNative=typeof Capacitor!=='undefined'&&typeof Capacitor.isNativePlatform==='function'&&Capacitor.isNativePlatform();
      const done=!!(raw.done||raw.status==='selesai');
      const overdue=dt<today()&&!done;
      const badge=kind==='event'?`<span class="t ev">${tx('cal_ev_badge')}</span>`:kind==='monster'?`<span class="t monster">${tx('cal_mon_badge')}</span>`:`<span class="t dl">${tx('cal_dl_badge')}</span>`;
      const timeStr=raw.time?`${esc(raw.time)}${raw.endTime?'–'+esc(raw.endTime):''}`:'';
      const icsBtn=!isNative?`<button type="button" class="b" onclick="closeD()" data-a="calics" data-k="${esc(kind)}" data-i="${esc(id)}" data-d="${esc(dt)}">${tx('cal_export_ics')}</button>`:'';
      const shiftHtml=overdue?`<button type="button" class="b s" onclick="closeD()" data-a="qshift" data-k="${kind==='event'?'event':'quest'}" data-i="${esc(id)}" data-d="today">${tx('cal_shift_today')}</button><button type="button" class="b s" onclick="closeD()" data-a="qshift" data-k="${kind==='event'?'event':'quest'}" data-i="${esc(id)}" data-d="tmrw">${tx('cal_shift_tmrw')}</button>`:'';
      let mainBtns='', secBtns='';
      if(kind==='monster'){
        if(!done){
          const isPaused=raw.statusSesi==='paused';
          mainBtns+=`<button type="button" class="b p" onclick="closeD()" data-a="${isPaused?'mresume':'mstart'}" data-q="${esc(id)}">${tx(isPaused?'m_resume':'m_start')}</button>`;
        }
        mainBtns+=`<button type="button" class="b" onclick="closeD()" data-a="edq" data-q="${esc(id)}" data-date="${esc(dt)}">${tx('edit')}</button>${icsBtn}`;
        secBtns+=shiftHtml+`<button type="button" class="b s cal-act-del" onclick="closeD()" data-a="caldel" data-k="monster" data-i="${esc(id)}" data-d="${esc(dt)}">${tx('del')}</button>`;
      }else if(kind==='event'){
        mainBtns+=`<button type="button" class="b p" onclick="closeD()" data-a="edev" data-i="${esc(id)}" data-date="${esc(dt)}">${tx('edit')}</button>${icsBtn}`;
        secBtns+=shiftHtml+`<button type="button" class="b s cal-act-del" onclick="closeD()" data-a="caldel" data-k="event" data-i="${esc(id)}" data-d="${esc(dt)}">${tx('del')}</button>`;
      }else{
        mainBtns+=`<button type="button" class="b p" onclick="closeD()" data-a="edq" data-q="${esc(id)}" data-date="${esc(dt)}">${tx('edit')}</button>${icsBtn}`;
        if(shiftHtml)secBtns+=shiftHtml;
      }
      showD(`<div class="cal-act-sheet">
        <div class="cal-act-head">${badge}<div><b>${esc(raw.title)}</b><small>${esc(dt)}${timeStr?' · '+timeStr:''}</small></div></div>
        <div class="cal-act-list">${mainBtns}</div>
        ${secBtns?`<div class="cal-act-sec">${secBtns}</div>`:''}
      </div>`);
      break;
    }
    case 'calsel':if(d.d){calSel=d.d;const[y,m]=d.d.split('-').map(Number);if(y&&m){calYr=y;calMo=m-1}render()}break;
    case 'qshift':if(shiftSchedule(d.k,d.i,d.d))render();break;
    case 'newev':openEv(null,calSel);break;
    case 'edev':{const ev=(S.events||[]).find(x=>x.id===d.i);if(ev)openEv(ev,null,d.date);break}
    case 'evrecf':if(fs?.k==='event'){fsRead();fs.d.recFreq=d.k||'none';if(fs.d.recFreq==='weekly'&&!(fs.d.recDays||[]).length){const base=fs.d.date||today();const[by,bm,bd]=base.split('-').map(Number);fs.d.recDays=[new Date(by,bm-1,bd).getDay()]}if(fs.d.recFreq==='monthly'&&!fs.d.recDom){fs.d.recDom=String(Number((fs.d.date||today()).slice(8,10))||1)}render()}break;
    case 'evrecdow':if(fs?.k==='event'){fsRead();const n=Number(d.d);if(Number.isInteger(n)&&n>=0&&n<=6){if(!Array.isArray(fs.d.recDays))fs.d.recDays=[];if(fs.d.recDays.includes(n))fs.d.recDays=fs.d.recDays.filter(x=>x!==n);else fs.d.recDays=[...fs.d.recDays,n].sort((a,b)=>a-b)}render()}break;
    case 'caldel':{
      if(d.k==='event'){
        const ev=(S.events||[]).find(x=>x.id===d.i);if(!ev)break;
        if(typeof isEventRecurringSeries==='function'&&isEventRecurringSeries(ev)){
          window._pendingRecDel={kind:'event',id:ev.id,occDate:d.d||ev.date,fromFs:false};
          $('#dlg').innerHTML=`<h2>${tx('rec_del_title')}</h2><p class="cm">${tx('rec_del_msg')}</p><div class="acts"><button type="button" class="b" data-a="recdel-cancel">${tx('cancel')}</button><button type="button" class="b" data-a="recdel-one">${tx('rec_only_this')}</button><button type="button" class="b p" data-a="recdel-all">${tx('rec_all_series')}</button></div>`;
          showD();
        }else{
          askConfirm(tx('ev_delq'),()=>{deleteEventSeries(ev.id);toast(tx('ev_deleted'));render()});
        }
      }else if(d.k==='monster'){
        const qm=Q(d.i);if(!qm)break;
        if(qm.recurrence&&qm.recurrence.freq&&qm.recurrence.freq!=='none'){
          window._pendingRecDel={kind:'monster',id:qm.id,occDate:d.d||qm.scheduledDate,seriesId:qm.recurrence.seriesId||'',fromFs:false};
          $('#dlg').innerHTML=`<h2>${tx('rec_del_title')}</h2><p class="cm">${tx('rec_del_msg')}</p><div class="acts"><button type="button" class="b" data-a="recdel-cancel">${tx('cancel')}</button><button type="button" class="b" data-a="recdel-one">${tx('rec_only_this')}</button><button type="button" class="b p" data-a="recdel-all">${tx('rec_all_series')}</button></div>`;
          showD();
        }else{
          askConfirm(tx('d_c1'),()=>{delQuest(qm.id);syncTodayLog();commit()});
        }
      }
      break;
    }
    case 'delev':{
      const ev=(S.events||[]).find(x=>x.id===d.i);if(!ev)break;
      if(typeof isEventRecurringSeries==='function'&&isEventRecurringSeries(ev)){
        window._pendingRecDel={kind:'event',id:ev.id,occDate:d.d||fs?.occDate||ev.date,fromFs:true};
        $('#dlg').innerHTML=`<h2>${tx('rec_del_title')}</h2><p class="cm">${tx('rec_del_msg')}</p><div class="acts"><button type="button" class="b" data-a="recdel-cancel">${tx('cancel')}</button><button type="button" class="b" data-a="recdel-one">${tx('rec_only_this')}</button><button type="button" class="b p" data-a="recdel-all">${tx('rec_all_series')}</button></div>`;
        showD();
      }else{
        askConfirm(tx('ev_delq'),()=>{deleteEventSeries(ev.id);fsClose();toast(tx('ev_deleted'))});
      }
      break;
    }
    case 'recedit-cancel':window._pendingRecEdit=null;closeD();break;
    case 'recedit-one':{
      const p=window._pendingRecEdit;window._pendingRecEdit=null;closeD();
      if(!p)break;
      if(p.kind==='event'){applyEventEditSingleDate(p.id,p.occDate,p.data);calSel=p.data.date||p.occDate;toast(tx('ev_saved'))}
      else if(p.kind==='monster'){applyMonsterEditSingleDate(p.id,p.occDate,p.data);if(p.data.scheduledDate)calSel=p.data.scheduledDate}
      fsClose();render();break;
    }
    case 'recedit-all':{
      const p=window._pendingRecEdit;window._pendingRecEdit=null;closeD();
      if(!p)break;
      if(p.kind==='event'){applyEventEditSeries(p.id,p.data);toast(tx('ev_saved'))}
      else if(p.kind==='monster'){applyMonsterEditSeries(p.id,p.data)}
      fsClose();render();break;
    }
    case 'recdel-cancel':window._pendingRecDel=null;closeD();break;
    case 'recdel-one':{
      const p=window._pendingRecDel;window._pendingRecDel=null;closeD();
      if(!p)break;
      if(p.kind==='event'){deleteEventSingleDate(p.id,p.occDate);toast(tx('ev_deleted'))}
      else if(p.kind==='monster'){deleteMonsterSingleDate(p.id,p.occDate);syncTodayLog()}
      if(p.fromFs)fsClose();else render();
      break;
    }
    case 'recdel-all':{
      const p=window._pendingRecDel;window._pendingRecDel=null;closeD();
      if(!p)break;
      if(p.kind==='event'){deleteEventSeries(p.id);toast(tx('ev_deleted'))}
      else if(p.kind==='monster'){if(p.seriesId)deleteMonsterSeries(p.seriesId);else delQuest(p.id);syncTodayLog()}
      if(p.fromFs)fsClose();else render();
      break;
    }
    case 'schedm':openQ(null,{type:'monster',scheduledDate:calSel});break;
    case 'qrecf':if(fs?.k==='quest'){fsRead();fs.d.recFreq=d.k||'none';if(fs.d.recFreq==='weekly'&&!fs.d.recDays.length){const base=fs.d.scheduledDate||today();const[by,bm,bd]=base.split('-').map(Number);fs.d.recDays=[new Date(by,bm-1,bd).getDay()]}if(fs.d.recFreq==='monthly'&&!fs.d.recDom){fs.d.recDom=String(Number((fs.d.scheduledDate||today()).slice(8,10))||1)}render()}break;
    case 'qrecdow':if(fs?.k==='quest'){fsRead();const n=Number(d.d);if(Number.isInteger(n)&&n>=0&&n<=6){if(fs.d.recDays.includes(n))fs.d.recDays=fs.d.recDays.filter(x=>x!==n);else fs.d.recDays=[...fs.d.recDays,n].sort((a,b)=>a-b)}render()}break;
    case 'qrecstop':if(fs?.k==='quest'&&d.s){stopRecurrence(d.s);fs.d.recFreq='none';fs.d.recDays=[];fs.d.recDom='';fs.d.recUntil='';fs.d.seriesId='';save();toast(tx('qs_rec_stopped'));render()}break;
    case 'newb':openQ(null,{type:'bos'});break;
    case 'newm':openQ(null,{type:'monster',lockType:true});break;
    case 'bkx':bkHide=true;render();break;
    case 'onb_hide':S.prefs.onbHide=true;save();render();break;
    case 'onb_seed':{
      const hasD=S.quests.some(q=>q.type==='daily'),hasM=S.quests.some(q=>q.type==='monster'),hasChain=S.quests.some(q=>q.type==='bos'||q.type==='mini'||q.type==='elite');
      if(hasD&&hasM&&hasChain)break;
      if(!hasD){
        const dq={id:uid(),title:tx('onb_ex_daily_t'),note:'',type:'daily',parentId:null,tautan:null,status:'belum',isLocked:false,aturanLama:false,items:['onb_ex_d1','onb_ex_d2','onb_ex_d3'].map(k=>({id:uid(),text:tx(k),done:false,paid:false,coins:Economy.RULES.daily.nonPriorityCoin,star:false,pri:false,sb:false,aturanLama:false}))};
        normItems(dq);
        S.quests.unshift(dq);
      }
      if(!hasM){
        S.quests.unshift({id:uid(),title:tx('onb_ex_mon_t'),note:'',type:'monster',parentId:null,tautan:null,status:'belum',aturanLama:false,items:[],deadline:'',menit:defaultRules().itemDefaultMinutes,kesulitan:'easy',sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',done:false,paid:false});
      }
      if(!hasChain&&!hasM){
        const mDef=defaultRules().itemDefaultMinutes;
        const bos={id:uid(),title:tx('onb_ex_bos_t'),note:'',type:'bos',parentId:null,tautan:null,status:'belum',isLocked:false,aturanLama:false,items:[],deadline:''};
        const mini={id:uid(),title:tx('onb_ex_mini_t'),note:'',type:'mini',parentId:bos.id,tautan:null,status:'belum',isLocked:false,aturanLama:false,items:[],deadline:''};
        const elite={id:uid(),title:tx('onb_ex_elite_t'),note:'',type:'elite',parentId:mini.id,tautan:null,status:'belum',isLocked:false,aturanLama:false,items:[],deadline:''};
        const cm1={id:uid(),title:tx('onb_ex_cm1_t'),note:'',type:'monster',parentId:elite.id,tautan:null,status:'belum',isLocked:false,aturanLama:false,items:[],deadline:'',menit:mDef,kesulitan:'easy',sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',done:false,paid:false};
        const cm2={id:uid(),title:tx('onb_ex_cm2_t'),note:'',type:'monster',parentId:elite.id,tautan:null,status:'belum',isLocked:false,aturanLama:false,items:[],deadline:'',menit:mDef,kesulitan:'easy',sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',done:false,paid:false};
        S.quests.unshift(bos,mini,elite,cm1,cm2);
      }
      toast(tx('onb_seed_ok'));save();render();break;
    }
    case 'bkgo':leave();setTab='data';tab='pengaturan';render();break;
    case 'labos':
      if(typeof openTutorialDeck==='function'){
        if(!openTutorialDeck('labos',{onAfterClose:openLabosGateOrForm}))openLabosGateOrForm();
      }else openLabosGateOrForm();
      break;
    case 'lb_gate_yes':closeD(()=>fsShow({k:'labos',photoIds:[],photoBase:[],photoAdded:[]}));break;
    case 'lb_gate_no':closeD();toast(tx('lb_gate_skip'));break;
    case 'edlabos':{const ch=chapterAktif();lbd=null;fsShow({k:'labos',photoIds:[...(ch?.photoIds||[])],photoBase:[...(ch?.photoIds||[])],photoAdded:[]});break}
    case 'relik':
      if(typeof openTutorialDeck==='function'){
        if(!openTutorialDeck('relik',{onAfterClose:openRelikGateOrList}))openRelikGateOrList();
      }else openRelikGateOrList();
      break;
    case 'rl_gate_yes':closeD(()=>fsShow({k:'reliks'}));break;
    case 'rl_gate_no':closeD();toast(tx('rl_gate_skip'));break;
    case 'newrelik':if((S.relik||[]).length>=defaultRules().maxRelik)toast(tx('rl_max'));else openRelik(null);break;
    case 'edrelik':{const r=(S.relik||[]).find(x=>x.id===d.i);if(r)openRelik(r);break}
    case 'delrelik':askConfirm(tx('rl_delq'),()=>{const r=(S.relik||[]).find(x=>x.id===d.i);if(r&&typeof recordDeletedItem==='function')recordDeletedItem('relik',r.id,r.updatedAt);if(r&&typeof recordRelikHistory==='function')recordRelikHistory('hapus',r);if(r?.foto?.length)dropPhotos(r.foto);S.relik=(S.relik||[]).filter(x=>x.id!==d.i);S.quests.forEach(x=>{if(x.tautan?.jenis==='relik'&&x.tautan.id===d.i)x.tautan=null});save();fsClose();toast(tx('rl_deleted'))});break;
    case 'edch':{
      const c=(S.chapters||[]).find(x=>x&&x.id===d.i&&x.status!=='aktif');
      if(!c)break;
      const isComp=c.status==='completed';
      const reflLbl=tx(isComp?'ch_refl_lbl':'ch_reason_lbl');
      const reflPh=tx(isComp?'ch_ed_refl_ph':'ch_reason_ph');
      $('#dlg').innerHTML=`<form id="echf"><h2>${tx('ch_ed_title')}</h2>
        <div class="f"><label>${tx('ch_ed_name')}</label><input id="echt" maxlength="120" value="${esc(c.title||'')}"></div>
        <div class="f"><label>${tx('ch_ed_why')}</label><textarea id="echw" rows="2" maxlength="600">${esc(c.why||'')}</textarea></div>
        <div class="f"><label>${tx('ch_ed_scene')}</label><textarea id="echs" rows="2" maxlength="600">${esc(c.futureScene||'')}</textarea></div>
        <div class="f"><label>${reflLbl}</label><textarea id="echr" rows="3" maxlength="2000" placeholder="${esc(reflPh)}">${esc(c.reflection||'')}</textarea></div>
        <div class="acts"><button type="button" class="b" data-a="close">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`;
      showD();
      $('#echf').onsubmit=ev=>{
        ev.preventDefault();
        const ok=updateArchivedChapter(c.id,{title:$('#echt').value,why:$('#echw').value,futureScene:$('#echs').value,reflection:$('#echr').value});
        if(!ok){toast(tx('ch_title_req'));$('#echt')?.focus();return}
        closeD();commit();toast(tx('ch_saved'));
      };
      break;
    }
    case 'chstory':{
      const res=chapterStory(d.i);
      if(!res)break;
      $('#dlg').innerHTML=`<h2>${tx('ch_dlg_story')}</h2>
        <div class="f"><textarea readonly id="chsp" style="height:250px;font-size:0.9rem;background:var(--bg)">${esc(res.prompt)}</textarea></div>
        <div class="acts">
          <button type="button" class="b s" data-a="chscopy">${tx('copy')}</button>
          <button type="button" class="b s" data-a="chsdl">${tx('st_dl_md')}</button>
          <button type="button" class="b s" data-a="chsshare">${tx('st_share')}</button>
          <button type="button" class="b" data-a="close">${tx('close')}</button>
        </div>`;
      window._activeChStory=res;
      showD();
      break;
    }
    case 'chscopy':(async()=>{const res=window._activeChStory;if(!res)return;try{await navigator.clipboard.writeText(res.prompt);toast(tx('copied'))}catch(e){const a=$('#chsp');a?.select();const ok=document.execCommand('copy');toast(tx(ok?'copied':'copyfail'))}})();break;
    case 'chsdl':{const res=window._activeChStory;if(!res)break;saveMarkdownFile(res.md,res.filename,res.title);break}
    case 'chsshare':{const res=window._activeChStory;if(!res)break;shareMarkdownFile(res.md,res.filename,res.title);break}
    case 'delch':{
      const c=(S.chapters||[]).find(x=>x&&x.id===d.i&&x.status!=='aktif');
      if(!c)break;
      askConfirm(tx('ch_del_q',c.title||''),()=>{if(deleteArchivedChapter(c.id)){commit();toast(tx('ch_deleted'))}});
      break;
    }
    case 'fsx':fsClose();break;
    case 'fsex':if(fs){fsRead();fs.exOpen=!fs.exOpen;render()}break;
    case 'lbg':lbd=lbRead();fs.conf=d.k;render();break;
    case 'lbn':fs.conf=null;render();break;
    case 'lby':{const ch=chapterAktif();if(ch){const v=lbd||lbRead();
      const isCapai=(d.k==='capai');
      const isGanti=(d.k==='ganti');
      if(isCapai||isGanti){
        const isComp=isCapai;
        const reflLbl=tx(isComp?'ch_refl_lbl':'ch_reason_lbl');
        const reflPh=tx(isComp?'ch_ed_refl_ph':'ch_reason_ph');
        $('#dlg').innerHTML=`<h2>${tx(isComp?'lb_done':'lb_swap')}</h2>
          <p class="cm">${tx(isComp?'lb_cq2':'lb_cq1')}</p>
          <div class="f"><label>${reflLbl}</label><textarea id="echr" rows="3" maxlength="2000" placeholder="${esc(reflPh)}"></textarea></div>
          <div class="acts"><button type="button" class="b" data-a="close">${tx('cancel')}</button><button type="button" class="b p" data-a="lby_con" data-k="${d.k}">${tx('lb_yes')}</button></div>`;
        showD();
      }else{
        const next=commitPhotoList(fs?.photoBase,cleanPhotoIds(v.photoIds,3));
        tutupChapter(d.k==='capai'?'completed':'archived',{...v,photoIds:next});
        lbd=null;
        if(d.k==='capai'){save();fsClose();lbCele(ch.title)}
        else{if(fs){fs.photoIds=[];fs.photoBase=[];fs.photoAdded=[];fs.conf=null}save();render()}
      }
    }break}
    case 'lby_con':{
      const ch=chapterAktif();
      if(!ch)break;
      const v=lbd||lbRead();
      const next=commitPhotoList(fs?.photoBase,cleanPhotoIds(v.photoIds,3));
      const reflection=$('#echr')?.value.trim();
      closeD();
      tutupChapter(d.k==='capai'?'completed':'archived',{...v,photoIds:next,reflection});
      lbd=null;
      if(d.k==='capai'){save();fsClose();lbCele(ch.title)}
      else{if(fs){fs.photoIds=[];fs.photoBase=[];fs.photoAdded=[];fs.conf=null}save();render()}
    }break;
    case 'fst':{
      if(!fs||fs.k!=='quest'||fs.fromParent||fs.d.type===d.k)break;
      const qEdit=fs.q;
      const terkunci=!fs.isNew&&qEdit&&(qEdit.isLocked===true||prog(qEdit)[0]>0||anakDari(qEdit.id).some(a=>a.status==='selesai'||a.done===true)||(Array.isArray(qEdit.items)&&qEdit.items.some(i=>i.done)));
      if(terkunci){toast(tx('f_type_locked'));break}
      fsRead();
      fs.d.type=d.k;
      const pLama=fs.d.parent?Q(fs.d.parent):null;
      if(!pLama||!bolehBerisi(pLama.type,d.k)||(qEdit&&(pLama.id===qEdit.id||membuatSiklus(qEdit,pLama))))fs.d.parent='';
      render();
      break;
    }
    case 'flt':if(['all','bos','mini','elite','monster','daily'].includes(d.k)){filter=d.k;if(typeof navStack!=='undefined')navStack.length=0;questLim=PAGE;doneLim=PAGE;render()}break;
    case 'qfltm':{
      const chk='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      $('#dlg').innerHTML=`<h2>${tx('f_label')}</h2><div class="sheet-list" role="radiogroup">${['all','bos','mini','elite','monster','daily'].map(k=>`<button type="button" class="sheet-opt${filter===k?' on':''}" data-a="qfltset" data-k="${k}" role="radio" aria-checked="${filter===k}"><span>${tx('f_'+k)}</span>${filter===k?chk:''}</button>`).join('')}</div>`;
      showD();
      break;
    }
    case 'qfltset':if(['all','bos','mini','elite','monster','daily'].includes(d.k)){filter=d.k;if(typeof navStack!=='undefined')navStack.length=0;questLim=PAGE;doneLim=PAGE;closeD();render()}break;
    case 'qnav':if(q&&(q.type==='bos'||q.type==='mini'||q.type==='elite')){if(typeof navStack!=='undefined'&&navStack[navStack.length-1]!==q.id)navStack.push(q.id);Pet.markFocus();scrollTo(0,0);render()}break;
    case 'qback':if(typeof navStack!=='undefined')navStack.pop();scrollTo(0,0);render();break;
    case 'addchild':if(q){const subType=q.type==='bos'?'mini':q.type==='mini'?'elite':q.type==='elite'?'monster':null;if(subType)openQ(null,{type:subType,parentId:q.id})}break;
    case 'mstart':if(q&&q.type==='monster'&&!q.done&&q.status!=='selesai')openMonsterStartModal(q);break;
    case 'fsstart':if(fs&&fs.k==='quest'&&fs.isNew&&fs.d.type==='monster'){const t=fsSubmit(null);if(t)openMonsterStartModal(t)}break;
    case 'mpmin':{pickMin=Number(d.m)||25;const custom=$('#mpmin-custom');if(custom)custom.value='';document.querySelectorAll('.mpick [data-a="mpmin"]').forEach(el=>{const on=Number(el.dataset.m)===pickMin;el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))});break}
    case 'mpdif':{pickDif=['easy','medium','hard'].includes(d.d)?d.d:'easy';document.querySelectorAll('.mpick [data-a="mpdif"]').forEach(el=>{const on=el.dataset.d===pickDif;el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))});break}
    case 'opencal':{
      if(d.date&&/^\d{4}-\d{2}-\d{2}$/.test(d.date)){
        const[y,m]=d.date.split('-').map(Number);
        calSel=d.date;calYr=y;calMo=m-1;
        if(typeof calView!=='undefined')calView='day';
      }
      if(fs)fsClear();leave();
      if(typeof navStack!=='undefined')navStack.length=0;
      tab='quest';qTab='calendar';render();if(typeof syncCalendarIfReady==='function')syncCalendarIfReady();
      break;
    }
    case 'mgo':{
      if(!Number.isSafeInteger(pickMin)||pickMin<1){$('#mpmin-custom')?.reportValidity();break}
      const res=checkMonsterEventClash(pickMin);
      if(res&&res.clash){
        closeD();
        const trimBtn=res.availMin>=5?`<button type="button" class="b p" data-a="mclashtrim" data-q="${esc(d.q)}" data-m="${res.availMin}" data-d="${esc(pickDif)}">${tx('m_clash_trim',res.availMin)}</button>`:'';
        $('#dlg').innerHTML=`<h2>${tx('m_clash_title')}</h2><p class="note">${tx('m_clash_body',esc(res.title),res.availMin,res.durationMin)}</p><div class="acts"><button type="button" class="b" data-a="close">${tx('cancel')}</button><button type="button" class="b" data-a="mclashgo" data-q="${esc(d.q)}" data-m="${pickMin}" data-d="${esc(pickDif)}">${tx('m_clash_go')}</button>${trimBtn}</div>`;
        showD();
        break;
      }
      closeD();if(mulaiMonster(d.q,pickMin,pickDif)){fokusMonsterId=d.q;save();render()}
      break;
    }
    case 'mfree':{
      const res=checkMonsterEventClash(0);
      closeD();
      if(mulaiMonster(d.q,null,pickDif,'countup')){
        fokusMonsterId=d.q;save();render();
        if(res&&res.warn)toast(`${res.title} · ${tx('cal_in_min',res.availMin)}`);
      }
      break;
    }
    case 'mclashgo':
    case 'mclashtrim':{
      const m=Number(d.m), dif=['easy','medium','hard'].includes(d.d)?d.d:'easy';
      if(!Number.isSafeInteger(m)||m<1)break;
      closeD();
      if(mulaiMonster(d.q,m,dif)){fokusMonsterId=d.q;save();render()}
      break;
    }
    case 'mfinish':{
      if(!q||q.type!=='monster'||!['running','paused'].includes(q.statusSesi))break;
      const minutes=Math.floor(durasiAktifMonster(q)/60), finish=()=>selesaikanDanTampilkan(q.id,minutes);
      if(minutes<1)askConfirm(tx('pomo_finish_short'),finish,tx('pomo_finish_now'));else finish();
      break}
    case 'mresume':if(q&&q.type==='monster'&&!q.done&&q.status!=='selesai'){lanjutkanMonster(q.id);fokusMonsterId=q.id;save();render()}break;
    case 'mpause':if(q&&q.type==='monster'){jedaMonster(q.id);save();render()}break;
    case 'mlater':if(q&&q.type==='monster'){lanjutNantiMonster(q.id);save();render()}break;
    case 'mstresume':closeD();if(q&&q.type==='monster'&&!q.done&&q.status!=='selesai'&&q.statusSesi==='paused'){q.pausedAt=Date.now();if(typeof bumpMonsterSession==='function')bumpMonsterSession(q);save();render()}break;
    case 'mstfinish':closeD();if(q&&q.type==='monster'&&!q.done&&q.status!=='selesai'&&q.statusSesi==='paused'){const minutes=Math.floor(durasiAktifMonster(q)/60);selesaikanDanTampilkan(q.id,minutes)}break;
    case 'mstdiscard':closeD();if(q&&q.type==='monster'){discardMonsterSession(q.id);save();render()}break;
    case 'qsx':clearTimeout(qSearchTimer);qSearchTimer=0;qSearch='';questLim=PAGE;doneLim=PAGE;render();$('#qs')?.focus();break;
    case 'nsx':clearTimeout(nSearchTimer);nSearchTimer=0;nSearch='';nLim=PAGE;render();$('#ns')?.focus();break;
    case 'qmore':questLim+=PAGE;render();break;
    case 'dmore':doneLim+=PAGE;render();break;
    case 'nmore':nLim+=PAGE;render();break;
    case 'dtgl':doneOpen=!(doneOpen===null?doneAuto:doneOpen);render();break;
    case 'tgl':{if(!d.q)break;const opening=!open.has(d.q);if(opening)open.add(d.q);else open.delete(d.q);if(opening&&q&&(q.type==='bos'||q.type==='mini'||q.type==='elite'))Pet.markFocus();render();break}
    case 'atur':{if(!d.q)break;
      if(aturS.has(d.q)){
        const dq=Q(d.q);
        if(dq&&dq.type==='daily'){
          const tEl=document.querySelector(`[data-a="renq"][data-q="${d.q}"]`);
          const tv=tEl?.value.trim();if(tv)dq.title=tv.slice(0,120);
          document.querySelectorAll(`[data-a="ren"][data-q="${d.q}"]`).forEach(el=>{
            const it=dq.items.find(x=>x.id===el.dataset.i), iv=el.value.trim();
            if(it&&iv)it.text=iv.slice(0,200);
          });
          save();
        }
        aturS.delete(d.q);
      }else{aturS.add(d.q)}
      render();break}
    case 'newq':openQ();break;
    case 'edq':if(q){if(q.type==='bos'||q.type==='mini')Pet.markFocus();openQ(q,null,d.date)}break;
    case 'addm':if(q&&q.type==='bos')openQ(null,{type:'mini',parentId:q.id});break;
    case 'addsub':{const subType=q?(q.type==='bos'?'mini':q.type==='mini'?'elite':q.type==='elite'?'monster':null):null;if(!subType)break;openQ(null,{type:subType,parentId:q.id});break}
    case 'delq':
      if(q&&['bos','mini','elite'].includes(q.type)){
        $('#dlg').innerHTML=containerDeleteChoicesMarkup(q);
        showD();
      }else{
        askConfirm(tx('d_c1'),()=>{delQuest(d.q);if(typeof navStack!=='undefined')navStack=navStack.filter(id=>Q(id));syncTodayLog();commit()});
      }
      break;
    case 'delete-container-only':
      closeD();
      if(deleteContainerOnly(d.q)){
        if(typeof navStack!=='undefined')navStack=navStack.filter(id=>Q(id));
        syncTodayLog();commit();
      }
      break;
    case 'delete-container-all':
      closeD();
      if(deleteContainerAndChildren(d.q)){
        if(typeof navStack!=='undefined')navStack=navStack.filter(id=>Q(id));
        syncTodayLog();commit();
      }
      break;
    case 'star':if(q){const it=q.items.find(i=>i.id===d.i);if(it){const used=dItems().filter(i=>i.id!==it.id&&(i.star||i.pri)).length;if(!it.star&&used>=Economy.RULES.daily.maxPriority){toast(tx('star_max'));break}it.star=!it.star;it.coins=it.star?Economy.RULES.daily.priorityCoin:Economy.RULES.daily.nonPriorityCoin;save();render()}}break;
    case 'bclaim':if(q&&(q.bonusState==='pending'||q.bonusStatus==='menunggu')){ask=[q.id];askNext()}break;
    case 'qconfirm':if(q&&['elite','mini','bos'].includes(q.type)&&q.status!=='selesai'&&siapKonfirmasiSelesai(q)){delete q.tundaSelesai;confirmQ=confirmQ.filter(id=>id!==q.id);confirmQ.unshift(q.id);askNext()}break;
    case 'mv':if(q){const i=q.items.findIndex(x=>x.id===d.i),j=i+Number(d.d);if(i>=0&&j>=0&&j<q.items.length){[q.items[i],q.items[j]]=[q.items[j],q.items[i]];save();render()}}break;
    case 'deli':if(q){const it=q.items.find(x=>x.id===d.i);q.items=q.items.filter(x=>x.id!==d.i);
      if(q.type==='daily')q.items.filter(x=>x.done&&x.pri).slice(Economy.RULES.daily.maxPriority).forEach(x=>{x.pri=false}); // jaga maks prioritas terpakai jika jumlah item berubah
      syncAll(q);commit()}break;
    case 'skip':ask.shift();closeD();askNext();break;
    case 'close':closeD();break;
    case 'phopen':{const box=$('#phlb'),img=$('#phlbi');if(!box||!img||!d.ph)break;img.dataset.phsrc=d.ph;img.alt=tx('ph_open');img.src=photoUrls.get(d.ph)||'';if(!box.open)box.showModal();hydratePhotos(box);break}
    case 'phx':$('#phlb')?.close();break;
    case 'phdel':detachPhoto(d.slot,d.ph);break;
    case 'yes':closeC(1);break;
    case 'no':closeC(0);break;
    case 'impo':{const f=window._impCand;window._impCand=null;closeC(0);if(f)importCandidate(f,false);break}
    case 'impm':{const f=window._impCand;window._impCand=null;closeC(0);if(f)importCandidate(f,true);break}
    case 'sht':shTab=d.k;render();break;
    // Memvalidasi ulang item, harga, dan saldo sebelum memotong koin saat pembelian dikonfirmasi.
    case 'buy':{const x=S.shop.find(s=>s.id===d.s), p=x&&price(x);if(!x||!Number.isFinite(p)||p<0||S.coins<p)break;
      const sid=x.id;
      askConfirm(tx('b_conf',x.name,p),()=>{const cur=S.shop.find(s=>s.id===sid), curP=cur&&price(cur);if(!cur||!Number.isFinite(curP)||curP<0||S.coins<curP||curP!==p){render();return}addCoins(-curP,tx('cl_buy')+cur.name);catatLedger('shop',-curP,cur.id,cur.name);S.buyLog.unshift({t:Date.now(),sid:cur.id,name:cur.name,price:curP});S.buyLog.length=Math.min(S.buyLog.length,LOG_MAX);catatJejakTahunan('shop',cur);turunkanInflasiJikaSaldoTurun();toast(tx('bought',cur.name));save();render()});break}
    case 'kurs_up':{const E=ECO(), kBaru=Number(d.k);
      if(Economy.RULES.shop.kursOptions.includes(kBaru)){E.kursGM=kBaru;E.saranBeruntun=0;toast(tx('s_kurs_updated',kBaru));save();render()}break}
    case 'kurs_dismiss':{ECO().saranBeruntun=0;save();render();break}
    case 'jtm':{
      const chk='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      $('#dlg').innerHTML=`<h2>${tx('tab_perjalanan')}</h2><div class="sheet-list" role="tablist">${JOURNEY_TABS.map(([k,t,ic])=>`<button type="button" class="sheet-opt${jTab===k?' on':''}" data-a="jt" data-k="${k}" role="tab" aria-selected="${jTab===k}"><span class="sheet-opt-l">${ico(ic)}<span>${tx(t)}</span></span>${jTab===k?chk:''}</button>`).join('')}</div>`;
      showD();
      break;
    }
    case 'jt':jTab=d.k;cbDay=0;jMenuOpen=false;if($('#dlg')?.open)closeD();render();break;
    case 'jtgl':jMenuOpen=!jMenuOpen;render();break;
    case 'cb':cbDay=+d.i;render();break;
    case 'to_notes':fsShow({k:'notes',photoAdded:[]});break;
    case 'addn':{const v=($('#nt')?.value||nd.text).trim();if(!v){toast(tx('n_need'));$('#nt')?.focus();break}
      const ph=commitPhotoList([],cleanPhotoIds(nd.photoIds,1));
      const tags=Array.isArray(nd.tags)?[...new Set(nd.tags.filter(t=>NOTE_MOODS.includes(t)))]:[];
      const hasHeavyMood=tags.some(t=>['tertekan','sedih','kosong'].includes(t));
      S.notes.unshift({id:uid(),t:Date.now(),tags,linkedQuestId:'',text:v,...(ph.length?{photoIds:ph}:{})});catatJejakTahunan('catatan',{tags});nd={text:'',tags:[],photoIds:[]};nLim=PAGE;toast(tx(hasHeavyMood?'n_saved_heavy':'n_saved'));save();fs.noread=true;render();break}
    case 'ntog':{const ntEl=$('#nt');if(ntEl)nd.text=ntEl.value;
      if(!Array.isArray(nd.tags))nd.tags=[];
      if(nd.tags.includes(d.k))nd.tags=nd.tags.filter(t=>t!==d.k);
      else if(NOTE_MOODS.includes(d.k))nd.tags=[...nd.tags,d.k];
      render();break}
    case 'entog':{if(!noteEdit)break;
      if(noteEdit.tags.includes(d.k))noteEdit.tags=noteEdit.tags.filter(t=>t!==d.k);
      else if(NOTE_MOODS.includes(d.k))noteEdit.tags.push(d.k);
      const on=noteEdit.tags.includes(d.k);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));break}
    case 'nftm':{const chk='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
      nTagDraft=new Set(nTagFs);
      $('#dlg').innerHTML=`<h2>${tx('n_flt_title')}</h2><div class="sheet-list" role="group">${[...NOTE_MOODS,'unlabeled'].map(k=>{const on=nTagDraft.has(k);return `<button type="button" class="sheet-opt${on?' on':''}" data-a="nfttog" data-k="${k}" role="checkbox" aria-checked="${on}"><span class="sheet-opt-l"><span>${k==='unlabeled'?tx('n_unlabeled'):tx('n_'+k)}</span></span><span class="sheet-check" aria-hidden="true">${on?chk:''}</span></button>`}).join('')}</div><div class="acts" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button type="button" class="b" data-a="nftrst">${tx('n_flt_reset')}</button><button type="button" class="b p" data-a="nftapply">${tx('n_flt_apply')}</button></div>`;
      showD();break}
    case 'nfttog':{if(!NOTE_MOODS.includes(d.k)&&d.k!=='unlabeled')break;
      const chk='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
      if(!nTagDraft)nTagDraft=new Set(nTagFs);
      if(nTagDraft.has(d.k))nTagDraft.delete(d.k);else nTagDraft.add(d.k);
      const on=nTagDraft.has(d.k);
      b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));
      const sc=b.querySelector('.sheet-check');if(sc)sc.innerHTML=on?chk:'';break}
    case 'nftrst':{if(nTagDraft)nTagDraft.clear();else nTagDraft=new Set();
      $('#dlg').querySelectorAll('[data-a="nfttog"]').forEach(el=>{el.classList.remove('on');el.setAttribute('aria-checked','false');const sc=el.querySelector('.sheet-check');if(sc)sc.innerHTML=''});break}
    case 'nftapply':{nTagFs=new Set(nTagDraft||[]);nTagDraft=null;nLim=PAGE;closeD();
      const lbl=document.querySelector('[data-a="nftm"] .picker-btn-l span');if(lbl)lbl.textContent=nTagFs.size===0?tx('n_flt_all'):tx('n_flt_cnt',nTagFs.size);
      const nl=$('#nl');if(nl){nl.innerHTML=vNotesList();if(typeof hydratePhotos==='function')hydratePhotos(nl)}break}
    case 'deln':askConfirm(tx('n_del'),()=>{const n=S.notes.find(x=>x.id===d.i);if(n&&typeof recordDeletedItem==='function')recordDeletedItem('notes',n.id,n.updatedAt);if(n?.photoIds)dropPhotos(n.photoIds);S.notes=S.notes.filter(x=>x.id!==d.i);save();render()});break;
    case 'edn':{const x=S.notes.find(n=>n.id===d.i);if(!x)break;
      abandonNoteEdit();
      noteEdit={id:x.id,tags:Array.isArray(x.tags)?[...new Set(x.tags.filter(t=>NOTE_MOODS.includes(t)))]:[],photoIds:[...(x.photoIds||[])],base:[...(x.photoIds||[])],added:[],saved:false};
      $('#dlg').innerHTML=`<form id="enf" autocomplete="off"><h2>${tx('n_edit')}</h2>
        <label>${tx('n_mood_lbl')}</label><div class="mood-chips" role="group" aria-label="${esc(tx('n_mood_lbl'))}">${NOTE_MOODS.map(k=>{const on=noteEdit.tags.includes(k);return `<button type="button" class="b s mood-chip${on?' on':''}" data-a="entog" data-k="${k}" aria-pressed="${on}">${tx('n_'+k)}</button>`}).join('')}</div>
        <label for="enx">${tx('f_note')}</label><textarea id="enx" rows="4" maxlength="50000">${esc(x.text)}</textarea>
        ${photoEditor('note-edit',noteEdit.photoIds)}
        <div class="acts"><button type="button" class="b" data-a="close">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`;
      showD();$('#enf').onsubmit=ev=>{ev.preventDefault();const v=$('#enx').value.trim();if(!v){toast(tx('n_need'));$('#enx')?.focus();return}
        x.text=v;x.tags=[...new Set((noteEdit?.tags||[]).filter(t=>NOTE_MOODS.includes(t)))];
        const next=cleanPhotoIds(noteEdit?.photoIds,1);
        dropPhotos((noteEdit?.base||[]).concat(noteEdit?.added||[]).filter(id=>!next.includes(id)));
        if(next.length)x.photoIds=next;else delete x.photoIds;
        x.updatedAt=typeof nextItemUpdatedAt==='function'?nextItemUpdatedAt(x):Math.max(Date.now(),(Number(x.updatedAt)||0)+1);
        if(noteEdit)noteEdit.saved=true;noteEdit=null;closeD();save();render()};break}
    case 'refq':if(q){ask=[q.id];askNext()}break;
    case 'dlstory':{saveMarkdownFile(storyMarkdown(),storyFilename(),storyTitle());break}
    case 'shstory':{shareMarkdownFile(storyMarkdown(),storyFilename(),storyTitle());break}
    case 'biog':bioOpen=!bioOpen;render();break;
    case 'edp':fsShow({k:'prof',name:S.profile.name,bio:S.profile.bio,avatarMode:S.profile.avatarMode||'google'});break;
    case 'pcat':openPcat(d.g);break;
    case 'pcsx':pcq='';render();$('#pcs')?.focus();break;
    case 'pv':openPview(d.g,d.i);break;
    case 'addp':openPedit(d.g);break;
    case 'edpi':openPedit(d.g,d.i);break;
    case 'delp':askConfirm(tx('p_delq'),()=>{S.profile[d.g]=S.profile[d.g].filter(x=>x.id!==d.i);save();fsClose()});break;
    case 'picki':openIcon(d.m,d.n!==undefined?+d.n:undefined);break;
    case 'seti':{const pv=fsStack[fsStack.length-1];if(pv?.k==='pedit')pv.icon=d.ic;else if(pv?.k==='pfrows'&&pv.rows[fs.n])pv.rows[fs.n].icon=d.ic;fsClose();break}
    case 'addtr':{const el=$('#tn');if(el&&el.value.trim()){fs.traits.push(el.value.trim());fs.traitDraft='';fs.noread=true;render();$('#tn')?.focus()}break}
    case 'rmtr':fs.traits.splice(+d.n,1);render();break;
    case 'edr':openPfRows(d.g);break;
    case 'pfra':{const r=d.g==='hobbies'?{name:'',icon:''}:d.g==='personality'?{label:'',value:'',icon:''}:{topic:'',status:'sedang',icon:''};fs.rows.push(r);render();$('#app [data-pr]:last-of-type')?.focus();break}
    case 'pfrd':fs.rows.splice(+d.n,1);render();break;
    case 'stm':{
      const chk='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      $('#dlg').innerHTML=`<h2>${tx('tab_pengaturan')}</h2><div class="sheet-list" role="tablist">${SET_TABS.map(([k,t])=>`<button type="button" role="tab" class="sheet-opt${setTab===k?' on':''}" data-a="st" data-k="${k}" aria-selected="${setTab===k}"><span class="sheet-opt-l"><span>${tx(t)}</span>${k==='data'&&bkDue()?'<i class="bkd" aria-hidden="true"></i>':''}</span>${setTab===k?chk:''}</button>`).join('')}</div>`;
      showD();
      break;
    }
    case 'st':if(d.k==='gm'){if(typeof _tutSuppressUntil!=='undefined')_tutSuppressUntil=Date.now()+600;tab='shop';shTab='atur';if($('#dlg')?.open)closeD();render();break}draft=null;setTab=d.k;if($('#dlg')?.open)closeD();render();if(d.k==='data'&&typeof openTutorialDeck==='function')openTutorialDeck('backup');break;
    case 'tut-reset':if(S?.prefs){const autoKeys=typeof AUTO_TUTORIAL_DECKS!=='undefined'?AUTO_TUTORIAL_DECKS:['home','hierarchy','monster','daily','shop','backup'];S.prefs.tutSeen=(Array.isArray(S.prefs.tutSeen)?S.prefs.tutSeen:[]).filter(k=>!autoKeys.includes(k));save();toast(tx('tut_reset_done'))}break;
    case 'account-login':(async()=>{
      try{
        const result=await AccountManager.loginGoogle();
        if(result.needsResolution){showAccountConflict(result);return}
        render();
      }catch(error){console.error('BTLB account sign-in failed',error);toast(tx('acc_login_error'))}
    })();break;
    case 'account-resolve':(async()=>{
      const conflict=pendingAccountConflict;
      if(!conflict||!['merge','replace'].includes(d.mode))return;
      try{
        await AccountManager.switchAccount(conflict.user,{cloudState:conflict.cloudState,strategy:d.mode});
        pendingAccountConflict=null;
        closeD();
        render();
      }catch(error){console.error('BTLB account conflict resolution failed',error);toast(tx('acc_login_error'))}
    })();break;
    case 'account-conflict-cancel':pendingAccountConflict=null;closeD();break;
    case 'sc-local':closeC(0);afterHistoryBack(()=>{if(typeof AccountManager!=='undefined')AccountManager.resolveSessionConflict(d.q,'local').catch(e=>console.warn('BTLB session conflict resolve failed',e))});break;
    case 'sc-remote':closeC(0);afterHistoryBack(()=>{if(typeof AccountManager!=='undefined')AccountManager.resolveSessionConflict(d.q,'remote').catch(e=>console.warn('BTLB session conflict resolve failed',e))});break;
    case 'sc-later':closeC(0);break;
    case 'account-sync':(async()=>{
      try{
        await AccountManager.syncNow({background:false});
        toast(tx('acc_sync_done'));
      }catch(error){
        console.error('BTLB cloud sync failed',error);
        toast(tx('acc_sync_failed'));
        if(typeof render==='function')render({background:true});
      }
    })();break;
    case 'buy-premium':(async()=>{
      if(!S.ownerUid){toast(tx('acc_sync_guest'));return}
      try{
        const res=await AccountManager.startPremiumCheckout();
        if(!res||!res.opened)toast(tx('acc_checkout_preparing'));
      }catch(error){console.error('BTLB Google Calendar Sync checkout failed',error);toast(tx('acc_checkout_preparing'))}
    })();break;
    case 'check-premium':(async()=>{
      if(!S.ownerUid){toast(tx('acc_sync_guest'));return}
      try{
        const res=await AccountManager.checkPremiumStatus();
        toast(tx(res&&res.isPremium?'acc_premium_unlocked':'acc_premium_pending'));
      }catch(error){console.error('BTLB check premium status failed',error);toast(tx('acc_sync_failed'))}
    })();break;
    case 'account-logout':askConfirm(tx('acc_logout_confirm'),()=>{
      (async()=>{
        try{await AccountManager.logout();toast(tx('acc_logout_done'))}
        catch(error){console.error('BTLB account logout failed',error);toast(tx('acc_sync_failed'))}
      })();
    },tx('acc_logout'));break;
    case 'gcal-connect':(async()=>{
      if(!S.account?.isPremium){toast(tx('acc_calendar_locked'));return}
      try{await AccountManager.connectCalendar()}
      catch(error){console.error('BTLB Google Calendar connection failed',error);toast(error?.message||tx('acc_calendar_connect_failed'))}
    })();break;
    case 'gcal-disconnect':(async()=>{
      if(!S.account?.isPremium)return;
      try{await AccountManager.disconnectCalendar();toast(tx('acc_calendar_disconnected_toast'))}
      catch(error){console.error('BTLB Google Calendar disconnect failed',error);toast(error?.message||tx('acc_login_error'))}
    })();break;
    case 'push-enable':(async()=>{
      if(typeof requestReminderPermission!=='function'){toast(tx('acc_push_unsupported'));return}
      try{
        const perm=await requestReminderPermission();
        if(perm==='granted')toast(tx('acc_push_enabled'));
        else if(perm==='denied')toast(tx('rem_denied'));
        else toast(tx('acc_push_unsupported'));
      }catch(error){console.error('BTLB reminder permission failed',error);toast(tx('acc_push_failed'))}
    })();break;
    case 'push-test':(async()=>{
      if(typeof sendTestNotification!=='function'){toast(tx('acc_push_unsupported'));return}
      try{
        const ok=await sendTestNotification();
        toast(tx(ok?'acc_push_test_ok':'rem_denied'));
      }catch(error){console.error('BTLB test notification failed',error);toast(tx('acc_push_failed'))}
    })();break;
    case 'lang':
    case 'picklang':
      S.lang=d.k==='id'?'id':'en';
      if(typeof defaultShopItems==='function'&&Array.isArray(S.shop)){
        const defId=defaultShopItems('id'),defEn=defaultShopItems('en'),defCur=defaultShopItems(S.lang);
        const defMap=new Map(defCur.map(item=>[item.id,item.name]));
        const defNames=new Set([...defId,...defEn].map(item=>item.name));
        const buyLog=Array.isArray(S.buyLog)?S.buyLog:[];
        for(const x of S.shop){
          if(!x||!defMap.has(x.id)||!defNames.has(x.name))continue;
          const used=buyLog.some(b=>b&&(b.shopId===x.id||b.id===x.id||b.name===x.name));
          if(!used){
            const nextName=defMap.get(x.id);
            if(x.name!==nextName){
              x.name=nextName;
              x.updatedAt=Math.max(Date.now(),(Number(x.updatedAt)||0)+1);
            }
          }
        }
      }
      if(typeof markLangChosen==='function')markLangChosen();
      save();render();if(typeof QuickPet!=='undefined'&&QuickPet.refresh)QuickPet.refresh();break;
    case 'petm':{
      S.prefs.petMode=d.k;
      const vr=$('#pf-petvar-row');if(vr)vr.hidden=d.k==='off';
      save();render();break;
    }
    case 'petv':{
      const v=(d.k==='dark'||d.k==='pink')?d.k:'light';
      S.prefs.petVariant=v;
      document.querySelectorAll('[data-a="petv"]').forEach(btn=>{
        const active=btn.dataset.k===v;
        btn.classList.toggle('on',active);
        btn.setAttribute('aria-pressed',String(active));
      });
      if(typeof Pet!=='undefined'&&Pet.setVariant)Pet.setVariant(v);
      if(typeof QuickPet!=='undefined'&&QuickPet.refresh)QuickPet.refresh();
      save();render();break;
    }
    case 'petb':{
      const v=['default','cream','dark','pink','blue','green','gold','purple'].includes(d.k)?d.k:'default';
      S.prefs.petBelt=v;
      document.querySelectorAll('[data-a="petb"]').forEach(btn=>{
        const active=btn.dataset.k===v;
        btn.classList.toggle('on',active);
        btn.setAttribute('aria-pressed',String(active));
      });
      if(typeof Pet!=='undefined'&&Pet.setBelt)Pet.setBelt(v);
      if(typeof QuickPet!=='undefined'&&QuickPet.refresh)QuickPet.refresh();
      save();render();break;
    }
    case 'setfont':{
      const v=['default','nunito','quicksand','jakarta','lora'].includes(d.k)?d.k:'default';
      S.prefs.font=v;
      document.body.dataset.font=v;
      save();render();break;
    }
    case 'bg':S.theme.bg=d.c;applyTheme();save();render();break;
    case 'pri':S.theme.pri=d.c;applyTheme();save();render();break;
    case 'th0':S.theme=DEF().theme;applyTheme();save();render();break;
    case 'sadd':if(!locked()){draft.shop.push({id:uid(),name:tx('gm_new'),minutes:15});render()}break;
    case 'sdel':if(!locked()){draft.shop.splice(+d.n,1);render()}break;
    case 'gmsave':if(!locked())gmSave();else toast(tx('gm_locked'));break;
    case 'exp':(async()=>{
      const fn='btlb-backup-'+today()+'.json';
      let js;
      try{js=await backupJSON()}
      catch(error){
        console.error('BTLB backup serialization failed',error);
        toast(tx('d_bk_serial_fail'));return;
      }
      const runExport=async()=>{
        try{
          if(window.Capacitor?.isNativePlatform()){
           try{
             const filesystem=getFilesystemPlugin(),share=getSharePlugin();
             if(!filesystem||!share)throw new Error('Capacitor Filesystem/Share plugin tidak tersedia.');
             await filesystem.writeFile({path:fn,data:js,directory:'CACHE',encoding:'utf8'});
             const {uri}=await filesystem.getUri({path:fn,directory:'CACHE'});
             await share.share({title:tx('d_share_title'),files:[uri],dialogTitle:tx('d_share_dlg')});
           }catch(error){
             if(error?.name==='AbortError')return;
             await shareBackupWithWeb(js,fn,error);
           }
          }else{
            const blob=new Blob([js],{type:'application/json'});
            const a=document.createElement('a');
            a.href=URL.createObjectURL(blob);a.download=fn;a.click();
            setTimeout(()=>URL.revokeObjectURL(a.href),1000);
          }
          S.lastBackup=Date.now();bkHide=false;save();bkDot();if(tab==='pengaturan')render();
        }catch(error){
          if(error?.name==='AbortError')return;
          console.error('BTLB data file export failed',error);
          toast(tx('d_exp_device_fail'));
        }
      };
      const bytes=typeof Blob==='function'?new Blob([js]).size:js.length;
      if(bytes>25*1024*1024){
        askConfirm(tx('bk_large_warn',(bytes/1048576).toFixed(1)),()=>{runExport();},tx('d_exp'));
      }else{
        await runExport();
      }
    })();break;
    case 'imp':{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';
      i.onchange=async()=>{if(!i.files[0])return;try{await imp(await readBackupFile(i.files[0]))}
        catch(error){console.error('BTLB backup file read failed',error);toast(tx('imp_bad'))}};i.click();break}
    case 'cpj':(async()=>{
      let json;
      try{json=await backupJSON()}
      catch(error){console.error('BTLB backup serialization failed',error);toast(tx('d_bk_serial_fail'));return}
      try{
        const tooLarge=await copyBackupJSON(json);
        S.lastBackup=Date.now();bkHide=false;save();bkDot();
        toast(tx(tooLarge?'d_cj_large':'d_cjok'));
      }catch(error){console.error('BTLB JSON copy failed',error);toast(tx('d_cpfail'))}
    })();break;
    case 'pji':{const v=$('#pj')?.value||'';if(v.trim())imp(v);else toast(tx('imp_bad'));break}
    case 'zero':{
      if(appOutdated){markAppOutdated();break}
      askConfirm(tx('d_c2'),()=>{
        if(appOutdated)return;
        const ownerUid=S.ownerUid||null;
        (async()=>{
          try{
            if(ownerUid)await BTLBDB.deleteOwnerState(ownerUid);
            await BTLBDB.clearPhotos(ownerUid);
            const keepLang=S.lang==='id'?'id':'en';
            S=DEF(keepLang);applyTheme();resetUI();save();render();
          }catch(error){reportStorageFailure(error)}
        })();
      });
      break;
    }
  }
});

// Menyinkronkan warna tema dari picker atau kode Hex — input: elemen input dan flag finalize — efek: perbarui tema & simpan
function syncThemeColor(el,finalize){
  const key=el.dataset.themeColor;
  if(!['bg','pri'].includes(key))return;
  const value=el.value.trim();
  if(!/^#[0-9a-f]{6}$/i.test(value)){
    if(finalize){el.value=S.theme[key];flushSave();render()}
    return;
  }
  const color=value.toLowerCase(), picker=$(`#${key==='bg'?'bgc':'pric'}`), hexInput=$(`#${key==='bg'?'bghex':'prihex'}`);
  S.theme[key]=color;
  if(picker&&picker!==el)picker.value=color;
  if(hexInput&&hexInput!==el)hexInput.value=color;
  applyTheme();
  if(finalize){flushSave();render()}else saveSoon();
}

document.addEventListener('change',e=>{
  const el=e.target, d=el.dataset;
  if(el.classList?.contains('phfile')){onPhotoFile(el);return}
  if(d.a==='evallday'&&fs?.k==='event'){fsRead();fs.d.allDay=el.checked;render();return}
  if(d.a==='evimp'&&fs?.k==='event'){
    fsRead();
    fs.d.important=Boolean(el.checked);
    const evId=fs.id;
    if(evId&&Array.isArray(S.events)){
      const existing=S.events.find(x=>x.id===evId);
      if(existing){
        existing.important=Boolean(el.checked);
        if(typeof save==='function')save();
        if(typeof scheduleItemReminder==='function')scheduleItemReminder(existing);
        else if(typeof reconcileReminders==='function')reconcileReminders();
      }
    }
    return;
  }
  if((el.id==='ev_rem'||el.id==='fx_rem')&&el.value!==''&&typeof requestReminderPermission==='function'){
    requestReminderPermission().then(perm=>{
      if(perm!=='granted')toast(tx('rem_denied'));
    });
  }
  if(d.a==='chk'){const q=Q(d.q);if(!q||q.type!=='daily')return;
    const it=q.items.find(i=>i.id===d.i);if(!it)return;
    it.done=el.checked;
    if(it.done){if(it.paid)toast(tx('chk_paid'));else{it.paid=true;payDaily(it)}
      if(q.items.length&&q.items.every(i=>i.done))Pet.markProud()}
    else if(it.paid){unpayDaily(it)}
    syncAll(q);if(typeof AccountManager!=='undefined')AccountManager.evaluateWeeklyWs();commit()}
  if(d.a==='chky'){const q=Q(d.q);if(!q||q.type!=='daily')return;
    const it=q.items.find(i=>i.id===d.i);if(!it)return;
    if(toggleDailyYesterday(q,it,el.checked))commit();return}
  if(d.sel)selChange(el,d);
  if(el.id==='mo'){mo=+el.value;cbDay=0;render()}
  if(el.id==='yr'){yr=+el.value;cbDay=0;render()}
  if(d.themeColor){syncThemeColor(el,true);return}
});

document.addEventListener('input',e=>{
  const el=e.target, d=el.dataset;
  if(el.id==='mpmin-custom'){
    const raw=el.value.trim(), value=Number(raw);
    pickMin=raw&&Number.isSafeInteger(value)&&value>0?value:0;
    document.querySelectorAll('.mpick [data-a="mpmin"]').forEach(button=>{const on=Number(button.dataset.m)===pickMin;button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on))});
    return;
  }
  if(d.a==='ren'){const q=Q(d.q),it=q&&q.items.find(x=>x.id===d.i),v=el.value.trim();if(it&&v){it.text=v.slice(0,200);saveSoon()}return}
  if(d.a==='renq'){const q=Q(d.q),v=el.value.trim();if(q&&q.type==='daily'&&v){q.title=v.slice(0,120);saveSoon()}return}
  if(d.a==='sn'||d.a==='sp'){updateGmShopDraft(el);return}
  if(!d.themeColor)return;
  syncThemeColor(el,false);
});

document.addEventListener('focusout',e=>{
  const el=e.target, d=el.dataset;
  if(d?.a==='ren'){const q=Q(d.q),it=q&&q.items.find(x=>x.id===d.i);if(it){const v=el.value.trim();if(!v)el.value=it.text;else{it.text=v.slice(0,200);saveSoon()}}}
  if(d?.a==='renq'){const q=Q(d.q);if(q&&q.type==='daily'){const v=el.value.trim();if(!v)el.value=q.title;else{q.title=v.slice(0,120);saveSoon()}}}});
document.addEventListener('submit',e=>{
  if(!e.target.matches('form.row'))return;
  e.preventDefault();
  const q=Q(e.target.dataset.q), inp=e.target.querySelector('input'), v=inp.value.trim();
  if(!q||!v||q.type!=='daily')return;
  q.items.push({id:uid(),text:v,done:false,paid:false,coins:Economy.RULES.daily.nonPriorityCoin,star:false,pri:false,sb:false,aturanLama:false});
  inp.value='';
  syncAll(q);commit();
});
/* ===== 14. JALANKAN ===== */
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&typeof syncPomoSession==='function')syncPomoSession();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&fokusMonsterId)return;
  if(e.key==='Escape'&&typeof QuickPet!=='undefined'&&QuickPet.isOpen()&&!$('#dlg').open&&!$('#cdlg').open&&!$('#phlb').open&&!$('#busyDlg').open){e.preventDefault();QuickPet.close();return}
  if(e.key==='Escape'&&fs&&!$('#dlg').open&&!$('#cdlg').open&&!$('#phlb').open){e.preventDefault();fsClose();return} // Esc menutup layar penuh (kecuali saat ada dialog di atasnya)
  if(e.key==='Escape'&&typeof navStack!=='undefined'&&navStack.length&&!$('#dlg').open&&!$('#cdlg').open&&!$('#phlb').open){e.preventDefault();navStack.pop();render()}
});

/* ===== 15. AKSI RECOVERY CAMP ===== */
function ensureRecoveryState(){
  if(!S.recovery||typeof S.recovery!=='object'){
    S.recovery={allowImportantEvents:false,updatedAt:0,restDays:{}};
  }
  if(!S.recovery.restDays||typeof S.recovery.restDays!=='object')S.recovery.restDays={};
  return S.recovery;
}
function startOfLocalDayMs(dateStr){
  if(typeof dateStr!=='string')return 0;
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if(!m)return 0;
  return new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),0,0,0,0).getTime();
}
// Menambahkan catatan jurnal otomatis saat Rest Day diaktifkan dan mengembalikan ID catatan baru.
function tambahCatatanRestDay(dateStr,reason,note,nowMs=Date.now()){
  if(!Array.isArray(S.notes))S.notes=[];
  const d=new Date(nowMs);
  const hh=String(d.getHours()).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0');
  const head=typeof tx==='function'?tx('rc_rd_j_head',dateStr,`${hh}:${mm}`,reason):`[Rest Day] ${dateStr} ${hh}:${mm} — ${reason}`;
  const text=note?`${head}\n${note}`:head;
  const id=typeof uid==='function'?uid():`rd-${nowMs}-${Math.random().toString(36).slice(2,7)}`;
  S.notes.unshift({id,t:nowMs,tags:[],linkedQuestId:'',text,updatedAt:nowMs});
  return id;
}
// Menambahkan baris pembatalan di akhir catatan jurnal Rest Day tanpa menghapus isi sebelumnya.
function tutupCatatanRestDay(noteId,cancelReason,nowMs=Date.now()){
  if(!noteId||!Array.isArray(S.notes))return false;
  const target=S.notes.find(n=>n&&n.id===noteId);
  if(!target)return false;
  const d=new Date(nowMs);
  const hh=String(d.getHours()).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0');
  const line=typeof tx==='function'?tx('rc_rd_j_stopped',`${hh}:${mm}`,cancelReason):`Dihentikan ${hh}:${mm} — Alasan: ${cancelReason}`;
  target.text=target.text?`${target.text}\n${line}`:line;
  target.updatedAt=nowMs;
  return true;
}
function activateRestDay(note,dateStr=today(),nowMs=Date.now(),reason=''){
  const cleanReason=String(reason||'').trim().slice(0,100);
  const cleanNote=String(note||'').trim().slice(0,500);
  if(!cleanReason&&!cleanNote)return{ok:false,reason:'note_required'};
  const rec=ensureRecoveryState();
  const noteId=tambahCatatanRestDay(dateStr,cleanReason||cleanNote,cleanReason?cleanNote:'',nowMs);
  const existing=rec.restDays[dateStr];
  if(existing&&typeof existing==='object'){
    existing.reason=cleanReason;
    existing.note=cleanNote;
    existing.noteId=noteId;
    existing.cancelReason='';
    existing.canceledAt=null;
    existing.updatedAt=nowMs;
  }else{
    rec.restDays[dateStr]={reason:cleanReason,note:cleanNote,noteId,cancelReason:'',createdAt:nowMs,updatedAt:nowMs,canceledAt:null};
  }
  rec.updatedAt=nowMs;
  (S.quests||[]).forEach(q=>{
    if(!q||q.type!=='monster'||q.statusSesi!=='running')return;
    if(typeof jedaMonster==='function'){jedaMonster(q.id);return}
    q.pausedAt=nowMs;
    q.statusSesi='paused';
  });
  if(typeof isiUlangJejakTahunan==='function'){
    const updated=isiUlangJejakTahunan(S);
    if(updated&&updated.yearlyStats)S.yearlyStats=updated.yearlyStats;
  }
  if(typeof save==='function')save();
  if(typeof reconcileReminders==='function')reconcileReminders(nowMs);
  return{ok:true,entry:rec.restDays[dateStr]};
}
function cancelRestDay(dateStr=today(),nowMs=Date.now(),cancelReason=''){
  const cleanCancel=String(cancelReason||'').trim().slice(0,500);
  if(!cleanCancel)return{ok:false,reason:'cancel_reason_required'};
  const rec=ensureRecoveryState();
  const entry=rec.restDays[dateStr];
  if(!entry||entry.canceledAt!=null)return{ok:false};
  if(dateStr===today()&&typeof silentSkipRemindersInRange==='function'){
    silentSkipRemindersInRange(startOfLocalDayMs(dateStr),nowMs,rec,nowMs);
  }
  entry.canceledAt=nowMs;
  entry.cancelReason=cleanCancel;
  entry.updatedAt=nowMs;
  rec.updatedAt=nowMs;
  tutupCatatanRestDay(entry.noteId,cleanCancel,nowMs);
  if(typeof isiUlangJejakTahunan==='function'){
    const updated=isiUlangJejakTahunan(S);
    if(updated&&updated.yearlyStats)S.yearlyStats=updated.yearlyStats;
  }
  if(dateStr===today()&&typeof syncTodayLog==='function')syncTodayLog();
  if(typeof save==='function')save();
  if(typeof reconcileReminders==='function')reconcileReminders(nowMs);
  return{ok:true,entry};
}
function setAllowImportantEvents(enabled,nowMs=Date.now()){
  const rec=ensureRecoveryState();
  rec.allowImportantEvents=Boolean(enabled);
  rec.updatedAt=nowMs;
  if(typeof save==='function')save();
  if(typeof reconcileReminders==='function')reconcileReminders(nowMs);
  return{ok:true,allowImportantEvents:rec.allowImportantEvents};
}
