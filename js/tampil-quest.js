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
function fsRead(){ // ambil isi form ke draf sebelum digambar ulang agar ketikan pengguna tidak pernah hilang
  if(!fs)return;
  if(fs.noread){fs.noread=false;return}
  if(fs.k==='notes'){const t=$('#nt'),g=$('#ntag');if(t)nd.text=t.value;if(g)nd.tag=NTAGS.includes(g.value)?g.value:'';return}
  if(fs.k==='pfrows'){document.querySelectorAll('#app [data-pr]').forEach(el=>{const n=+el.dataset.n,f=el.dataset.pr;if(fs.rows[n]===undefined)return;if(f==='_')fs.rows[n]=el.value;else fs.rows[n][f]=el.value});return}
  const f=$('#fsf');if(!f)return;
  if(fs.k==='labos'){if($('#lbt'))lbd=lbRead();return}
  if(fs.k==='prof'){const v=new FormData(f);fs.name=String(v.get('n')??fs.name);fs.bio=String(v.get('b')??fs.bio);return}
  if(fs.k==='pedit'){const v=new FormData(f);fs.title=String(v.get('ti')??fs.title);if(fs.g==='skills'){fs.level=String(v.get('lv')??fs.level);fs.desc=String(v.get('ds')??fs.desc)}else{const tn=$('#tn');if(tn)fs.traitDraft=tn.value}return}
  if(fs.k==='quest'){const v=Object.fromEntries(new FormData(f)),d=fs.d;
    d.title=v.title??d.title;d.note=v.note??d.note;d.steps=v.steps??d.steps;
    if(v.parent!==undefined)d.parent=v.parent;if(v.status!==undefined)d.status=v.status;
    if(f.elements.linked)d.linked=f.elements.linked.checked}}
function vFsLabos(){
  const L=lbd||S.labos||{title:'',why:'',futureScene:''}, has=!!S.labos, conf=fs.conf;
  return `<form id="fsf" class="lbf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('lb_t')}</h2></div>
  <p class="lbk" style="margin-top:14px">${tx('lb_k')}</p><p class="note">${tx('lb_sub')}</p>
  <label for="lbt">${tx('lb_name')}</label><input type="text" id="lbt" name="title" maxlength="120" value="${esc(L.title)}" placeholder="${esc(tx('lb_ph'))}">
  <label for="lbw">${tx('lb_why')}</label><textarea id="lbw" name="why" rows="5" maxlength="600">${esc(L.why)}</textarea>
  <label for="lbs">${tx('lb_scene')}</label><textarea id="lbs" name="scene" rows="5" maxlength="600">${esc(L.futureScene)}</textarea>
  ${photoEditor('labos',fs.photoIds)}
  ${conf?`<p class="note" role="alert" style="font-weight:700;margin-top:18px">${tx(conf==='capai'?'lb_cq2':'lb_cq1')}</p><div class="fsa"><button type="button" class="b" data-a="lbn">${tx('cancel')}</button><button type="button" class="b p" data-a="lby" data-k="${conf}">${tx('lb_yes')}</button></div>`
  :`<div class="fsa">${has?`<button type="button" class="b" data-a="lbg" data-k="ganti">${tx('lb_swap')}</button><button type="button" class="b" data-a="lbg" data-k="capai">${tx('lb_done')}</button>`:''}<button class="b p">${tx('lb_save')}</button></div>`}</form>`}
const fsAuto=()=>{const{q,d,isNew}=fs,hi=!!(q&&q.items&&q.items.length); // status otomatis mengikuti progres item
  return (d.type==='daily'&&!hi)||(!isNew&&(hi||(d.type==='bos'&&S.quests.some(k=>k.parentId===q.id))))};
function openQ(q,pre){ // buka form Bos / Mini Bos / Daily Quest sebagai layar penuh (tipe awal mengikuti filter aktif bila tidak ditentukan)
  const isNew=!q, b=q||{type:!pre&&(filter==='bos'||filter==='daily')?filter:'mini',status:'belum',title:'',note:'',...pre};
  fsShow({k:'quest',q:q||null,isNew,photoAdded:[],photoBase:[...(q?.photoIds||[])],d:{title:b.title||'',note:b.note||'',type:b.type,status:b.status||'belum',parent:b.parentId||'',linked:!!b.linkedToLabos,steps:'',photoIds:[...(b.photoIds||[])]}})}
function vFsQuest(){
  const{q,d,isNew}=fs, T=d.type, hi=!!(q&&q.items&&q.items.length), auto=fsAuto(), stVal=auto?(T==='daily'&&!hi?'belum':(q?q.status:'belum')):d.status, bos=S.quests.filter(b=>b.type==='bos'&&b.id!==(q&&q.id));
  const opt=(o,cur)=>Object.entries(o).map(([k,v])=>`<option value="${k}" ${cur===k?'selected':''}>${v}</option>`).join('');
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('fs_'+T+(isNew?'_new':'_edit'))}</h2></div>
  <label>${tx('f_type')}</label><div class="ty" role="group" aria-label="${esc(tx('f_type'))}">${['bos','mini','daily'].map(k=>`<button type="button" class="b s${T===k?' on':''}" data-a="fst" data-k="${k}" aria-pressed="${T===k}">${TP[k]}</button>`).join('')}</div>
  <label for="fx_t">${tx('f_title')}</label><input type="text" id="fx_t" name="title" maxlength="120" value="${esc(d.title)}">
  <label for="fx_n">${tx('f_note')}</label><textarea id="fx_n" name="note" rows="3" maxlength="300">${esc(d.note)}</textarea>
  ${T==='daily'?'':photoEditor('quest',d.photoIds)}
  ${T==='mini'?`<label for="fx_p">${tx('f_parent')}</label><select id="fx_p" name="parent"><option value="">${tx('none')}</option>${bos.map(b=>`<option value="${b.id}" ${d.parent===b.id?'selected':''}>${esc(b.title)}</option>`).join('')}</select>`:''}
  <label for="fx_s">${tx('f_status')}</label><select id="fx_s" name="status" ${auto?'disabled':''}>${opt(ST,stVal)}</select>${auto?`<small class="note">${tx('f_auto')}</small>`:''}
  ${T==='bos'?`<label class="ckr"><input type="checkbox" name="linked" ${d.linked?'checked':''}>${tx('lb_link')}</label>`:''}
  <label for="fx_l">${tx('fs_steps')}</label><textarea id="fx_l" name="steps" rows="4" maxlength="6000" placeholder="${esc(tx('fs_stepsp'))}">${esc(d.steps)}</textarea><small class="note">${tx(T==='daily'?'fs_stepsd':'fs_stepsn')}</small>
  <div class="fsa"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}
function fsSubmit(e){
  e.preventDefault();if(!fs)return;fsRead();
  if(fs.k==='labos'){ // simpan LABOS (Enter saat konfirmasi tidak menyimpan)
    if(fs.conf)return;const v=lbd||lbRead();
    v.photoIds=[...(fs.photoIds||[])];
    if(!v.title){toast(tx('lb_need'));$('#lbt')?.focus();return}
    const next=commitPhotoList(fs.photoBase,cleanPhotoIds(v.photoIds,3));
    if(next.length)v.photoIds=next;else delete v.photoIds;
    if(S.labos){Object.assign(S.labos,v);if(next.length)S.labos.photoIds=next;else delete S.labos.photoIds}else S.labos={id:uid(),...v,startedAt:Date.now()};
    lbd=null;save();fsClose();toast(tx('lb_saved'));return}
  if(fs.k==='prof'){ // simpan nama & bio Profil
    S.profile.name=fs.name.trim();S.profile.bio=fs.bio.trim();bioOpen=false;save();fsClose();return}
  if(fs.k==='pedit'){ // simpan Karakteristik / Keahlian
    const tn=$('#tn');
    if(tn&&document.activeElement===tn){if(tn.value.trim()){fs.traits.push(tn.value.trim());fs.traitDraft='';fs.noread=true;render();$('#tn')?.focus()}return} // Enter di kolom ciri: tambah ciri, tetap di form
    if(!fs.title.trim()){toast(tx('p_need'));$('#app [name=ti]')?.focus();return}
    if(fs.traitDraft&&fs.traitDraft.trim())fs.traits.push(fs.traitDraft.trim());
    const P=S.profile[fs.g], isS=fs.g==='skills';let r=fs.id&&P.find(x=>x.id===fs.id);
    if(!r){r={id:uid()};P.push(r)}
    r.icon=hasI(fs.icon)?fs.icon:'award';
    if(isS){r.name=fs.title.trim();r.level=LV.includes(fs.level)?fs.level:'Pemula';r.desc=fs.desc.trim()}else{r.title=fs.title.trim();r.traits=fs.traits}
    save();fsClose();return}
  if(fs.k==='pfrows'){ // simpan baris Kepribadian / Hobi / Sedang dipelajari
    const g=fs.g;
    S.profile[g]=fs.rows.map(r=>{const icon=hasI(r.icon)?r.icon:'';return g==='hobbies'?{name:String(r.name).trim(),icon}:g==='personality'?{label:String(r.label).trim(),value:String(r.value).trim(),icon}:{topic:String(r.topic).trim(),status:r.status==='selesai'?'selesai':'sedang',icon}})
      .filter(r=>g==='hobbies'?r.name:g==='personality'?r.label||r.value:r.topic);
    save();fsClose();return}
  const q=fs.q, isNew=fs.isNew, f=fs.d, title=f.title.trim();
  if(!title){toast(tx('f_need'));$('#fx_t')?.focus();return} // judul hanya spasi ditolak
  const maxPh=f.type==='bos'?2:f.type==='mini'?1:0;
  const nextPh=commitPhotoList(fs.photoBase,(f.photoIds||[]).slice(0,maxPh));
  const v={title,note:f.note.trim(),type:f.type,status:fsAuto()?(q?q.status:'belum'):f.status,parentId:f.type==='mini'&&f.parent?f.parent:null,linkedToLabos:f.type==='bos'&&!!f.linked};
  const was=isNew?'belum':q.status, oldType=isNew?v.type:q.type, oldP=isNew?null:q.parentId; let t=q;
 if(isNew){t={id:uid(),items:[],aturanLama:false,...v};S.quests.unshift(t)}
  else{if(q.type==='bos'&&v.type!=='bos')S.quests.forEach(k=>{if(k.parentId===q.id)k.parentId=null}); // Bos berubah tipe: lepaskan anaknya agar tidak jadi quest hantu
    Object.assign(q,v);if(t.type!=='mini')t.aturanLama=false}
  if(nextPh.length)t.photoIds=nextPh;else delete t.photoIds;
  normQuest(t); // item dan penanda quest disamakan dengan tipe barunya (Daily <-> Bos/Mini Bos)
  f.steps.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30).forEach(s=>t.items.push(t.type==='daily'?{id:uid(),text:s.slice(0,200),done:false,paid:false,coins:10,star:false,pri:false,sb:false,aturanLama:false}:{id:uid(),text:s.slice(0,200),done:false,paid:false,minutes:15,difficulty:'easy',aturanLama:false})); // langkah awal opsional (satu per baris)
  if(t.items.length>0||(t.type==='bos'&&S.quests.some(k=>k.parentId===t.id))||(t.type==='daily'&&t.items.length===0))sync(t); // status mengikuti progres item
  if(oldType!==t.type&&!t.items.length&&t.status==='belum')t.isLocked=false;
  if(t.status==='selesai'&&was!=='selesai')done(t);
  if(!isNew&&was==='selesai'&&t.status!=='selesai')delete t.doneAt;
  if(t.type==='daily')delete t.doneAt; // Daily tidak memakai tanggal selesai
  else if(t.status==='selesai'){ // quest selesai (mis. hasil ubah dari Daily) wajib punya tanggal selesai agar muncul di Perjalanan, dan tidak membayar bonus lagi
    if(!(t.doneAt>0))t.doneAt=Date.now();
    if(t.type==='mini'&&!t.bonusState)t.bonusState='paid';
    if(t.type==='bos')t.divPaid=true}
  [t.parentId,oldP].forEach(id=>{const p=Q(id);if(p){upd(p);payBosDiv(p)}}); // progress dan dividen Bos induk ikut diperbarui
  syncTodayLog(); // tipe quest bisa berubah dari/ke Daily
  if(t.type!=='daily'&&t.status!=='belum')t.isLocked=true;
  if(isNew&&(t.type==='bos'||t.type==='mini'))Pet.markFocus();
  save();fsClose()}
function lbCele(title){ // perayaan hangat: percikan lembut naik perlahan (statis bila gerak dikurangi)
  const c=['var(--honey)','var(--pri)','var(--sage)'];
  $('#dlg').innerHTML=`<div class="cele"><div class="spk" aria-hidden="true">${Array.from({length:14},(_,k)=>`<i style="left:${(k*7+3)%96}%;animation-delay:${(k%6)*.4}s;background:${c[k%3]}"></i>`).join('')}</div>${ico('award')}<h2>${tx('lb_cele')}</h2><p><b>${esc(title)}</b></p><p class="note">${tx('lb_celem')}</p></div><div class="acts"><button type="button" class="b p" data-a="close">${tx('lb_go')}</button></div>`;
  Pet.markProud();showD()}
function vQList(){ // daftar quest memakai indeks relasi sekali per render; hasil yang masuk DOM dibatasi halaman
  const term=qSearch.trim().toLowerCase(), children=new Map(), byId=new Map(S.quests.map(q=>[q.id,q])), textHits=new Set(), hits=new Set();
  S.quests.forEach(q=>{
    if(q.parentId){if(!children.has(q.parentId))children.set(q.parentId,[]);children.get(q.parentId).push(q)}
    if(term&&((q.title||'')+' '+(q.note||'')).toLowerCase().includes(term))textHits.add(q.id);
  });
  if(term){
    textHits.forEach(id=>hits.add(id));
    S.quests.forEach(q=>{if(q.parentId&&textHits.has(q.id))hits.add(q.parentId)});
  }
  const list=S.quests.filter(q=>(filter==='all'||q.type===filter)
    &&!(filter==='all'&&q.parentId&&byId.get(q.parentId)?.type==='bos')
    &&(!term||hits.has(q.id)));
  if(term)list.forEach(q=>{if(q.type==='bos'&&!textHits.has(q.id))open.add(q.id)}); // Bos yang cocok lewat Mini Bos dibuka otomatis
  const pend=list.filter(q=>q.status!=='selesai'), fini=list.filter(q=>q.status==='selesai');
  const cards=L=>L.map(q=>vCard(q,false,children)).join('');
  if(!list.length)return `<p class="empty">${tx(term?'q_nores':'q_empty')}</p>`;
  const more=pend.length>questLim?`<button type="button" class="b s" data-a="qmore" style="width:100%;margin:6px 0 0">${tx('show_more',pend.length-questLim)}</button>`:'';
  const doneSection=fini.length?(()=>{
    doneAuto=fini.length<=10;
    const op=doneOpen===null?doneAuto:doneOpen;
    return `<h3 class="sub" style="margin-top:22px"><button type="button" class="hd" data-a="dtgl" aria-expanded="${op}">${op?'▾':'▸'} ${tx('q_done',fini.length)}</button></h3>`
      +(op?cards(fini.slice(0,doneLim))+(fini.length>doneLim?`<button type="button" class="b s" data-a="dmore" style="width:100%;margin:6px 0 0">${tx('show_more',fini.length-doneLim)}</button>`:''):'')
  })():'';
  return cards(pend.slice(0,questLim))+more+doneSection}
function vQuest(){
  return escBar()+`<div class="fgrid">${['all','bos','mini','daily'].map(k=>`<button type="button" class="b s ${filter===k?'on':''}" data-a="flt" data-k="${k}" aria-pressed="${filter===k}">${tx('f_'+k)}</button>`).join('')}</div>
  <div class="srch" style="margin-top:10px"><input type="text" id="qs" maxlength="60" value="${esc(qSearch)}" placeholder="${esc(tx('q_search'))}" aria-label="${esc(tx('q_search'))}" autocomplete="off"><button type="button" class="x" id="qsx" data-a="qsx" aria-label="${esc(tx('q_clear'))}" ${qSearch?'':'hidden'}>✕</button></div>
  <div id="ql">${vQList()}</div>`}

function vCard(q,nest,children){
  const kids=children?children.get(q.id)||[]:S.quests.filter(k=>k.parentId===q.id),[n,t]=prog(q,kids);
    return `<article class="c${nest?' nest':''}"><button type="button" class="hd${open.has(q.id)?' hp':''}" data-a="tgl" data-q="${q.id}" aria-expanded="${open.has(q.id)}">
    <span class="t ${q.type}">${TP[q.type]}</span> <span class="t ${q.status}">${ST[q.status]}</span>
    ${q.linkedToLabos&&S.labos?`<span class="lbm" role="img" aria-label="${tx('lb_link')}" title="${tx('lb_link')}">✦</span>`:''}<span class="ttl">${esc(q.title)}</span>
    <small>${tx('q_prog',n,t,t?Math.round(n/t*100):0)}${kids.length?tx('q_kids',kids.length):''}</small>
    <span class="bar" style="display:block"><i style="width:${t?n/t*100:0}%"></i></span></button>
    ${q.type==='daily'?'':photoView(q.photoIds)}
    ${open.has(q.id)?`<button type="button" class="b s at" data-a="atur" data-q="${q.id}" aria-pressed="${aturS.has(q.id)}">${tx(aturS.has(q.id)?'atur_done':'atur')}</button>`+vBody(q,kids,children):''}</article>`}

function vBody(q,kids,children){ // Menjalani: kotak centang + teks + nilai koin; Atur: ▲ ▼ ✕, edit teks, menit/kesulitan (terkunci setelah Bos/Mini Bos dikerjakan)
  const d=`data-q="${q.id}"`, L=q.items.length, at=aturS.has(q.id), dly=q.type==='daily', lk=!dly&&isLk(q), pr=dly?prio():null, hard=q.items.filter(i=>i.difficulty==='hard').length;
  const opt=(a,c,f)=>a.map(v=>`<option value="${v}" ${v==c?'selected':''}>${f(v)}</option>`).join(''),
    mO=c=>opt(MINS,c,v=>v+' '+tx('d_min')), dO=c=>opt(['easy','medium','hard'],c,v=>tx('df_'+v)), cO=c=>opt([...new Set([10,15,20,25,30,c])].sort((a,b)=>a-b),c,v=>v+' '+tx('coin_u'));
  const tag=it=>dly?'':`<small class="tg">${it.minutes}${tx('d_min')} · ×${mult(q,it)} · +${koinItem(q,it)}</small>`;
  const row=(it,k)=>at?`<div class="ir"><div class="row"><input type="text" class="${it.done?'dn':''}" maxlength="200" value="${esc(it.text)}" data-a="ren" ${d} data-i="${it.id}" aria-label="${tx('q_item')}"></div>
    <div class="row irr"><div class="irl"><input type="checkbox" data-a="chk" ${d} data-i="${it.id}" ${it.done?'checked':''}>
    ${dly?`<select data-sel="icoin" ${d} data-i="${it.id}" aria-label="${esc(tx('dq_val'))}">${cO(it.coins)}</select>${starB(q,it)}`:`<select data-sel="imin" ${d} data-i="${it.id}" ${lk?'disabled':''} aria-label="Menit">${mO(it.minutes)}</select><select data-sel="idif" ${d} data-i="${it.id}" ${lk?'disabled':''} aria-label="Kesulitan">${dO(it.difficulty)}</select>`}${tag(it)}</div>
    <div class="irb"><button type="button" class="b s" data-a="mv" data-d="-1" ${d} data-i="${it.id}" ${k?'':'disabled'} aria-label="${tx('up')}">▲</button>
    <button type="button" class="b s" data-a="mv" data-d="1" ${d} data-i="${it.id}" ${k<L-1?'':'disabled'} aria-label="${tx('down')}">▼</button>
    <button type="button" class="b s" data-a="deli" ${d} data-i="${it.id}" aria-label="${tx('deli')}">✕</button></div></div></div>`
    :(dly?dRow(q,it,pr):`<label class="ck"><input type="checkbox" data-a="chk" ${d} data-i="${it.id}" ${it.done?'checked':''}><span class="${it.done?'dn':''}">${esc(it.text)}</span>${tag(it)}</label>`);
  const estMiniBonus=q.type==='mini'&&!q.bonusState?hitungBonusMini(q):0;
  return (q.note?`<p class="note">${esc(q.note)}</p>`:'')+(q.reflection?`<p class="note">“${esc(q.reflection)}”</p>`:'')
    +(q.bonusState==='pending'?`<button type="button" class="b s p" style="margin:6px 0" data-a="bclaim" ${d}>${tx('r_claim',q.bonus)}</button>`:(estMiniBonus>0?`<small class="note">${tx('cl_bonus')}+${estMiniBonus} ${tx('coin_u')}</small>`:''))
    +(at?`<small class="note">${tx(dly?'q_dly':'q_each2')}</small>`:'')+(dly?stNote():'')
    +(at&&lk?`<small class="note">${tx('q_lock')}</small>`:'')
    +(at&&!dly&&!lk&&hard>hq(q)?`<small class="note">${tx('q_hardfull')}</small>`:'')
    +q.items.map(row).join('')
    +`<form class="row" ${d} autocomplete="off"><input type="text" maxlength="200" placeholder="${esc(tx('q_ph'))}" aria-label="${esc(tx('q_ph'))}" required><button class="b s">${tx('add')}</button></form>`
    +(q.type==='bos'?`<h3 class="sub">${tx('q_minis')}</h3>`+(kids.length?kids.map(k=>vCard(k,1,children)).join(''):`<p class="note">${tx('q_nokids')}</p>`):'')
    +`<div class="bar2">${q.type==='bos'?`<button type="button" class="b s" data-a="addm" ${d}>${tx('q_addm')}</button>`:''}
      <button type="button" class="b s push" data-a="edq" ${d}>${tx('edit')}</button>
      <button type="button" class="b s" data-a="delq" ${d}>${tx('del')}</button></div>`}

