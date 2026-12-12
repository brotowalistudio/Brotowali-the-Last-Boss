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
// Mengambil isi form aktif ke draf sementara sebelum layar digambar ulang
function fsRead(){
  if(!fs)return;
  if(fs.noread){fs.noread=false;return}
  if(fs.k==='notes'){const t=$('#nt');if(t)nd.text=t.value;return}
  if(fs.k==='pfrows'){document.querySelectorAll('#app [data-pr]').forEach(el=>{const n=+el.dataset.n,f=el.dataset.pr;if(fs.rows[n]===undefined)return;if(f==='_')fs.rows[n]=el.value;else fs.rows[n][f]=el.value});return}
  const f=$('#fsf');if(!f)return;
  if(fs.k==='labos'){if($('#lbt'))lbd=lbRead();return}
  if(fs.k==='relik'){const v=new FormData(f);fs.nama=String(v.get('nama')??fs.nama);fs.alasan=String(v.get('alasan')??fs.alasan);fs.yangDijaga=String(v.get('yangDijaga')??fs.yangDijaga);return}
  if(fs.k==='prof'){const v=new FormData(f);fs.name=String(v.get('n')??fs.name);fs.bio=String(v.get('b')??fs.bio);return}
  if(fs.k==='pedit'){const v=new FormData(f);fs.title=String(v.get('ti')??fs.title);if(fs.g==='skills'){fs.level=String(v.get('lv')??fs.level);fs.desc=String(v.get('ds')??fs.desc)}else{const tn=$('#tn');if(tn)fs.traitDraft=tn.value}return}
  if(fs.k==='quest'){const v=Object.fromEntries(new FormData(f)),d=fs.d;
    d.title=v.title??d.title;d.note=v.note??d.note;d.steps=v.steps??d.steps;
    if(v.parent!==undefined)d.parent=v.parent;if(v.status!==undefined)d.status=v.status;
    if(v.tautan!==undefined)d.tautan=v.tautan}}
function vFsLabos(){
  const ch=chapterAktif(), L=lbd||ch||{title:'',why:'',futureScene:''}, has=!!ch, conf=fs.conf;
  return `<form id="fsf" class="lbf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('lb_t')}</h2></div>
  <p class="lbk" style="margin-top:14px">${tx('lb_k')}</p><p class="note">${tx('lb_sub')}</p>
  <label for="lbt">${tx('lb_name')}</label><input type="text" id="lbt" name="title" maxlength="120" value="${esc(L.title)}" placeholder="${esc(tx('lb_ph'))}">
  <label for="lbw">${tx('lb_why')}</label><textarea id="lbw" name="why" rows="5" maxlength="600">${esc(L.why)}</textarea>
  <label for="lbs">${tx('lb_scene')}</label><textarea id="lbs" name="scene" rows="5" maxlength="600">${esc(L.futureScene)}</textarea>
  ${photoEditor('labos',fs.photoIds)}
  ${conf?`<p class="note" role="alert" style="font-weight:700;margin-top:18px">${tx(conf==='capai'?'lb_cq2':'lb_cq1')}</p><div class="fsa"><button type="button" class="b" data-a="lbn">${tx('cancel')}</button><button type="button" class="b p" data-a="lby" data-k="${conf}">${tx('lb_yes')}</button></div>`
  :`<div class="fsa">${has?`<button type="button" class="b" data-a="lbg" data-k="ganti">${tx('lb_swap')}</button><button type="button" class="b" data-a="lbg" data-k="capai">${tx('lb_done')}</button>`:''}<button class="b p">${tx('lb_save')}</button></div>`}</form>`}
// Menentukan apakah status quest di form dihitung otomatis dari progres item atau turunannya
const fsAuto=()=>{const{q,d,isNew}=fs,T=d.type;
  if(T==='daily')return true;
  if(T==='monster')return !isNew&&!!q&&(q.done===true||q.paid===true||q.status==='selesai');
  const hasSteps=!!(d.steps&&d.steps.trim());
  const hasKids=!isNew&&!!q&&(anakDari(q.id).length>0||prog(q)[1]>0);
  return hasSteps||hasKids};
// Membuka layar penuh form pembuatan atau pengubahan quest untuk semua tipe
function openQ(q,pre){
  const isNew=!q;
  const parentObj=isNew&&pre?.parentId?Q(pre.parentId):null;
  const fromParent=Boolean(isNew&&pre?.parentId);
  const lockedType=parentObj?(parentObj.type==='bos'?'mini':parentObj.type==='mini'?'elite':'monster'):null;
  const defType=!pre&&['bos','mini','elite','monster','daily'].includes(filter)?filter:'mini';
  const b=q||{type:lockedType||defType,status:'belum',title:'',note:'',minutes:15,difficulty:'easy',...pre,...(lockedType?{type:lockedType}:{})};
  const initMin=Number.isFinite(Number(b.minutes))&&Number(b.minutes)>0?Number(b.minutes):15;
  const initDif=['easy','medium','hard'].includes(b.difficulty)?b.difficulty:'easy';
  const chAktif=chapterAktif();
  const initTautan=b.tautan&&b.tautan.jenis&&b.tautan.id?`${b.tautan.jenis}:${b.tautan.id}`:(b.linkedToLabos&&chAktif?`labos:${chAktif.id}`:'');
  fsShow({k:'quest',q:q||null,isNew,fromParent,photoAdded:[],photoBase:[...(q?.photoIds||[])],d:{title:b.title||'',note:b.note||'',type:b.type,status:b.status||'belum',parent:b.parentId||'',tautan:initTautan,minutes:initMin,difficulty:initDif,steps:'',photoIds:[...(b.photoIds||[])]}})}
// Merender form layar penuh quest dengan tipe kontekstual, tautan emosional quest mandiri, dan daftar anak per tingkat
function vFsQuest(){
  const{q,d,isNew,fromParent}=fs, T=d.type, auto=fsAuto();
  const stVal=auto?(T==='daily'&&(!q||!q.items?.length)?'belum':(q?q.status:'belum')):d.status;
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
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('fs_'+T+(isNew?'_new':'_edit'))}</h2></div>
  ${(fromParent||!isNew||Boolean(fs.id))?'':`<label>${tx('f_type')}</label><div class="ty" role="group" aria-label="${esc(tx('f_type'))}">${['bos','mini','elite','monster','daily'].map(k=>`<button type="button" class="b s${T===k?' on':''}" data-a="fst" data-k="${k}" aria-pressed="${T===k}">${TP[k]}</button>`).join('')}</div>`}
  <label for="fx_t">${tx('f_title')}</label><input type="text" id="fx_t" name="title" maxlength="120" value="${esc(d.title)}">
  <label for="fx_n">${tx('f_note')}</label><textarea id="fx_n" name="note" rows="3" maxlength="300">${esc(d.note)}</textarea>
  ${T==='daily'?'':photoEditor('quest',d.photoIds)}
  ${T==='monster'?`<p class="note">${tx('f_monster_later')}</p>`:''}
  <label for="fx_s">${tx('f_status')}</label><select id="fx_s" name="status" ${auto?'disabled':''}>${opt(ST,stVal)}</select>${auto?`<small class="note">${tx('f_auto')}</small>`:''}
  ${bisaTautan?`<label for="fx_tautan">${tx('tt_lbl')}</label><select id="fx_tautan" name="tautan">${tautanOpts.join('')}</select>`:''}
  ${T!=='monster'?`<label for="fx_l">${tx(stepKeys[0])}</label><textarea id="fx_l" name="steps" rows="4" maxlength="6000" placeholder="${esc(tx(stepKeys[1]))}">${esc(d.steps)}</textarea>`:''}
  <div class="fsa"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b${isNew&&T==='monster'?'':' p'}">${tx('save')}</button>${isNew&&T==='monster'?`<button type="button" class="b p" data-a="fsstart">${tx('m_start')}</button>`:''}</div></form>`}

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
    if(ch){Object.assign(ch,v);if(next.length)ch.photoIds=next;else delete ch.photoIds}
    else{if(!Array.isArray(S.chapters))S.chapters=[];S.chapters.push({id:uid(),title:v.title,why:v.why,futureScene:v.futureScene,startedAt:Date.now(),status:'aktif',archivedAt:0,completedAt:0,...(next.length?{photoIds:next}:{})})}
    lbd=null;save();fsClose();toast(tx('lb_saved'));return}
  if(fs.k==='relik'){
    const nama=(fs.nama||'').trim();
    if(!nama){toast(tx('rl_need'));$('#rl_n')?.focus();return}
    if(!Array.isArray(S.relik))S.relik=[];
    const next=commitPhotoList(fs.photoBase,cleanPhotoIds(fs.photoIds,1));
    const alasan=(fs.alasan||'').trim().slice(0,600), yangDijaga=(fs.yangDijaga||'').trim().slice(0,600);
    if(fs.id){
      const r=S.relik.find(x=>x.id===fs.id);
      if(r){r.nama=nama.slice(0,120);r.alasan=alasan;r.yangDijaga=yangDijaga;r.foto=next}
    }else{
      if(S.relik.length>=defaultRules().maxRelik){toast(tx('rl_max'));return}
      S.relik.push({id:uid(),nama:nama.slice(0,120),alasan,yangDijaga,foto:next,createdAt:Date.now()});
    }
    save();fsClose();toast(tx('rl_saved'));return}
  if(fs.k==='prof'){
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
  const q=fs.q, isNew=fs.isNew, f=fs.d, title=f.title.trim();
  if(!title){toast(tx('f_need'));$('#fx_t')?.focus();return null}
  const hasCheckedChild=!isNew&&q&&(q.isLocked===true||prog(q)[0]>0||anakDari(q.id).some(a=>a.status==='selesai'||a.done===true)||(Array.isArray(q.items)&&q.items.some(i=>i.done)));
  if(!isNew&&q&&f.type!==q.type&&hasCheckedChild){f.type=q.type;toast(tx('f_type_locked'));render();return null}
  const kandidatInduk=f.parent?Q(f.parent):null;
  const parentId=(kandidatInduk&&bolehBerisi(kandidatInduk.type,f.type)&&(isNew||(kandidatInduk.id!==q.id&&!membuatSiklus(q,kandidatInduk))))?kandidatInduk.id:null;
  const monsterLocked=!isNew&&q&&q.type==='monster'&&isLocked(q);
  const maxPh=f.type==='bos'?2:f.type==='daily'?0:1;
  const nextPh=commitPhotoList(fs.photoBase,(f.photoIds||[]).slice(0,maxPh));
  const rawTautan=String(f.tautan||'').match(/^(labos|relik):(.+)$/);
  const tautan=(!parentId&&['bos','mini','elite','monster'].includes(f.type))&&rawTautan?{jenis:rawTautan[1],id:rawTautan[2]}:null;
  const v={title,note:f.note.trim(),type:f.type,status:fsAuto()?(q?q.status:'belum'):f.status,parentId,tautan};
  if(f.type==='monster'&&!isNew&&q&&q.type==='monster'){
    v.menit=q.menit!==undefined?q.menit:(q.minutes||15);
    v.kesulitan=q.kesulitan!==undefined?q.kesulitan:(q.difficulty||'easy');
    v.sisaDetik=Number(q.sisaDetik)||0;
    v.waktuSelesai=Number(q.waktuSelesai)||0;
    v.waktuMulai=Number(q.waktuMulai)||0;
    v.statusSesi=['idle','running','paused'].includes(q.statusSesi)?q.statusSesi:'idle';
    v.modeSesi=['countdown','countup'].includes(q.modeSesi)?q.modeSesi:'countdown';
    if(Number.isInteger(q.menitSelesai)&&q.menitSelesai>=0)v.menitSelesai=q.menitSelesai;
    if(Number.isInteger(q.koinSelesai)&&q.koinSelesai>=0)v.koinSelesai=q.koinSelesai;
  }
  const was=isNew?'belum':q.status, oldType=isNew?v.type:q.type, oldP=isNew?null:q.parentId; let t=q;
  if(isNew){
    t={id:uid(),items:[],aturanLama:false,...v};
    if(t.type==='monster'){t.menit=15;t.kesulitan='easy';t.sisaDetik=0;t.waktuSelesai=0;t.waktuMulai=0;t.statusSesi='idle';t.modeSesi='countdown';t.done=t.status==='selesai';t.paid=false}
    S.quests.unshift(t);
  }else{
    if(oldType!==v.type)anakDari(q.id).forEach(k=>{if(!bolehBerisi(v.type,k.type))k.parentId=null});
    Object.assign(q,v);
    if(t.type!=='monster'){delete t.menit;delete t.kesulitan;delete t.sisaDetik;delete t.waktuSelesai;delete t.waktuMulai;delete t.statusSesi;delete t.modeSesi;delete t.menitSelesai;delete t.koinSelesai;delete t.minutes;delete t.difficulty;delete t.done;delete t.paid;delete t.legacy}
    else if(!monsterLocked){t.done=t.status==='selesai';if(typeof t.paid!=='boolean')t.paid=false;if(!t.statusSesi)t.statusSesi='idle';if(!Number.isFinite(t.sisaDetik))t.sisaDetik=0;if(!Number.isFinite(t.waktuSelesai))t.waktuSelesai=0}
    if(t.type!=='mini')t.aturanLama=false;
  }
  if(nextPh.length)t.photoIds=nextPh;else delete t.photoIds;
  normQuest(t);
  const rawSteps=(f.steps||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30);
  if(t.type==='daily'){
    rawSteps.forEach(s=>t.items.push({id:uid(),text:s.slice(0,200),done:false,paid:false,coins:10,star:false,pri:false,sb:false,aturanLama:false}));
  }else if(t.type==='bos'){
    rawSteps.forEach(s=>S.quests.push({id:uid(),title:s.slice(0,120),note:'',type:'mini',status:'belum',parentId:t.id,isLocked:false,aturanLama:false,items:[]}));
  }else if(t.type==='mini'){
    rawSteps.forEach(s=>S.quests.push({id:uid(),title:s.slice(0,120),note:'',type:'elite',status:'belum',parentId:t.id,isLocked:false,aturanLama:false,items:[]}));
  }else if(t.type==='elite'){
    rawSteps.forEach(s=>S.quests.push({id:uid(),title:s.slice(0,120),note:'',type:'monster',status:'belum',parentId:t.id,minutes:15,difficulty:'easy',done:false,paid:false,isLocked:false,aturanLama:false,items:[]}));
  }
  if(rawSteps.length&&t.type!=='daily')open.add(t.id);
  if(t.type==='daily'||t.type==='monster'||anakDari(t.id).length>0||was==='selesai')sync(t);
  if(oldType!==t.type&&prog(t)[1]===0&&t.status==='belum')t.isLocked=false;
  if(t.status==='selesai'&&was!=='selesai')done(t);
  if(!isNew&&was==='selesai'&&t.status!=='selesai'){delete t.doneAt;delete t.selesai;if(t.bonusState==='pending'){delete t.bonusState;delete t.bonus;t.bonusStatus='none';t.bonusAmount=0}}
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
  if(isNew&&(t.type==='bos'||t.type==='mini'||t.type==='elite'))Pet.markFocus();
  save();fsClose();return t}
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
  const R=defaultRules();
  const curM=Number(q.menit!==undefined?q.menit:q.minutes);
  pickMin=R.monsterMinutes.includes(curM)?curM:25;
  const curD=q.kesulitan!==undefined?q.kesulitan:q.difficulty;
  pickDif=R.monsterDifficulties.includes(curD)?curD:'easy';
  const mins=R.monsterMinutes;
  const difs=['easy','medium','hard'];
  $('#dlg').innerHTML=`<div class="mpick">
    <h2>${tx('m_pick_title')}</h2>
    <p class="mpick-name"><b>${esc(q.title)}</b></p>
    <p class="note">${tx('m_pick_sub')}</p>
    <label>${tx('m_pick_min')}</label>
    <div class="ty mpick-opts" role="group" aria-label="${esc(tx('m_pick_min'))}">${mins.map(m=>`<button type="button" class="b s${pickMin===m?' on':''}" data-a="mpmin" data-m="${m}" aria-pressed="${pickMin===m}">${m} ${tx('d_min')}</button>`).join('')}</div>
    <label>${tx('m_pick_dif')}</label>
    <div class="ty mpick-opts" role="group" aria-label="${esc(tx('m_pick_dif'))}">${difs.map(df=>`<button type="button" class="b s${pickDif===df?' on':''}" data-a="mpdif" data-d="${df}" aria-pressed="${pickDif===df}">${tx('df_'+df)}</button>`).join('')}</div>
    <div class="acts"><button type="button" class="b" data-a="close">${tx('cancel')}</button><button type="button" class="b" data-a="mfree" data-q="${q.id}">${tx('m_pick_free_start')}</button><button type="button" class="b p" data-a="mgo" data-q="${q.id}">${tx('m_pick_go')}</button></div>
  </div>`;
  showD();
}
// Merender daftar quest tingkat atas saja pada tab Quest utama sesuai filter dan pencarian
function vQList(){
  const term=qSearch.trim().toLowerCase(), byId=new Map(S.quests.map(q=>[q.id,q])), hits=new Set();
  if(term){
    S.quests.forEach(q=>{
      if(((q.title||'')+' '+(q.note||'')).toLowerCase().includes(term)){
        hits.add(q.id);
        leluhur(q).forEach(a=>hits.add(a.id));
      }
    });
  }
  const list=S.quests.filter(q=>!(q.parentId&&byId.has(q.parentId))
    &&(filter==='all'||q.type===filter)
    &&(!term||hits.has(q.id)));
  const pend=list.filter(q=>q.status!=='selesai'), fini=list.filter(q=>q.status==='selesai');
  const cards=L=>L.map(q=>vCard(q,null)).join('');
  if(!list.length)return `<p class="empty">${tx(term?'q_nores':'q_empty')}</p>`;
  const more=pend.length>questLim?`<button type="button" class="b s" data-a="qmore" style="width:100%;margin:6px 0 0">${tx('show_more',pend.length-questLim)}</button>`:'';
  const doneSection=fini.length?(()=>{
    doneAuto=fini.length<=10;
    const op=doneOpen===null?doneAuto:doneOpen;
    return `<h3 class="sub" style="margin-top:22px"><button type="button" class="hd" data-a="dtgl" aria-expanded="${op}">${op?'▾':'▸'} ${tx('q_done',fini.length)}</button></h3>`
      +(op?cards(fini.slice(0,doneLim))+(fini.length>doneLim?`<button type="button" class="b s" data-a="dmore" style="width:100%;margin:6px 0 0">${tx('show_more',fini.length-doneLim)}</button>`:''):'')
  })():'';
  return cards(pend.slice(0,questLim))+more+doneSection}

// Merender layar penuh detail quest induk (Bos, Mini Bos, Elite) beserta daftar anak langsung dan tombol tambah
function vQuestDetail(q){
  const kids=anakDari(q.id), [n,t]=prog(q,kids), tt=tautanInfo(q);
  const estMiniBonus=q.type==='mini'&&!q.bonusState&&!q.bonusSnapshotPaid?hitungBonusMini(q):0;
  const bnsPending=(q.type==='mini'||q.type==='bos')&&(q.bonusState==='pending'||q.bonusStatus==='menunggu');
  const bnsCek=bnsPending?cekBonusWadah(q):null;
  const bnsHtml=bnsPending
    ?(!bnsCek.detail.punyaRefleksi
      ?`<button type="button" class="b s p" style="margin:6px 0" data-a="bclaim" data-q="${q.id}">${tx('r_claim',q.bonusAmount||q.bonus||0)}</button>`
      :(bnsCek.status==='menunggu'?`<small class="note">${tx('bns_wait_msg',formatAlasanBonus(bnsCek))}</small>`:''))
    :(estMiniBonus>0?`<small class="note">${tx('cl_bonus')}+${estMiniBonus} ${tx('coin_u')}</small>`:'');
  const ecoMap=hitungInfoMonsterWadah(kids.filter(k=>k.type==='monster'));
  const pend=kids.filter(k=>k.status!=='selesai'&&k.done!==true);
  const fini=kids.filter(k=>k.status==='selesai'||k.done===true);
  return `<div class="qdet">
    <div class="fsb">
      <button type="button" class="b" data-a="qback">${tx('fs_back')}</button>
      <h2>${esc(q.title)}</h2>
      <button type="button" class="b s p" data-a="addchild" data-q="${q.id}" aria-label="${esc(tx('nav_add_child'))}">${tx('nav_add_child')}</button>
    </div>
    <section class="c">
      <div class="row" style="flex-wrap:wrap;gap:6px">
        <span class="t ${q.type}">${TP[q.type]}</span>
        <span class="t ${q.status}">${ST[q.status]}</span>
        ${tt?`<span class="lbm" role="img" aria-label="${esc(tt.label)}" title="${esc(tt.label)}">${tt.icon}</span>`:''}
      </div>
      <small style="display:block;margin-top:8px">${tx('q_prog',n,t,t?Math.round(n/t*100):0)}${kids.length?tx('q_children',kids.length):''}</small>
      <div class="bar"><i style="width:${t?n/t*100:0}%"></i></div>
      ${photoView(q.photoIds)}
      ${q.note?`<p class="note">${esc(q.note)}</p>`:''}
      ${q.reflection?`<p class="note">“${esc(q.reflection)}”</p>`:''}
      ${bnsHtml}
      <div class="bar2">
        <button type="button" class="b s push" data-a="edq" data-q="${q.id}">${tx('edit')}</button>
        <button type="button" class="b s" data-a="delq" data-q="${q.id}">${tx('del')}</button>
      </div>
    </section>
    <h3 class="sub">${tx(q.type==='bos'?'q_minis':'q_sublist')}</h3>
    ${kids.length?pend.map(k=>vCard(k,ecoMap)).join('')+fini.map(k=>vCard(k,ecoMap)).join(''):`<p class="note">${tx(q.type==='bos'?'q_nokids':'q_nochildren')}</p>`}
  </div>`;
}

// Merender tampilan utama tab Quest dengan 6 tombol filter dan kotak pencarian
function vQuest(){
  return `<div class="fgrid">${['all','bos','mini','elite','monster','daily'].map(k=>`<button type="button" class="b s ${filter===k?'on':''}" data-a="flt" data-k="${k}" aria-pressed="${filter===k}">${tx('f_'+k)}</button>`).join('')}</div>
  <div class="srch" style="margin-top:10px"><input type="text" id="qs" maxlength="60" value="${esc(qSearch)}" placeholder="${esc(tx('q_search'))}" aria-label="${esc(tx('q_search'))}" autocomplete="off"><button type="button" class="x" id="qsx" data-a="qsx" aria-label="${esc(tx('q_clear'))}" ${qSearch?'':'hidden'}>✕</button></div>
  <div id="ql">${vQList()}</div>`}

// Menghitung peta pengali penuh dan nilai koin setiap Monster dalam satu induk menggunakan Economy
function hitungInfoMonsterWadah(daftarMonster){
  const map=new Map();
  if(!Array.isArray(daftarMonster)||!daftarMonster.length)return map;
  const payload=daftarMonster.map(m=>{const mnt=Number.isInteger(m.menitSelesai)&&m.menitSelesai>=0?m.menitSelesai:(m.menit!==undefined?m.menit:(m.minutes||15));const dif=m.kesulitan!==undefined?m.kesulitan:(m.difficulty||'easy');return{...m,minutes:mnt,menit:mnt,difficulty:dif,kesulitan:dif}});
  const hasEco=typeof Economy!=='undefined'&&Economy&&typeof Economy.tentukanPengali==='function';
  const hasil=hasEco?Economy.tentukanPengali(payload):payload;
  hasil.forEach((item,idx)=>{
    const asal=daftarMonster[idx]||item;
    const mnt=Number.isInteger(asal.menitSelesai)&&asal.menitSelesai>=0?asal.menitSelesai:(Number(asal.menit!==undefined?asal.menit:asal.minutes)||15);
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
    const paused=!done&&q.statusSesi==='paused';
    const targetMinutes=Number(q.menit!==undefined?q.menit:q.minutes)||15;
    const mnt=done&&Number.isInteger(q.menitSelesai)&&q.menitSelesai>=0?q.menitSelesai:targetMinutes;
    const info=done?((ecoInfo&&ecoInfo.get(q.id))||hitungInfoMonsterWadah([q]).get(q.id)||{pengali:1,koin:15}):null;
    const actBtn=done
      ?`<small class="tg">${mnt}${tx('d_min')} · +${info.koin}</small>`
      :(paused
        ?`<small class="tg">${tx(q.modeSesi==='countup'?'m_paused_elapsed':'m_paused_rem',fmtMMSS(q.sisaDetik||0))}</small><button type="button" class="b s p" data-a="mresume" data-q="${q.id}">${tx('m_resume')}</button>`
        :`<button type="button" class="b s p" data-a="mstart" data-q="${q.id}">${tx('m_start')}</button>`);
    return `<article class="c mcard">
      <div class="row mcard-row">
        <span class="t monster">${TP.monster}</span>
        <span class="mcard-title${done?' dn':''}">${esc(q.title)}</span>
        ${actBtn}
        <button type="button" class="b s mcard-sec" data-a="edq" data-q="${q.id}">${tx('edit')}</button>
        <button type="button" class="b s mcard-sec" data-a="delq" data-q="${q.id}" aria-label="${esc(tx('del'))}">✕</button>
      </div>
      ${q.note?`<p class="note">${esc(q.note)}</p>`:''}
    </article>`;
  }
  if(q.type==='daily'){
    const[n,t]=prog(q), pct=t?Math.round(n/t*100):0;
    return `<article class="c qcard"><button type="button" class="hd${open.has(q.id)?' hp':''}" data-a="tgl" data-q="${q.id}" aria-expanded="${open.has(q.id)}">
      <span class="qcard-top"><span class="t ${q.type}">${TP[q.type]}</span><span class="t ${q.status}">${ST[q.status]}</span></span>
      <span class="ttl">${esc(q.title)}</span>
      <span class="qcard-meta"><span>${tx('q_prog_n',n,t)}</span><b class="qcard-pct">${pct}%</b></span>
      <span class="bar" style="display:block"><i style="width:${pct}%"></i></span></button>
      ${open.has(q.id)?`<button type="button" class="b s at" data-a="atur" data-q="${q.id}" aria-pressed="${aturS.has(q.id)}">${tx(aturS.has(q.id)?'atur_done':'atur')}</button>`+vBody(q):''}</article>`;
  }
  const kids=anakDari(q.id),[n,t]=prog(q,kids), pct=t?Math.round(n/t*100):0, tt=tautanInfo(q);
  return `<article class="c qcard"><button type="button" class="hd qnav-hd" data-a="qnav" data-q="${q.id}">
    <span class="qcard-top"><span class="t ${q.type}">${TP[q.type]}</span><span class="t ${q.status}">${ST[q.status]}</span>${tt?`<span class="lbm" role="img" aria-label="${esc(tt.label)}" title="${esc(tt.label)}">${tt.icon}</span>`:''}</span>
    <span class="ttl">${esc(q.title)}</span>
    <span class="qcard-meta"><span>${tx('q_prog_n',n,t)}${kids.length?tx('q_children',kids.length):''}</span><b class="qcard-pct">${pct}%</b></span>
    <span class="bar" style="display:block"><i style="width:${pct}%"></i></span></button>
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
  return (q.note?`<p class="note">${esc(q.note)}</p>`:'')+(q.reflection?`<p class="note">“${esc(q.reflection)}”</p>`:'')
    +(at?`<small class="note">${tx('q_dly')}</small>`:'')+stNote()
    +q.items.map(row).join('')
    +`<form class="row" ${d} autocomplete="off"><input type="text" maxlength="200" placeholder="${esc(tx('q_ph'))}" aria-label="${esc(tx('q_ph'))}" required><button class="b s">${tx('add')}</button></form>`
    +`<div class="bar2"><button type="button" class="b s push" data-a="edq" ${d}>${tx('edit')}</button><button type="button" class="b s" data-a="delq" ${d}>${tx('del')}</button></div>`;
}

