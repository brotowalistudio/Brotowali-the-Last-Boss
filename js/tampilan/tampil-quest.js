// @tugas: Tampilan layar penuh form LABOS & Quest serta kartu dan daftar Quest
function lbRead(){const g=id=>($('#'+id)?.value||'').trim();return{title:g('lbt'),why:g('lbw'),futureScene:g('lbs'),photoIds:[...(fs?.photoIds||[])]}}
function fsClear(){const n=fsDepth;fsDepth=0;if(n>0){skip+=n;try{history.go(-n)}catch(e){skip=Math.max(0,skip-n)}}fsStack=[];fs=null;wantF=0}
function fsShow(o){
  if(fs){fsRead();fsStack.push(fs)}
  o.sy=scrollY;fs=o;
  if(skip>0)wantF++;else if(hp({fs:fsDepth+1}))fsDepth++;
  scrollTo(0,0);render();
  if(o.k==='quest'&&o.isNew)$('#fx_t')?.focus({preventScroll:true});
  if(o.k==='prof')$('#app [name=n]')?.focus({preventScroll:true});
  if(o.k==='pedit'&&!o.id)$('#app [name=ti]')?.focus({preventScroll:true})}
function fsPop(){
  const closing=fs;
  if(fsStack.length>0){const prev=fsStack.pop(),sy=prev.sy||0;releaseDraftPhotos(closing);fs=prev;render();scrollTo(0,sy);return}
  const sy=fs?fs.sy||0:0;releaseDraftPhotos(closing);fs=null;render();scrollTo(0,sy);askNext()} // tutup seluruh tumpukan layar penuh; posisi gulir beranda/menu dikembalikan
function fsClose(){if(!fs)return;if(fsDepth>0){fsDepth--;hback()}else if(wantF>0)wantF--;fsPop()} // mundur satu tingkat di tumpukan layar penuh dan sinkron dengan riwayat browser
// Memilih tutorial konteks hanya untuk form proyek (hierarchy); Daily dipicu setelah tersimpan.
function maybeShowQuestTutorial(type){
  if(type==='daily'||type==='monster')return;
  if(['bos','mini','elite'].includes(type)&&typeof openTutorialDeck==='function')openTutorialDeck('hierarchy',{allowFs:true});
}
// Mengambil isi form aktif ke draf sementara sebelum layar digambar ulang
function fsRead(){
  if(!fs)return;
  if(fs.noread){fs.noread=false;return}
  if(fs.k==='notes'){const t=$('#nt');if(t)nd.text=t.value;return}
  if(fs.k==='pfrows'){document.querySelectorAll('#app [data-pr]').forEach(el=>{const n=+el.dataset.n,f=el.dataset.pr;if(fs.rows[n]===undefined)return;if(f==='_')fs.rows[n]=el.value;else fs.rows[n][f]=el.value});return}
  const f=$('#fsf');if(!f)return;
  if(fs.k==='labos'){if($('#lbt'))lbd=lbRead();return}
  if(fs.k==='relik'){const v=new FormData(f);fs.nama=String(v.get('nama')??fs.nama);fs.alasan=String(v.get('alasan')??fs.alasan);return}
  if(fs.k==='prof'){const v=new FormData(f);fs.name=String(v.get('n')??fs.name);fs.bio=String(v.get('b')??fs.bio);const am=String(v.get('avatarMode')??fs.avatarMode??'google');fs.avatarMode=['google','pet','initial'].includes(am)?am:'google';return}
  if(fs.k==='pedit'){const v=new FormData(f);fs.title=String(v.get('ti')??fs.title);if(fs.g==='skills'){fs.level=String(v.get('lv')??fs.level);fs.desc=String(v.get('ds')??fs.desc)}else{const tn=$('#tn');if(tn)fs.traitDraft=tn.value}return}
  if(fs.k==='event'){const v=new FormData(f),d=fs.d;
    d.title=String(v.get('title')??d.title);d.date=String(v.get('date')??d.date);d.endDate=String(v.get('endDate')??d.endDate);
    d.allDay=$('#ev_allday')?$('#ev_allday').checked:d.allDay;
    if(!d.allDay){d.startTime=String(v.get('startTime')??d.startTime);d.endTime=String(v.get('endTime')??d.endTime)}
    d.reminderMinutes=String(v.get('reminderMinutes')??d.reminderMinutes);
    if(v.has('important'))d.important=true;
    else if(typeof document!=='undefined'&&document.getElementById('ev_imp'))d.important=document.getElementById('ev_imp').checked;
    d.note=String(v.get('note')??d.note);
    if(v.has('recDom'))d.recDom=String(v.get('recDom')??d.recDom);
    if(v.has('recUntil'))d.recUntil=String(v.get('recUntil')??d.recUntil);return}
  if(fs.k==='quest'){const v=Object.fromEntries(new FormData(f)),d=fs.d;
    d.title=v.title??d.title;d.note=v.note??d.note;d.steps=v.steps??d.steps;
    if(v.parent!==undefined)d.parent=v.parent;
    if(v.tautan!==undefined)d.tautan=v.tautan;
    if(v.deadline!==undefined)d.deadline=v.deadline;
    if(v.scheduledDate!==undefined)d.scheduledDate=v.scheduledDate;
    if(v.scheduledTime!==undefined)d.scheduledTime=v.scheduledTime;
    if(v.reminderMinutes!==undefined)d.reminderMinutes=v.reminderMinutes;
    if(v.recDom!==undefined)d.recDom=v.recDom;
    if(v.recUntil!==undefined)d.recUntil=v.recUntil}}
function vFsLabos(){
  const ch=chapterAktif(), L=lbd||ch||{title:'',why:'',futureScene:''}, has=!!ch, conf=fs.conf;
  return `<form id="fsf" class="lbf" novalidate autocomplete="off"><div class="fsb"><h2>${tx('lb_t')}</h2></div>
  <p class="note">${tx('lb_sub')}</p>
  <p class="note">${tx('lb_info')}</p>
  <p class="note" style="color:var(--pri);font-weight:700">${tx('lb_swap_note')}</p>
  <button type="button" class="b s" data-a="fsex" aria-expanded="${!!fs.exOpen}">${tx(fs.exOpen?'ex_hide':'ex_show')}</button>
  ${fs.exOpen?vFsExamples('labos'):''}
  <label for="lbt">${tx('lb_name')}</label><input type="text" id="lbt" name="title" maxlength="120" value="${esc(L.title)}" placeholder="${esc(tx('lb_ph'))}">
  <label for="lbw">${tx('lb_why')}</label><textarea id="lbw" name="why" rows="5" maxlength="600">${esc(L.why)}</textarea>
  <label for="lbs">${tx('lb_scene')}</label><textarea id="lbs" name="scene" rows="5" maxlength="600">${esc(L.futureScene)}</textarea>
  ${photoEditor('labos',fs.photoIds)}
  ${conf?`<p class="note" role="alert" style="font-weight:700;margin-top:18px">${tx(conf==='capai'?'lb_cq2':'lb_cq1')}</p><div class="fsa"><button type="button" class="b" data-a="lbn">${tx('cancel')}</button><button type="button" class="b p" data-a="lby" data-k="${conf}">${tx('lb_yes')}</button></div>`
  :`<div class="fsa fsa-acts fsa-labos">${has?`<div class="fsa-labos-dest"><button type="button" class="b b-danger-ghost" data-a="lbg" data-k="ganti">${tx('lb_swap')}</button><button type="button" class="b b-danger-ghost" data-a="lbg" data-k="capai">${tx('lb_done')}</button></div>`:''}<div class="fsa-labos-main"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('lb_save')}</button></div></div>`}</form>`}
// Membuka layar penuh form pembuatan atau pengubahan quest untuk semua tipe
function openQ(q,pre,occDate){
  const isNew=!q;
  const parentObj=isNew&&pre?.parentId?Q(pre.parentId):null;
  const fromParent=Boolean(isNew&&pre?.parentId);
  const lockedType=parentObj?(parentObj.type==='bos'?'mini':parentObj.type==='mini'?'elite':parentObj.type==='elite'?'monster':null):null;
  const defType=!pre&&['bos','mini','elite','monster','daily'].includes(filter)?filter:'mini';
  const b=q||{type:lockedType||defType,status:'belum',title:'',note:'',minutes:15,difficulty:'easy',...pre,...(lockedType?{type:lockedType}:{})};
  const initMin=Number.isFinite(Number(b.minutes))&&Number(b.minutes)>0?Number(b.minutes):15;
  const initDif=['easy','medium','hard'].includes(b.difficulty)?b.difficulty:'easy';
  const chAktif=chapterAktif();
  const initTautan=b.tautan&&b.tautan.jenis&&b.tautan.id?`${b.tautan.jenis}:${b.tautan.id}`:(b.linkedToLabos&&chAktif?`labos:${chAktif.id}`:'');
  const rec=b.recurrence&&typeof b.recurrence==='object'?b.recurrence:{};
  fsShow({k:'quest',q:q||null,isNew,fromParent,lockType:Boolean(pre?.lockType),occDate:occDate||b.scheduledDate||'',photoAdded:[],photoBase:[...(q?.photoIds||[])],d:{
    title:b.title||'',note:b.note||'',type:b.type,parent:b.parentId||'',tautan:initTautan,
    minutes:initMin,difficulty:initDif,steps:'',photoIds:[...(b.photoIds||[])],
    deadline:b.deadline||'',scheduledDate:b.scheduledDate||'',scheduledTime:b.scheduledTime||'',
    reminderMinutes:b.reminderMinutes!=null?String(b.reminderMinutes):'',
    recFreq:rec.freq||'none',recDays:Array.isArray(rec.daysOfWeek)?[...rec.daysOfWeek]:[],
    recDom:rec.dayOfMonth!=null?String(rec.dayOfMonth):'',recUntil:rec.until||'',seriesId:rec.seriesId||''
  }});
  maybeShowQuestTutorial(b.type)}
// Membuka form layar penuh untuk membuat atau mengubah Event Kalender
function openEv(ev,preDate,occDate){
  const isNew=!ev;
  const b=ev||{id:null,title:'',date:preDate||calSel||today(),endDate:'',allDay:true,startTime:'09:00',endTime:'',reminderMinutes:10,note:'',recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''}};
  const rec=b.recurrence&&typeof b.recurrence==='object'?b.recurrence:{};
  const activeDate=occDate||b.date||today();
  fsShow({k:'event',id:ev?ev.id:null,isNew,occDate:activeDate,d:{
    title:b.title||'',date:activeDate,endDate:b.endDate||'',allDay:b.allDay!==false,
    startTime:isNew?(b.startTime||'09:00'):(b.startTime||''),endTime:b.endTime||'',
    reminderMinutes:b.reminderMinutes!=null?String(b.reminderMinutes):'',important:Boolean(b.important),note:b.note||'',
    recFreq:rec.freq||'none',recDays:Array.isArray(rec.daysOfWeek)?[...rec.daysOfWeek]:[],
    recDom:rec.dayOfMonth!=null?String(rec.dayOfMonth):'',recUntil:rec.until||'',seriesId:rec.seriesId||''
  }});
}
// Merender form layar penuh Event Kalender (judul, tanggal, jam/seharian, pengingat, perulangan, catatan)
function vFsEvent(){
  const{isNew,d,id}=fs;
  const remOpts=[['','rem_none'],['0','rem_0'],['10','rem_10'],['30','rem_30'],['60','rem_60']];
  const wdNames=tx('cal_wd').split(',');
  const recOpts=[['none','qs_rec_none'],['weekly','qs_rec_weekly'],['monthly','qs_rec_monthly']];
  const recBlock=`<label>${tx('qs_rec')}</label><small class="note">${tx('cal_rec_hint')}</small>
  <div class="bar2">${recOpts.map(([k,lbl])=>`<button type="button" class="b s${d.recFreq===k?' on':''}" data-a="evrecf" data-k="${k}" aria-pressed="${d.recFreq===k}">${tx(lbl)}</button>`).join('')}</div>
  ${d.recFreq==='weekly'?`<label>${tx('qs_rec_days')}</label><div class="cal-dow">${wdNames.map((nm,idx)=>{const on=(d.recDays||[]).includes(idx);return`<button type="button" class="b s${on?' on':''}" data-a="evrecdow" data-d="${idx}" aria-pressed="${on}">${esc(nm)}</button>`}).join('')}</div>`:''}
  ${d.recFreq==='monthly'?`<label for="ev_dom">${tx('qs_rec_dom')}</label><input type="number" id="ev_dom" name="recDom" min="1" max="31" value="${esc(d.recDom||'')}">`:''}
  ${d.recFreq!=='none'?`<label for="ev_until">${tx('qs_rec_until')}</label><input type="date" id="ev_until" name="recUntil" value="${esc(d.recUntil||'')}">`:''}`;
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><h2>${tx(isNew?'ev_new':'ev_edit')}</h2></div>
  <label for="ev_t">${tx('ev_title')}</label><input type="text" id="ev_t" name="title" maxlength="120" value="${esc(d.title)}" required>
  <div class="qs-grid2">
    <div><label for="ev_d">${tx('ev_date')}</label><input type="date" id="ev_d" name="date" value="${esc(d.date)}" required></div>
    <div><label for="ev_ed">${tx('ev_end')}</label><input type="date" id="ev_ed" name="endDate" value="${esc(d.endDate)}"></div>
  </div>
  <label class="ck" style="padding:8px 0"><input type="checkbox" id="ev_allday" data-a="evallday" ${d.allDay?'checked':''}><span>${tx('ev_allday')}</span></label>
  ${d.allDay?'':`<div class="qs-grid2">
    <div><label for="ev_st">${tx('ev_stime')}</label><input type="time" id="ev_st" name="startTime" value="${esc(d.startTime)}"></div>
    <div><label for="ev_et">${tx('ev_etime')}</label><input type="time" id="ev_et" name="endTime" value="${esc(d.endTime)}"></div>
  </div>`}
  <label for="ev_rem">${tx('ev_rem')}</label><select id="ev_rem" name="reminderMinutes">${remOpts.map(([v,k])=>`<option value="${v}" ${d.reminderMinutes===v?'selected':''}>${tx(k)}</option>`).join('')}</select>
  <label class="ck" style="padding:8px 0"><input type="checkbox" id="ev_imp" name="important" data-a="evimp" ${d.important?'checked':''}><span>${(()=>{const v=tx('rc_ev_important');return v&&v!=='rc_ev_important'?v:(S.lang==='en'?'Mark as important Event':'Tandai sebagai Event penting')})()}</span></label>
  ${recBlock}
  <label for="ev_n">${tx('ev_note')}</label><textarea id="ev_n" name="note" rows="3" maxlength="500">${esc(d.note)}</textarea>
  <div class="fsa fsa-acts">${!isNew&&id?`<button type="button" class="b b-danger-ghost" style="margin-right:auto" data-a="delev" data-i="${esc(id)}" data-d="${esc(fs.occDate||d.date)}">${tx('del')}</button>`:''}<button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`;
}
// Merender form layar penuh quest dengan tipe kontekstual, tautan emosional quest mandiri, dan daftar anak per tingkat
function vFsQuest(){
  const{q,d,isNew,fromParent,lockType}=fs, T=d.type;
  const stepKeys=T==='bos'?['fs_steps_bos','fs_stepsp_bos','fs_stepsn_bos']
    :T==='mini'?['fs_steps_mini','fs_stepsp_mini','fs_stepsn_mini']
    :T==='elite'?['fs_steps_elite','fs_stepsp_elite','fs_stepsn_elite']
    :['fs_steps','fs_stepsp','fs_stepsd'];
  const opt=(o,cur)=>Object.entries(o).map(([k,v])=>`<option value="${k}" ${cur===k?'selected':''}>${v}</option>`).join('');
  const bisaTautan=!d.parent&&['bos','mini','elite','monster'].includes(T);
  const chAktif=chapterAktif();
  const tautanOpts=[`<option value="">${tx('tt_mandiri')}</option>`];
  if(chAktif)tautanOpts.push(`<option value="labos:${esc(chAktif.id)}" ${d.tautan==='labos:'+chAktif.id?'selected':''}>✦ ${tx('tt_labos')}: ${esc(chAktif.title)}</option>`);
  (S.relik||[]).forEach(r=>tautanOpts.push(`<option value="relik:${esc(r.id)}" ${d.tautan==='relik:'+r.id?'selected':''}>◈ ${tx('tt_relik')}: ${esc(r.nama)}</option>`));
  const advInner=`${bisaTautan?`<label for="fx_tautan">${tx('tt_lbl')} <button type="button" class="b s" data-a="tutq" data-k="link" aria-label="?">?</button></label><select id="fx_tautan" name="tautan">${tautanOpts.join('')}</select>`:''}${T!=='monster'?`<label for="fx_l">${tx(stepKeys[0])}</label><textarea id="fx_l" name="steps" rows="3" maxlength="6000" placeholder="${esc(tx(stepKeys[1]))}">${esc(d.steps)}</textarea>`:''}${T==='daily'?'':vFsQuestSchedule(T,d)}`;
  const hasAdvVal=Boolean(d.tautan||d.steps||d.deadline||d.scheduledDate||d.scheduledTime||(d.recFreq&&d.recFreq!=='none'));
  const advOpen=fs.advOpen===undefined?hasAdvVal:Boolean(fs.advOpen);
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b s fs-close-l" data-a="fsx" aria-label="${esc(tx('cancel'))}">←</button><h2>${tx('fs_'+T+(isNew?'_new':'_edit'))}</h2></div>
  ${(lockType&&isNew)?'':(fromParent||!isNew||Boolean(fs.id))?`<p class="note">${tx('lock_edit_1_t')} <button type="button" class="b s" data-a="tutq" data-k="lock_edit" aria-label="?">?</button></p>`:`<label>${tx('f_type')} <button type="button" class="b s" data-a="tutq" data-k="hierarchy" aria-label="?">?</button></label><div class="ty ty-32" role="group" aria-label="${esc(tx('f_type'))}">${['bos','mini','elite','monster','daily'].map(k=>`<button type="button" class="b s${T===k?' on':''}" data-a="fst" data-k="${k}" aria-pressed="${T===k}">${TP[k]}</button>`).join('')}</div>`}
  <label for="fx_t">${tx('f_title')}</label><input type="text" id="fx_t" name="title" maxlength="120" value="${esc(d.title)}">
  <label for="fx_n">${tx('f_note')}</label><textarea id="fx_n" name="note" rows="2" maxlength="300">${esc(d.note)}</textarea>
  ${T==='daily'?'':photoEditor('quest',d.photoIds)}
  ${T==='monster'?`<p class="note">${tx('f_monster_later')}</p>`:''}
  ${advInner?`<details class="info-fold q-adv"${advOpen?' open':''} ontoggle="if(fs&&fs.k==='quest')fs.advOpen=this.open"><summary>${tx('f_adv_opts')}</summary><div class="info-fold-body">${advInner}</div></details>`:''}
  <div class="fsa fsa-acts${isNew&&T==='monster'?' fsa-3':''}"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b${isNew&&T==='monster'?'':' p'}">${tx('save')}</button>${isNew&&T==='monster'?`<button type="button" class="b p" data-a="fsstart">${tx('m_start')}</button>`:''}</div></form>`}
// Merender bagian opsional Jadwal, Tenggat & Pengulangan pada form Quest/Monster.
function vFsQuestSchedule(T,d){
  const dlDate=(d.deadline||'').slice(0,10);
  const remOpts=[['','rem_none'],['0','rem_0'],['10','rem_10'],['30','rem_30'],['60','rem_60']];
  const wdNames=tx('cal_wd').split(',');
  let monsterPart='';
  if(T==='monster'){
    const recOpts=[['none','qs_rec_none'],['weekly','qs_rec_weekly'],['monthly','qs_rec_monthly']];
    monsterPart=`<div class="qs-grid2">
        <div><label for="fx_sd">${tx('qs_sdate')}</label><input type="date" id="fx_sd" name="scheduledDate" value="${esc(d.scheduledDate)}"></div>
        <div><label for="fx_st">${tx('qs_stime')}</label><input type="time" id="fx_st" name="scheduledTime" value="${esc(d.scheduledTime)}"></div>
      </div>
      <label for="fx_rem">${tx('ev_rem')}</label><select id="fx_rem" name="reminderMinutes">${remOpts.map(([v,k])=>`<option value="${v}" ${d.reminderMinutes===v?'selected':''}>${tx(k)}</option>`).join('')}</select>
      <label>${tx('qs_rec')}</label><small class="note">${tx('cal_rec_hint')}</small>
      <div class="bar2">${recOpts.map(([k,lbl])=>`<button type="button" class="b s${d.recFreq===k?' on':''}" data-a="qrecf" data-k="${k}" aria-pressed="${d.recFreq===k}">${tx(lbl)}</button>`).join('')}</div>
      ${d.recFreq==='weekly'?`<label>${tx('qs_rec_days')}</label><div class="cal-dow">${wdNames.map((nm,idx)=>{const on=d.recDays.includes(idx);return`<button type="button" class="b s${on?' on':''}" data-a="qrecdow" data-d="${idx}" aria-pressed="${on}">${esc(nm)}</button>`}).join('')}</div>`:''}
      ${d.recFreq==='monthly'?`<label for="fx_dom">${tx('qs_rec_dom')}</label><input type="number" id="fx_dom" name="recDom" min="1" max="31" value="${esc(d.recDom)}">`:''}
      ${d.recFreq!=='none'?`<label for="fx_until">${tx('qs_rec_until')}</label><input type="date" id="fx_until" name="recUntil" value="${esc(d.recUntil)}">`:''}
      ${d.seriesId&&d.recFreq!=='none'?`<div style="margin-top:8px"><button type="button" class="b s" data-a="qrecstop" data-s="${esc(d.seriesId)}">${tx('qs_rec_stop')}</button></div>`:''}`;
  }
  return `<div class="qs-box"><h4><span>${tx('qs_sec')}</span></h4>
    <label for="fx_dl">${tx('qs_dl')}</label><input type="date" id="fx_dl" name="deadline" value="${esc(dlDate)}">
    ${monsterPart}</div>`;
}

// Memvalidasi dan menyimpan perubahan form layar penuh serta membuat anak bertingkat sesuai tipe wadah
function fsSubmit(e){
  if(e)e.preventDefault();if(!fs)return null;fsRead();
  if(fs.k==='labos'){
    if(fs.conf)return;const v=lbd||lbRead();
    v.photoIds=[...(fs.photoIds||[])];
    if(!v.title){toast(tx('lb_need'));$('#lbt')?.focus();return}
    const next=commitPhotoList(fs.photoBase,cleanPhotoIds(v.photoIds,3));
    if(next.length)v.photoIds=next;else delete v.photoIds;
    const ch=chapterAktif();
    if(ch){Object.assign(ch,v);ch.updatedAt=typeof nextItemUpdatedAt==='function'?nextItemUpdatedAt(ch):Math.max(Date.now(),(Number(ch.updatedAt)||0)+1);if(next.length)ch.photoIds=next;else delete ch.photoIds}
    else{if(!Array.isArray(S.chapters))S.chapters=[];S.chapters.push({id:uid(),title:v.title,why:v.why,futureScene:v.futureScene,startedAt:Date.now(),updatedAt:Date.now(),status:'aktif',archivedAt:0,completedAt:0,...(next.length?{photoIds:next}:{})})}
    lbd=null;save();fsClose();toast(tx('lb_saved'));return}
  if(fs.k==='relik'){
    const nama=(fs.nama||'').trim();
    if(!nama){toast(tx('rl_need'));$('#rl_n')?.focus();return}
    if(!Array.isArray(S.relik))S.relik=[];
    const next=commitPhotoList(fs.photoBase,cleanPhotoIds(fs.photoIds,1));
    const alasan=(fs.alasan||'').trim().slice(0,600);
    if(fs.id){
      const r=S.relik.find(x=>x.id===fs.id);
      if(r){
        const prevNama=r.nama;
        const changed=r.nama!==nama.slice(0,120)||r.alasan!==alasan;
        r.nama=nama.slice(0,120);r.alasan=alasan;r.foto=next;
        if(changed){
          r.updatedAt=typeof nextItemUpdatedAt==='function'?nextItemUpdatedAt(r):Math.max(Date.now(),(Number(r.updatedAt)||0)+1);
          if(typeof recordRelikHistory==='function')recordRelikHistory('ubah',r,prevNama!==r.nama?prevNama:undefined);
        }
      }
    }else{
      if(S.relik.length>=defaultRules().maxRelik){toast(tx('rl_max'));return}
      const nowR=Date.now();
      const newR={id:uid(),nama:nama.slice(0,120),alasan,foto:next,createdAt:nowR,updatedAt:nowR};
      S.relik.push(newR);
      if(typeof recordRelikHistory==='function')recordRelikHistory('tambah',newR);
    }
    save();fsClose();toast(tx('rl_saved'));return}
  if(fs.k==='prof'){
    S.profile.avatarMode=['google','pet','initial'].includes(fs.avatarMode)?fs.avatarMode:(S.profile.avatarMode||'google');
    S.profile.name=fs.name.trim();S.profile.bio=fs.bio.trim();bioOpen=false;save();fsClose();return}
  if(fs.k==='pedit'){
    const tn=$('#tn');
    if(tn&&document.activeElement===tn){if(tn.value.trim()){fs.traits.push(tn.value.trim());fs.traitDraft='';fs.noread=true;render();$('#tn')?.focus()}return}
    if(!fs.title.trim()){toast(tx('p_need'));$('#app [name=ti]')?.focus();return}
    if(fs.traitDraft&&fs.traitDraft.trim())fs.traits.push(fs.traitDraft.trim());
    const P=S.profile[fs.g], isS=fs.g==='skills';let r=fs.id&&P.find(x=>x.id===fs.id);
    if(!r){r={id:uid()};P.push(r)}
    r.icon=hasI(fs.icon)?fs.icon:'award';
    if(isS){r.name=fs.title.trim();r.level=LV.includes(fs.level)?fs.level:'Pemula';r.desc=fs.desc.trim()}else{r.title=fs.title.trim();r.traits=fs.traits}
    save();fsClose();return}
  if(fs.k==='pfrows'){
    const g=fs.g;
    S.profile[g]=fs.rows.map(r=>{const icon=hasI(r.icon)?r.icon:'';return g==='hobbies'?{name:String(r.name).trim(),icon}:g==='personality'?{label:String(r.label).trim(),value:String(r.value).trim(),icon}:{topic:String(r.topic).trim(),status:r.status==='selesai'?'selesai':'sedang',icon}})
      .filter(r=>g==='hobbies'?r.name:g==='personality'?r.label||r.value:r.topic);
    save();fsClose();return}
  if(fs.k==='event'){
    const d=fs.d, title=d.title.trim(), date=d.date.trim();
    if(!title||!date){toast(tx('ev_need'));$('#ev_t')?.focus();return null}
    const schedCheck=validateEventSchedule(d);
    if(!schedCheck.ok){toast(tx(schedCheck.key));$(schedCheck.focus)?.focus();return null}
    if(!Array.isArray(S.events))S.events=[];
    const rem=d.reminderMinutes!==''&&Number.isInteger(Number(d.reminderMinutes))?Number(d.reminderMinutes):null;
    const endDate=(d.endDate||'').trim();
    const evId=fs.id||uid();
    const freq=['weekly','monthly'].includes(d.recFreq)?d.recFreq:'none';
    const rec={
      freq,
      daysOfWeek:freq==='weekly'?[...(d.recDays||[])]:[],
      dayOfMonth:freq==='monthly'?(Number(d.recDom)||Number(date.slice(8,10))||1):null,
      until:(d.recUntil||'').trim(),
      seriesId:freq!=='none'?(d.seriesId||evId):''
    };
    const existingEv=fs.id?S.events.find(x=>x.id===fs.id):null;
    if(existingEv&&typeof isEventRecurringSeries==='function'&&isEventRecurringSeries(existingEv)){
      window._pendingRecEdit={
        kind:'event',id:existingEv.id,occDate:fs.occDate||date,
        data:{title:title.slice(0,120),date,occDate:fs.occDate||date,endDate:endDate&&endDate>=date?endDate:'',allDay:!!d.allDay,startTime:d.allDay?'':(d.startTime||''),endTime:d.allDay?'':(d.endTime||''),note:(d.note||'').trim().slice(0,500),reminderMinutes:rem,important:Boolean(d.important),recurrence:rec}
      };
      $('#dlg').innerHTML=`<h2>${tx('rec_edit_title')}</h2><p class="cm">${tx('rec_edit_msg')}</p><div class="acts"><button type="button" class="b" data-a="recedit-cancel">${tx('cancel')}</button><button type="button" class="b" data-a="recedit-one">${tx('rec_only_this')}</button><button type="button" class="b p" data-a="recedit-all">${tx('rec_all_series')}</button></div>`;
      showD();return null;
    }
    const payload={
      id:evId,
      title:title.slice(0,120),
      date,
      endDate:endDate&&endDate>=date?endDate:'',
      allDay:!!d.allDay,
      startTime:d.allDay?'':(d.startTime||''),
      endTime:d.allDay?'':(d.endTime||''),
      note:(d.note||'').trim().slice(0,500),
      reminderMinutes:rem,
      important:Boolean(d.important),
      recurrence:rec,
      excludedDates:existingEv&&Array.isArray(existingEv.excludedDates)?[...existingEv.excludedDates]:[],
      gcalEventId:null,
      needsCalendarSync:true,
      updatedAt:Date.now(),
      gcalUpdatedAt:existingEv?.gcalUpdatedAt||null,
      notifiedAt:null,
      createdAt:Date.now()
    };
    if(fs.id){
      const idx=S.events.findIndex(x=>x.id===fs.id);
      if(idx>=0){
        const prev=S.events[idx];
        payload.gcalEventId=prev.gcalEventId||null;
        payload.gcalCalendarId=prev.gcalCalendarId||null;
        if(prev.gcalReadOnly)payload.gcalReadOnly=true;
        if(prev.gcalRecurringEventId)payload.gcalRecurringEventId=prev.gcalRecurringEventId;
        payload.gcalUpdatedAt=prev.gcalUpdatedAt||null;
        payload.createdAt=prev.createdAt||Date.now();
        S.events[idx]=payload;
      }
      else S.events.push(payload);
    }else S.events.push(payload);
    calSel=date;
    save();
    if(rem!==null&&typeof requestReminderPermission==='function'){
      requestReminderPermission().then(perm=>{
        if(perm!=='granted')toast(tx('rem_denied'));
        if(typeof scheduleItemReminder==='function')scheduleItemReminder(payload);
      });
    }else if(typeof scheduleItemReminder==='function'){
      scheduleItemReminder(payload);
    }
    if(typeof checkDueReminders==='function')checkDueReminders();
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(payload,'sync');
    fsClose();toast(tx('ev_saved'));return payload}
  const q=fs.q, isNew=fs.isNew, f=fs.d, title=f.title.trim();
  if(!title){toast(tx('f_need'));$('#fx_t')?.focus();return null}
  if(!isNew&&q&&q.type==='monster'&&f.type==='monster'&&q.recurrence&&q.recurrence.freq&&q.recurrence.freq!=='none'){
    const sd=(f.scheduledDate||'').trim()||q.scheduledDate||'';
    const st=(f.scheduledTime||'').trim();
    const rem=f.reminderMinutes!==''&&Number.isInteger(Number(f.reminderMinutes))?Number(f.reminderMinutes):null;
    const freq=['weekly','monthly'].includes(f.recFreq)?f.recFreq:'none';
    const rec={
      freq,
      daysOfWeek:freq==='weekly'?[...(f.recDays||[])]:[],
      dayOfMonth:freq==='monthly'?(Number(f.recDom)||Number((sd||today()).slice(8,10))||1):null,
      until:(f.recUntil||'').trim(),
      seriesId:freq!=='none'?(f.seriesId||q.recurrence.seriesId||q.id):''
    };
    window._pendingRecEdit={
      kind:'monster',id:q.id,occDate:fs.occDate||q.scheduledDate||sd,
      data:{title,note:f.note.trim(),scheduledDate:sd,scheduledTime:st,reminderMinutes:rem,deadline:(f.deadline||'').trim(),recurrence:rec}
    };
    $('#dlg').innerHTML=`<h2>${tx('rec_edit_title')}</h2><p class="cm">${tx('rec_edit_msg')}</p><div class="acts"><button type="button" class="b" data-a="recedit-cancel">${tx('cancel')}</button><button type="button" class="b" data-a="recedit-one">${tx('rec_only_this')}</button><button type="button" class="b p" data-a="recedit-all">${tx('rec_all_series')}</button></div>`;
    showD();return null;
  }
  const hasCheckedChild=!isNew&&q&&(q.isLocked===true||prog(q)[0]>0||anakDari(q.id).some(a=>a.status==='selesai'||a.done===true)||(Array.isArray(q.items)&&q.items.some(i=>i.done)));
  if(!isNew&&q&&f.type!==q.type&&hasCheckedChild){f.type=q.type;toast(tx('f_type_locked'));render();return null}
  const kandidatInduk=f.parent?Q(f.parent):null;
  const pertahankanIndukLama=!isNew&&q&&kandidatInduk&&kandidatInduk.id===q.parentId&&f.type===q.type;
  const parentId=(kandidatInduk&&bolehBerisi(kandidatInduk.type,f.type,pertahankanIndukLama)&&(isNew||(kandidatInduk.id!==q.id&&!membuatSiklus(q,kandidatInduk))))?kandidatInduk.id:null;
  const monsterLocked=!isNew&&q&&q.type==='monster'&&isLocked(q);
  const maxPh=f.type==='bos'?2:f.type==='daily'?0:1;
  const nextPh=commitPhotoList(fs.photoBase,(f.photoIds||[]).slice(0,maxPh));
  const rawTautan=String(f.tautan||'').match(/^(labos|relik):(.+)$/);
  const tautan=(!parentId&&['bos','mini','elite','monster'].includes(f.type))&&rawTautan?{jenis:rawTautan[1],id:rawTautan[2]}:null;
  const v={title,note:f.note.trim(),type:f.type,parentId,tautan};
  if(f.type==='monster'&&!isNew&&q&&q.type==='monster'){
    v.menit=q.menit!==undefined?q.menit:(q.minutes||15);
    v.kesulitan=q.kesulitan!==undefined?q.kesulitan:(q.difficulty||'easy');
    v.sisaDetik=Number(q.sisaDetik)||0;
    v.waktuSelesai=Number(q.waktuSelesai)||0;
    v.waktuMulai=Number(q.waktuMulai)||0;
    v.statusSesi=['idle','running','paused'].includes(q.statusSesi)?q.statusSesi:'idle';
    v.modeSesi=['countdown','countup'].includes(q.modeSesi)?q.modeSesi:'countdown';
    v.sessionRev=Math.max(0,Math.floor(Number(q.sessionRev)||0));
    v.sessionUpdatedAt=Math.max(0,Math.round(Number(q.sessionUpdatedAt)||0));
    if(Number.isInteger(q.menitSelesai)&&q.menitSelesai>=0)v.menitSelesai=q.menitSelesai;
    if(Number.isInteger(q.koinSelesai)&&q.koinSelesai>=0)v.koinSelesai=q.koinSelesai;
  }
  const was=isNew?'belum':q.status, oldType=isNew?v.type:q.type, oldP=isNew?null:q.parentId; let t=q;
  const now=Date.now();
  if(isNew){
    t={id:uid(),items:[],aturanLama:false,status:'belum',updatedAt:now,...v};
    if(t.type==='monster'){t.menit=15;t.kesulitan='easy';t.sisaDetik=0;t.waktuSelesai=0;t.waktuMulai=0;t.statusSesi='idle';t.modeSesi='countdown';t.done=t.status==='selesai';t.paid=false}
    S.quests.unshift(t);
  }else{
    if(oldType!==v.type)anakDari(q.id).forEach(k=>{if(!bolehBerisi(v.type,k.type)){k.parentId=null;k.updatedAt=typeof nextItemUpdatedAt==='function'?nextItemUpdatedAt(k):Math.max(Date.now(),(Number(k.updatedAt)||0)+1)}});
    Object.assign(q,v);
    t.updatedAt=typeof nextItemUpdatedAt==='function'?nextItemUpdatedAt(t):Math.max(Date.now(),(Number(t.updatedAt)||0)+1);
    if(t.type!=='monster'){delete t.menit;delete t.kesulitan;delete t.sisaDetik;delete t.waktuSelesai;delete t.waktuMulai;delete t.statusSesi;delete t.modeSesi;delete t.sessionRev;delete t.sessionUpdatedAt;delete t.menitSelesai;delete t.koinSelesai;delete t.minutes;delete t.difficulty;delete t.done;delete t.paid;delete t.legacy}
    else if(!monsterLocked){t.done=t.status==='selesai';if(typeof t.paid!=='boolean')t.paid=false;if(!t.statusSesi)t.statusSesi='idle';if(!Number.isFinite(t.sisaDetik))t.sisaDetik=0;if(!Number.isFinite(t.waktuSelesai))t.waktuSelesai=0}
    if(t.type!=='mini')t.aturanLama=false;
  }
  if(nextPh.length)t.photoIds=nextPh;else delete t.photoIds;
  if(t.type!=='daily')t.deadline=(f.deadline||'').trim();
  if(t.type==='monster'){
    t.scheduledDate=(f.scheduledDate||'').trim();
    t.scheduledTime=(f.scheduledTime||'').trim();
    t.reminderMinutes=f.reminderMinutes!==''&&Number.isInteger(Number(f.reminderMinutes))?Number(f.reminderMinutes):null;
    const freq=['weekly','monthly'].includes(f.recFreq)?f.recFreq:'none';
    t.recurrence={
      freq,
      daysOfWeek:freq==='weekly'?[...(f.recDays||[])]:[],
      dayOfMonth:freq==='monthly'?(Number(f.recDom)||Number((t.scheduledDate||today()).slice(8,10))||1):null,
      until:(f.recUntil||'').trim(),
      seriesId:freq!=='none'?(f.seriesId||t.id):''
    };
  }
  normQuest(t);
  const rawSteps=(f.steps||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30);
  if(t.type==='daily'){
    rawSteps.forEach(s=>t.items.push({id:uid(),text:s.slice(0,200),done:false,paid:false,coins:Economy.RULES.daily.nonPriorityCoin,star:false,pri:false,sb:false,aturanLama:false}));
  }else if(t.type==='bos'){
    rawSteps.forEach(s=>S.quests.push({id:uid(),title:s.slice(0,120),note:'',type:'mini',status:'belum',parentId:t.id,isLocked:false,aturanLama:false,items:[],updatedAt:now}));
  }else if(t.type==='mini'){
    rawSteps.forEach(s=>S.quests.push({id:uid(),title:s.slice(0,120),note:'',type:'elite',status:'belum',parentId:t.id,isLocked:false,aturanLama:false,items:[],updatedAt:now}));
  }else if(t.type==='elite'){
    rawSteps.forEach(s=>S.quests.push({id:uid(),title:s.slice(0,120),note:'',type:'monster',status:'belum',parentId:t.id,minutes:15,difficulty:'easy',done:false,paid:false,isLocked:false,aturanLama:false,items:[],updatedAt:now}));
  }
  if(rawSteps.length&&t.type!=='daily')open.add(t.id);
  if(t.type==='daily'||t.type==='monster'||anakDari(t.id).length>0||was==='selesai')sync(t);
  if(t.status!=='selesai'&&!siapKonfirmasiSelesai(t))confirmQ=confirmQ.filter(id=>id!==t.id);
  if(oldType!==t.type&&prog(t)[1]===0&&t.status==='belum')t.isLocked=false;
  if(t.status==='selesai'&&was!=='selesai')done(t);
  if(!isNew&&was==='selesai'&&t.status!=='selesai'){delete t.doneAt;delete t.selesai;delete t.tundaSelesai;confirmQ=confirmQ.filter(id=>id!==t.id);if(t.bonusState==='pending'){delete t.bonusState;delete t.bonus;t.bonusStatus='none';t.bonusAmount=0}}
  if(t.type==='daily'){delete t.doneAt;delete t.selesai}
  else if(t.status==='selesai'){
    if(!(t.doneAt>0))t.doneAt=Date.now();
    if(t.type==='mini'&&!t.bonusState)t.bonusState='paid';
    if(t.type==='bos')t.divPaid=true}
  const indukTerkait=new Set();
  [t.parentId,oldP].forEach(id=>{const p=Q(id);if(p){indukTerkait.add(p);leluhur(p).forEach(a=>indukTerkait.add(a))}});
  for(const induk of indukTerkait){upd(induk);if(induk.type==='bos')payBosDiv(induk)}
  syncTodayLog();
  if(t.type!=='daily'&&t.status!=='belum')t.isLocked=true;
  if(t.type==='monster'&&t.recurrence&&t.recurrence.freq!=='none')syncRecurringMonsters();
  if(typeof hasSyncableSchedule==='function'&&hasSyncableSchedule(t)&&typeof markCalendarItemChanged==='function'){
    markCalendarItemChanged(t);
  }
  if(t.type!=='daily'&&t.status!=='selesai'&&t.done!==true){
    t.notifiedAt=null;
    const hasRem=(t.type==='monster'&&t.scheduledDate&&t.reminderMinutes!=null)||Boolean(t.deadline);
    if(hasRem&&typeof requestReminderPermission==='function'){
      requestReminderPermission().then(perm=>{
        if(perm!=='granted')toast(tx('rem_denied'));
        if(typeof scheduleItemReminder==='function')scheduleItemReminder(t);
      });
    }else if(typeof scheduleItemReminder==='function'){
      scheduleItemReminder(t);
    }
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(t,'sync');
  }
  if(isNew&&(t.type==='bos'||t.type==='mini'||t.type==='elite'))Pet.markFocus();
  save();
  if(typeof checkDueReminders==='function')checkDueReminders();
  fsClose();
  if(isNew&&t.type==='daily'&&typeof openTutorialDeck==='function')openTutorialDeck('daily');
  return t}
function lbCele(title){ // perayaan hangat: percikan lembut naik perlahan (statis bila gerak dikurangi)
  const c=['var(--honey)','var(--pri)','var(--sage)'];
  $('#dlg').innerHTML=`<div class="cele"><div class="spk" aria-hidden="true">${Array.from({length:14},(_,k)=>`<i style="left:${(k*7+3)%96}%;animation-delay:${(k%6)*.4}s;background:${c[k%3]}"></i>`).join('')}</div>${ico('award')}<h2>${tx('lb_cele')}</h2><p><b>${esc(title)}</b></p><p class="note">${tx('lb_celem')}</p></div><div class="acts"><button type="button" class="b p" data-a="close">${tx('lb_go')}</button></div>`;
  Pet.markProud();showD()}
let navStack=[], pickMin=25, pickDif='easy';
// Mengembalikan ID quest induk teratas yang sedang dibuka pada navigasi bertingkat
const currentNavId=()=>navStack.length?navStack[navStack.length-1]:null;
// Merender modal pemilihan durasi menit dan tingkat kesulitan sebelum memulai sesi fokus Monster
function openMonsterStartModal(q){
  if(!q||q.type!=='monster')return;
  if(typeof openTutorialDeck==='function'&&openTutorialDeck('monster',{onAfterClose:()=>openMonsterStartModal(q),allowFs:true,allowOverDlg:true}))return;
  const R=defaultRules();
  const mins=[15,25,45,60,120];
  const curM=Number(q.menit!==undefined?q.menit:q.minutes);
  pickMin=Number.isSafeInteger(curM)&&curM>0?curM:25;
  const customMin=mins.includes(pickMin)?'':pickMin;
  const curD=q.kesulitan!==undefined?q.kesulitan:q.difficulty;
  pickDif=R.monsterDifficulties.includes(curD)?curD:'easy';
  const difs=['easy','medium','hard'];
  $('#dlg').innerHTML=`<div class="mpick">
    <div class="mpick-head"><h2>${tx('m_pick_title')} <button type="button" class="b s" data-a="tutq" data-k="monster" data-over="1" aria-label="?">?</button></h2><button type="button" class="b s mpick-x" data-a="close" aria-label="${esc(tx('close'))}">×</button></div>
    <p class="mpick-name"><small>${tx('m_pick_task_lbl')}:</small> <b>${esc(q.title)}</b></p>
    <label>${tx('m_pick_min')}</label>
    <div class="mpick-opts mpick-mins-5" role="group" aria-label="${esc(tx('m_pick_min'))}">${mins.map(m=>`<button type="button" class="b s${pickMin===m?' on':''}" data-a="mpmin" data-m="${m}" aria-pressed="${pickMin===m}">${m}</button>`).join('')}</div>
    <div class="mpick-custom-row"><label for="mpmin-custom" style="margin:0;white-space:nowrap">${tx('m_pick_custom_short')}:</label><input id="mpmin-custom" type="number" min="1" max="240" step="1" inputmode="numeric" required value="${customMin}" aria-label="${esc(tx('m_pick_custom'))}" style="width:96px;min-height:40px"><span>${tx('d_min')}</span></div>
    <label>${tx('m_pick_dif')}</label>
    <div class="seg mpick-difs-seg" role="group" aria-label="${esc(tx('m_pick_dif'))}">${difs.map(df=>`<button type="button" class="b s${pickDif===df?' on':''}" data-a="mpdif" data-d="${df}" aria-pressed="${pickDif===df}">${tx('df_'+df)}</button>`).join('')}</div>
    <div class="acts mpick-acts"><button type="button" class="b" data-a="mfree" data-q="${q.id}">${tx('m_pick_free_start')}</button><button type="button" class="b p" data-a="mgo" data-q="${q.id}">${tx('m_pick_go')}</button><button type="button" class="b mpick-cancel" data-a="close">${tx('cancel')}</button></div>
  </div>`;
  showD();
}
// Menyaring Monster berulang agar daftar Quest hanya menampilkan instans hari ini.
function isQuestListItemVisible(item){
  if(!item||item.type!=='monster')return true;
  if(item.status==='selesai'||item.done===true)return true;
  if(item.statusSesi==='running'||item.statusSesi==='paused')return true;
  const todayStr=today();
  if(!item.parentId){
    return !item.scheduledDate||item.scheduledDate===todayStr;
  }
  const isRec=Boolean(item.seriesId||item.gcalRecurringEventId||(item.recurrence&&item.recurrence.freq&&item.recurrence.freq!=='none'));
  if(isRec&&item.scheduledDate&&item.scheduledDate!==todayStr)return false;
  return true;
}

// Mengekstrak tanggal YYYY-MM-DD dan kunci urut deadline — input: objek quest
function getDeadlineInfo(q){
  const raw=typeof q?.deadline==='string'?q.deadline.trim():'';
  if(!/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(raw))return null;
  return{date:raw.slice(0,10),sortKey:raw};
}

// Mengecek apakah item adalah Monster aktif berjalan/terjeda — input: objek quest
function isActiveMonster(q){
  return Boolean(q&&q.type==='monster'&&q.status!=='selesai'&&q.done!==true&&(q.statusSesi==='running'||q.statusSesi==='paused'));
}

// Menghitung peringkat prioritas daftar quest (0..3) — input: objek quest, todayStr
function questPriorityRank(q,todayStr){
  const dl=getDeadlineInfo(q);
  if(dl&&dl.date<=todayStr)return 0;
  if(isActiveMonster(q)||(q.type!=='monster'&&q.status==='berjalan'))return 1;
  if(dl&&dl.date>todayStr)return 2;
  return 3;
}

// Mengambil induk paling atas yang masih ada di byId — input: objek quest, Map byId
function getRootAncestor(q,byId){
  const anc=leluhur(q).filter(a=>a&&byId.has(a.id));
  return anc.length?anc[anc.length-1]:null;
}

// Merender daftar quest tingkat atas saja pada tab Quest utama sesuai filter, pencarian, dan urutan prioritas
function vQList(){
  const term=qSearch.trim().toLowerCase(), todayStr=today(), byId=new Map(S.quests.map(q=>[q.id,q])), idxMap=new Map(S.quests.map((q,i)=>[q.id,i])), hits=new Set();
  const hasExistingParent=q=>!!(q.parentId&&byId.has(q.parentId));
  if(term){
    S.quests.forEach(q=>{
      if(((q.title||'')+' '+(q.note||'')).toLowerCase().includes(term)){
        hits.add(q.id);
        leluhur(q).forEach(a=>hits.add(a.id));
      }
    });
  }
  const list=S.quests.filter(q=>(!hasExistingParent(q)||isActiveMonster(q))
    &&isQuestListItemVisible(q)
    &&(filter==='all'||q.type===filter)
    &&(!term||hits.has(q.id)));
  const cmpPriority=(a,b)=>{
    const ra=questPriorityRank(a,todayStr), rb=questPriorityRank(b,todayStr);
    if(ra!==rb)return ra-rb;
    if(ra===0||ra===2){
      const da=getDeadlineInfo(a), db=getDeadlineInfo(b);
      if(da&&db&&da.sortKey!==db.sortKey)return da.sortKey<db.sortKey?-1:1;
    }
    return (idxMap.get(a.id)??0)-(idxMap.get(b.id)??0);
  };
  const pend=list.filter(q=>q.status!=='selesai'), fini=list.filter(q=>q.status==='selesai');
  if(filter==='all'){
    const promotedRootIds=new Set();
    pend.forEach(m=>{
      if(isActiveMonster(m)&&hasExistingParent(m)){
        const root=getRootAncestor(m,byId);
        if(root)promotedRootIds.add(root.id);
      }
    });
    const groupRank=q=>{
      if(isActiveMonster(q))return 0;
      if(q.type==='daily')return 1;
      if(promotedRootIds.has(q.id))return 2;
      if(q.type==='bos')return 3;
      if(q.type==='mini')return 4;
      if(q.type==='elite')return 5;
      return 6;
    };
    pend.sort((a,b)=>{
      const ga=groupRank(a), gb=groupRank(b);
      if(ga!==gb)return ga-gb;
      return cmpPriority(a,b);
    });
  }else{
    pend.sort(cmpPriority);
  }
  const cards=L=>L.map(q=>vCard(q,null)).join('');
  if(!list.length)return `<p class="empty">${tx(term?'q_nores':'q_empty')}</p>`;
  const more=pend.length>questLim?`<button type="button" class="b s" data-a="qmore" style="width:100%;margin:6px 0 0">${tx('show_more',pend.length-questLim)}</button>`:'';
  const doneSection=fini.length?(()=>{
    doneAuto=fini.length<=10;
    const op=doneOpen===null?doneAuto:doneOpen;
    return `<h3 class="sub" style="margin-top:22px"><button type="button" class="hd" data-a="dtgl" aria-expanded="${op}"><svg class="hd-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>${tx('q_done',fini.length)}</button></h3>`
      +(op?cards(fini.slice(0,doneLim))+(fini.length>doneLim?`<button type="button" class="b s" data-a="dmore" style="width:100%;margin:6px 0 0">${tx('show_more',fini.length-doneLim)}</button>`:''):'')
  })():'';
  return cards(pend.slice(0,questLim))+more+doneSection}

// Merender layar penuh detail quest induk (Bos, Mini Bos, Elite) beserta daftar anak langsung dan tombol tambah
function vQuestDetail(q){
  const allKids=anakDari(q.id), kids=allKids.filter(isQuestListItemVisible), [n,t]=prog(q,allKids), tt=tautanInfo(q);
  const estMiniBonus=q.type==='mini'&&!q.bonusState&&!q.bonusSnapshotPaid?hitungBonusMini(q):0;
  const bnsPending=(q.type==='mini'||q.type==='bos')&&(q.bonusState==='pending'||q.bonusStatus==='menunggu');
  const bnsCek=bnsPending?cekBonusWadah(q):null;
  const bnsHtml=bnsPending
    ?(!bnsCek.detail.punyaRefleksi
      ?`<button type="button" class="b s p" style="margin:6px 0" data-a="bclaim" data-q="${q.id}">${tx('r_claim',q.bonusAmount||q.bonus||0)}</button>`
      :(bnsCek.status==='menunggu'?`<small class="note">${tx('bns_wait_msg',formatAlasanBonus(bnsCek))} <button type="button" class="b s" data-a="tutq" data-k="bonus_wait" aria-label="?">?</button></small>`:''))
    :(estMiniBonus>0?`<small class="note">${tx('cl_bonus')}+${estMiniBonus} ${tx('coin_u')}</small>`:'');
  const needConfirm=q.status!=='selesai'&&siapKonfirmasiSelesai(q);
  const ecoMap=hitungInfoMonsterWadah(kids.filter(k=>k.type==='monster'));
  const pend=kids.filter(k=>k.status!=='selesai'&&k.done!==true);
  const fini=kids.filter(k=>k.status==='selesai'||k.done===true);
  const childKey=q.type==='bos'?'nav_add_mini':q.type==='mini'?'nav_add_elite':'nav_add_monster';
  return `<div class="qdet">
    <div class="fsb">
      <h2>${esc(q.title)}</h2>
    </div>
    <section class="c">
      <div class="row" style="flex-wrap:wrap;gap:6px">
        <span class="t ${q.type}">${TP[q.type]}</span>
        ${tt?`<span class="lbm" role="img" aria-label="${esc(tt.label)}" title="${esc(tt.label)}">${tt.icon}</span>`:''}
      </div>
      <small style="display:block;margin-top:8px">${tx('q_prog',n,t,t?Math.round(n/t*100):0)}${kids.length?tx('q_children',kids.length):''}</small>
      <div class="bar"><i style="width:${t?n/t*100:0}%"></i></div>
      ${photoView(q.photoIds)}
      ${q.note?`<p class="note">${esc(q.note)}</p>`:''}
      ${q.reflection?`<p class="note">“${esc(q.reflection)}”</p>`:''}
      ${needConfirm?`<div style="margin:6px 0"><small class="note" style="display:block;margin-bottom:6px">${tx('qc_wait')}</small><button type="button" class="b s p" data-a="qconfirm" data-q="${q.id}">${tx('qc_btn')}</button></div>`:''}
      ${bnsHtml}
      <div class="bar2" style="margin-top:12px;gap:8px">
        <button type="button" class="b s b-danger-ghost" style="margin-right:auto" data-a="delq" data-q="${q.id}">${tx('del')}</button>
        <button type="button" class="b s" style="background:transparent;border:1px solid var(--line-soft);min-height:40px;padding:0 14px" data-a="edq" data-q="${q.id}">${tx('edit')}</button>
      </div>
    </section>
    <h3 class="sub">${tx(q.type==='bos'?'q_minis':'q_sublist')}</h3>
    ${kids.length?pend.map(k=>vCard(k,ecoMap)).join('')+fini.map(k=>vCard(k,ecoMap)).join(''):`<p class="empty">${tx(q.type==='bos'?'q_nokids':'q_nochildren')}</p>`}
    <div class="fsa qdet-fsa">
      <button type="button" class="b" data-a="qback" style="min-height:48px;padding:0 18px;border-radius:var(--r-pill)">${tx('fs_back')}</button>
      <button type="button" class="b p" data-a="addchild" data-q="${q.id}" style="min-height:48px;width:100%;border-radius:var(--r-pill);font-weight:700">+ ${tx(childKey)}</button>
    </div>
  </div>`;
}

let calView='month', calExpanded=false;
// Merender sub-tab Kalender bulanan/harian lengkap dengan agenda tanggal terpilih, Smart Timeline, dan tombol Geser Jadwal.
function vCalendar(){
  if(typeof syncAgendaTimer==='function')syncAgendaTimer();
  const todayStr=today();
  document.body.classList.toggle('cal-fs',!!calExpanded);
  const mNames=tx('mn').split(','), wdNames=tx('cal_wd').split(',');
  const agenda=agendaForDate(calSel);
  const overdueTop=calSel===todayStr?upcomingAgenda(20).filter(x=>x.overdue&&x.date!==todayStr):[];
  const parseMin=t=>{if(!/^\d{2}:\d{2}$/.test(t||''))return -1;const[hh,mm]=t.split(':').map(Number);return hh*60+mm};
  const renderItem=it=>{
    const badge=it.kind==='event'?`<span class="t ev">${tx('cal_ev_badge')}</span>`:it.kind==='monster'?`<span class="t monster">${tx('cal_mon_badge')}</span>`:`<span class="t dl">${tx('cal_dl_badge')}</span>`;
    const ov=it.overdue?`<span class="t ov">${tx('cal_overdue')}</span>`:'';
    const rel=(calSel===todayStr&&!it.done&&it.time&&typeof agendaRelLabel==='function')?`<small class="cal-item-rel" data-agenda-date="${esc(it.date)}" data-agenda-time="${esc(it.time)}" data-agenda-done="${it.done?1:0}">${esc(agendaRelLabel(it))}</small>`:'';
    // Baris agenda 1-baris ringkas yang dapat diketuk untuk membuka popup aksi
    return `<button type="button" class="cal-item cal-item-btn" data-a="calitem" data-k="${esc(it.kind)}" data-i="${esc(it.id)}" data-d="${esc(it.date)}">
      <span class="cal-item-badges">${badge}${ov}<b class="${it.done?'dn':''}">${esc(it.title)}</b></span>
      <span class="cal-item-meta">${it.time?`<small class="cal-item-time">${esc(it.time)}${it.endTime?'–'+esc(it.endTime):''}</small>`:''}${rel}</span>
      <span class="cal-item-chev" aria-hidden="true">›</span>
    </button>`;
  };
  const fsIcon=calExpanded
    ?`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`
    :`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`;
  const headTitle=calView==='day'?esc(formatAgendaDate(calSel,true)):`${esc(mNames[calMo])} ${calYr}`;
  const head=`<div class="cal-head-2">
      <div class="cal-head-row1">
        <div class="cal-nav-grp"><button type="button" class="b s" data-a="calprev" aria-label="${esc(tx('cal_prev'))}">‹</button><h3>${headTitle}</h3><button type="button" class="b s" data-a="calnext" aria-label="${esc(tx('cal_next'))}">›</button></div>
        <div class="cal-util-grp"><button type="button" class="b s cal-info-btn" data-a="calinfo" aria-label="${esc(tx('cal_info_t'))}">?</button><button type="button" class="b s cal-fs-btn" data-a="calfs" aria-label="${esc(tx(calExpanded?'cal_fs_exit':'cal_fs_open'))}">${fsIcon}</button></div>
      </div>
      <div class="seg cal-mode-seg" style="width:100%" role="tablist">
        <button type="button" class="b s${calView==='month'?' on':''}" data-a="calmode" data-v="month" aria-pressed="${calView==='month'}">${tx('cal_view_month')}</button>
        <button type="button" class="b s${calView==='day'?' on':''}" data-a="calmode" data-v="day" aria-pressed="${calView==='day'}">${tx('cal_view_day')}</button>
      </div>
    </div>`;
  let body='';
  if(calView==='day'){
    const allDay=[...overdueTop,...agenda.filter(it=>!/^\d{2}:\d{2}$/.test(it.time||''))];
    const timed=agenda.filter(it=>/^\d{2}:\d{2}$/.test(it.time||'')).sort((a,b)=>parseMin(a.time)-parseMin(b.time));
    const now=new Date(), nowMin=now.getHours()*60+now.getMinutes();
    const nowLine=`<div class="cal-now-line"><span class="cal-now-dot"></span><span class="cal-now-lbl">${pad(now.getHours())}:${pad(now.getMinutes())} · ${tx('cal_now_lbl')}</span></div>`;
    const hoursMap=new Map();
    for(const it of timed){
      const hr=Math.floor(parseMin(it.time)/60);
      if(!hoursMap.has(hr))hoursMap.set(hr,[]);
      hoursMap.get(hr).push(it);
    }
    const sortedHours=[...hoursMap.keys()].sort((a,b)=>a-b);
    let nowInserted=false, tlHtml='';
    for(const hr of sortedHours){
      if(calSel===todayStr&&!nowInserted&&nowMin<hr*60){tlHtml+=nowLine;nowInserted=true}
      const items=hoursMap.get(hr);
      let slotBody='';
      for(const it of items){
        if(calSel===todayStr&&!nowInserted&&nowMin<=parseMin(it.time)){slotBody+=nowLine;nowInserted=true}
        slotBody+=renderItem(it);
      }
      tlHtml+=`<div class="cal-slot"><span class="cal-slot-h">${pad(hr)}:00</span><div class="cal-slot-items">${slotBody}</div></div>`;
    }
    if(calSel===todayStr&&!nowInserted)tlHtml+=nowLine;
    body=`<section class="c cal-fs-day">
      ${calExpanded?'':head}
      <div class="bar2" style="margin:10px 0 8px">
        <button type="button" class="b s p" data-a="newev">${tx('cal_add_ev')}</button>
        <button type="button" class="b s" data-a="schedm">${tx('cal_add_mon')}</button>
      </div>
      <div id="cal-allday" class="cal-allday">
        <div class="cal-zone-h">${tx('cal_allday')}</div>
        ${allDay.length?allDay.map(renderItem).join(''):`<p class="note">${tx('cal_empty')}</p>`}
      </div>
      <div id="cal-timeline" class="cal-timeline">
        ${tlHtml||(allDay.length?'':`<p class="note">${tx('cal_empty')}</p>`)}
      </div>
    </section>`;
  }else{
    const firstDow=new Date(calYr,calMo,1).getDay();
    const daysInMonth=new Date(calYr,calMo+1,0).getDate();
    const prevDays=new Date(calYr,calMo,0).getDate();
    const cells=[];
    for(let i=firstDow-1;i>=0;i--){
      const d=prevDays-i, dt=new Date(calYr,calMo-1,d);
      const k=dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());
      cells.push({k,d,out:true});
    }
    for(let d=1;d<=daysInMonth;d++){
      const k=calYr+'-'+pad(calMo+1)+'-'+pad(d);
      cells.push({k,d,out:false});
    }
    while(cells.length%7!==0){
      const d=cells.length-(firstDow+daysInMonth)+1, dt=new Date(calYr,calMo+1,d);
      const k=dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());
      cells.push({k,d,out:true});
    }
    const grid=cells.map(c=>{
      const items=agendaForDate(c.k);
      const hasEv=items.some(x=>x.kind==='event'), hasQd=items.some(x=>x.kind!=='event');
      return `<button type="button" class="cal-cell${c.out?' out':''}${c.k===todayStr?' tod':''}${c.k===calSel?' sel':''}" data-a="calsel" data-d="${c.k}" aria-pressed="${c.k===calSel}">
        <span>${c.d}</span>
        <span class="cal-dots">${hasEv?'<i class="cal-dot ev"></i>':''}${hasQd?'<i class="cal-dot qd"></i>':''}</span>
      </button>`;
    }).join('');
    const allAgenda=[...overdueTop,...agenda];
    body=`<section class="c cal-fs-cal">
      ${calExpanded?'':head}
      <div class="cal-wd">${wdNames.map(w=>`<span>${esc(w)}</span>`).join('')}</div>
      <div class="cal-grid">${grid}</div>
    </section>
    <section class="c cal-fs-agenda">
      <div class="zt"><h3>${esc(tx('cal_agenda',formatAgendaDate(calSel,true)))}</h3></div>
      <div class="bar2" style="margin-bottom:8px">
        <button type="button" class="b s p" data-a="newev">${tx('cal_add_ev')}</button>
        <button type="button" class="b s" data-a="schedm">${tx('cal_add_mon')}</button>
      </div>
      ${allAgenda.length?allAgenda.map(renderItem).join(''):`<p class="note">${tx('cal_empty')}</p>`}
    </section>`;
  }
  if(calExpanded){
    // Struktur layar penuh kalender: bar atas sticky + konten responsif tanpa .fsb/.fsa duplikat
    return `<div class="cal-fs-wrap"><div class="cal-fs-top">${head}</div><div class="cal-fs-body">${body}</div></div>`;
  }
  return body;
}
// Merender tampilan utama tab Quest dengan sub-tab Daftar | Kalender serta filter dan pencarian
function vQuest(){
  const sub=`<div class="seg" style="width:100%;margin-bottom:12px" role="tablist">${[['list','qt_list'],['calendar','qt_cal']].map(([k,t])=>`<button type="button" class="b s ${qTab===k?'on':''}" data-a="qtab" data-k="${k}" aria-pressed="${qTab===k}">${tx(t)}</button>`).join('')}</div>`;
  if(qTab==='calendar')return (calExpanded?'':sub)+vCalendar();
  if(calExpanded){calExpanded=false;document.body.classList.remove('cal-fs')}
  return sub+`<div class="q-tools"><div class="srch"><input type="text" id="qs" maxlength="60" value="${esc(qSearch)}" placeholder="${esc(tx('q_search'))}" aria-label="${esc(tx('q_search'))}" autocomplete="off"><button type="button" class="x" id="qsx" data-a="qsx" aria-label="${esc(tx('q_clear'))}" ${qSearch?'':'hidden'}>✕</button></div><button type="button" class="b picker-btn" data-a="qfltm" aria-haspopup="dialog"><span class="picker-btn-l"><span><b>${tx('f_'+filter)}</b></span></span><svg class="picker-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
  <div id="ql">${vQList()}</div>`}

// Menghitung peta pengali penuh dan nilai koin setiap Monster dalam satu induk menggunakan Economy
function hitungInfoMonsterWadah(daftarMonster){
  const map=new Map();
  if(!Array.isArray(daftarMonster)||!daftarMonster.length)return map;
  const payload=daftarMonster.map(m=>{const rawMnt=Number(m.menit!==undefined?m.menit:m.minutes);const mnt=Number.isInteger(m.menitSelesai)&&m.menitSelesai>=0?m.menitSelesai:(Number.isFinite(rawMnt)&&rawMnt>0?rawMnt:0);const dif=m.kesulitan!==undefined?m.kesulitan:(m.difficulty||'easy');return{...m,minutes:mnt,menit:mnt,difficulty:dif,kesulitan:dif}});
  const hasEco=typeof Economy!=='undefined'&&Economy&&typeof Economy.tentukanPengali==='function';
  const hasil=hasEco?Economy.tentukanPengali(payload):payload;
  hasil.forEach((item,idx)=>{
    const asal=daftarMonster[idx]||item;
    const rawMnt=Number(asal.menit!==undefined?asal.menit:asal.minutes);
    const mnt=Number.isInteger(asal.menitSelesai)&&asal.menitSelesai>=0?asal.menitSelesai:(Number.isFinite(rawMnt)&&rawMnt>0?rawMnt:0);
    const dif=asal.kesulitan!==undefined?asal.kesulitan:(asal.difficulty||'easy');
    const multVal=Number.isFinite(item.pengali)?item.pengali:(Number.isFinite(item.multiplier)?item.multiplier:(dif==='hard'?2:(dif==='medium'?1.5:1)));
    const koinVal=Number.isFinite(asal.koinSelesai)?asal.koinSelesai:(Number.isFinite(item.koin)?item.koin:(typeof Economy!=='undefined'&&Economy&&typeof Economy.koinMonster==='function'?Economy.koinMonster(mnt,dif):Math.round(mnt*multVal)));
    if(asal.id)map.set(asal.id,{pengali:multVal,koin:koinVal});
  });
  return map;
}

// Merender kartu quest ringkas untuk tingkat atas maupun anak langsung tanpa akordeon bersarang (kecuali Daily)
function vCard(q,ecoInfo){
  if(q.type==='monster'){
    const done=typeof q.done==='boolean'?q.done:q.status==='selesai';
    const running=!done&&q.statusSesi==='running';
    const paused=!done&&q.statusSesi==='paused';
    const rawTarget=Number(q.menit!==undefined?q.menit:q.minutes);
    const targetMinutes=Number.isFinite(rawTarget)&&rawTarget>0?rawTarget:0;
    const mnt=done&&Number.isInteger(q.menitSelesai)&&q.menitSelesai>=0?q.menitSelesai:targetMinutes;
    const info=done?((ecoInfo&&ecoInfo.get(q.id))||hitungInfoMonsterWadah([q]).get(q.id)||{pengali:1,koin:15}):null;
    const metaTxt=done
      ?`${mnt}${tx('d_min')} · +${info.koin}`
      :(running
        ?tx('m_running')
        :(paused
          ?`${tx(q.modeSesi==='countup'?'m_paused_elapsed':'m_paused_rem',fmtMMSS(q.sisaDetik||0))}`
          :(targetMinutes>0?`${targetMinutes}${tx('d_min')}`:tx('qt_no_dur'))));
    const actBtn=done
      ?`<span class="t selesai">${ST.selesai}</span>`
      :((running||paused)
        ?`<button type="button" class="b s p" data-a="mresume" data-q="${q.id}" style="min-height:40px;padding:0 16px">${tx('m_resume')}</button>`
        :`<button type="button" class="b s p" data-a="mstart" data-q="${q.id}" style="min-height:40px;padding:0 16px">${tx('m_start')}</button>`);
    const rootLbl=(!ecoInfo&&q.parentId)?(()=>{const anc=leluhur(q);const root=anc.length?anc[anc.length-1]:null;return root&&root.title?`<small class="note" style="display:block;margin:4px 0 0;font-size:.78rem">${esc(root.title)}</small>`:''})():'';
    return `<article class="c mcard">
      <div class="mcard-top">
        <span class="t monster" style="flex:none;margin-top:2px">${TP.monster}</span>
        <span class="mcard-title${done?' dn':''}">${esc(q.title)}</span>
        <div class="mcard-util">
          <button type="button" class="b s mcard-ic" data-a="edq" data-q="${q.id}" aria-label="${esc(tx('edit'))}" title="${esc(tx('edit'))}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg></button>
          <button type="button" class="b s mcard-ic" data-a="delq" data-q="${q.id}" aria-label="${esc(tx('del'))}" title="${esc(tx('del'))}">✕</button>
        </div>
      </div>
      ${rootLbl}
      ${q.note?`<p class="note" style="margin:6px 0 0;font-size:.875rem">${esc(q.note)}</p>`:''}
      <div class="mcard-bot">
        <div class="mcard-meta">${metaTxt}</div>
        ${actBtn}
      </div>
    </article>`;
  }
  if(q.type==='daily'){
    const[n,t]=prog(q), pct=t?Math.round(n/t*100):0;
    return `<article class="c qcard"><button type="button" class="hd${open.has(q.id)?' hp':''}" data-a="tgl" data-q="${q.id}" aria-expanded="${open.has(q.id)}">
      <span class="qcard-top"><span class="t ${q.type}">${TP[q.type]}</span><b class="qcard-pct">${pct}%</b></span>
      <span class="ttl">${esc(q.title)}</span>
      <span class="qcard-meta"><span>${tx('q_prog_n',n,t)}</span></span>
      <span class="bar" style="display:block"><i style="width:${pct}%"></i></span></button>
      ${open.has(q.id)?`<button type="button" class="b s at" data-a="atur" data-q="${q.id}" aria-pressed="${aturS.has(q.id)}">${tx(aturS.has(q.id)?'atur_done':'atur')}</button>`+vBody(q):''}</article>`;
  }
  const kids=anakDari(q.id),[n,t]=prog(q,kids), pct=t?Math.round(n/t*100):0, tt=tautanInfo(q);
  const needConfirm=q.status!=='selesai'&&siapKonfirmasiSelesai(q);
  const isDone=q.status==='selesai';
  return `<article class="c qcard${isDone?' qcard-done':''}"><button type="button" class="hd qnav-hd" data-a="qnav" data-q="${q.id}">
    <span class="qcard-top"><span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="t ${q.type}">${TP[q.type]}</span>${tt?`<span class="lbm" role="img" aria-label="${esc(tt.label)}" title="${esc(tt.label)}">${tt.icon}</span>`:''}${needConfirm?`<span class="tg">${tx('qc_wait')}</span>`:''}</span><b class="qcard-pct">${pct}%</b></span>
    <span class="ttl">${esc(q.title)}</span>
    <span class="qcard-meta"><span>${tx('q_prog_n',n,t)}${kids.length?tx('q_children',kids.length):''}</span></span>
    <span class="bar" style="display:block"><i style="width:${pct}%"></i></span></button>
    ${needConfirm?`<div class="acts" style="margin-top:8px"><button type="button" class="b s p" data-a="qconfirm" data-q="${q.id}">${tx('qc_btn')}</button></div>`:''}
    ${photoView(q.photoIds)}</article>`}

// Merender isi kartu Daily Quest terbuka dengan kotak centang, lencana koin statis, dan form tambah langkah harian
function vBody(q){
  const d=`data-q="${q.id}"`, at=aturS.has(q.id), L=q.items.length, pr=prio();
  const row=(it,k)=>at?`<div class="ir"><div class="row"><input type="text" class="${it.done?'dn':''}" maxlength="200" value="${esc(it.text)}" data-a="ren" ${d} data-i="${it.id}" aria-label="${tx('q_item')}"></div>
    <div class="row irr"><div class="irl"><input type="checkbox" data-a="chk" ${d} data-i="${it.id}" ${it.done?'checked':''}>
    <small class="tg">+${dv(it,pr)}</small>${starB(q,it)}</div>
    <div class="irb"><button type="button" class="b s" data-a="mv" data-d="-1" ${d} data-i="${it.id}" ${k?'':'disabled'} aria-label="${tx('up')}">▲</button>
    <button type="button" class="b s" data-a="mv" data-d="1" ${d} data-i="${it.id}" ${k<L-1?'':'disabled'} aria-label="${tx('down')}">▼</button>
    <button type="button" class="b s" data-a="deli" ${d} data-i="${it.id}" aria-label="${tx('deli')}">✕</button></div></div></div>`
    :dRow(q,it,pr);
  return (at?`<div class="row" style="margin-bottom:8px"><input type="text" maxlength="120" value="${esc(q.title)}" data-a="renq" ${d} aria-label="${esc(tx('f_title'))}"></div>`:'')
    +(q.note?`<p class="note">${esc(q.note)}</p>`:'')+(q.reflection?`<p class="note">“${esc(q.reflection)}”</p>`:'')
    +(at?`<small class="note">${tx('q_dly')}</small>`:'')+stNote()
    +q.items.map(row).join('')
    +`<form class="row" ${d} autocomplete="off"><input type="text" maxlength="200" placeholder="${esc(tx('q_ph'))}" aria-label="${esc(tx('q_ph'))}" required><button class="b s">${tx('add')}</button></form>`
    +`<div class="bar2"><button type="button" class="b s push" data-a="edq" ${d}>${tx('edit')}</button><button type="button" class="b s" data-a="delq" ${d}>${tx('del')}</button></div>`;
}

