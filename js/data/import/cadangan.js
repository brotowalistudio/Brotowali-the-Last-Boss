// @tugas: Validasi, impor, penggabungan, dan pemulihan cadangan state
// Memastikan state hasil migrasi memenuhi versi dan relasi inti skema saat ini.
function validasiInvarianState(state){
  if(!isO(state)||state.v!==SCHEMA_VERSION){
    throw new Error(`Migrasi dibatalkan (Invarian Versi): versi state akhir harus bernilai ${SCHEMA_VERSION}.`);
  }
  if(!Array.isArray(state.quests)||!Array.isArray(state.chapters)||!Array.isArray(state.relik)||!isO(state.economy)){
    throw new Error('Migrasi dibatalkan (Invarian Struktur): struktur inti state tidak lengkap.');
  }
  const questIds=new Set(state.quests.map(q=>q.id));
  for(const q of state.quests){
    if(q.parentId!==null&&q.parentId!==undefined){
      if(typeof q.parentId!=='string'||!q.parentId||q.parentId===q.id||!questIds.has(q.parentId)){
        throw new Error(`Migrasi dibatalkan (Invarian Induk): quest "${q.title||q.id}" memiliki parentId yatim "${q.parentId}".`);
      }
    }
  }
  return true;
}

// Memvalidasi cadangan, memigrasikan state sesuai skema, lalu menyiapkan kandidat impor.
function normalizeBackupText(raw){
  if(typeof raw!=='string')throw new Error(tx('imp_bad'));
  return raw.replace(/[\uFEFF\u200B-\u200D\u2060]/g,'').replace(/[“”]/g,'"').trim()}
function parseBackupJSON(raw){
  let o;
  try{o=JSON.parse(normalizeBackupText(raw))}
  catch(error){
    if(error instanceof SyntaxError)throw new Error(tx('imp_json_bad'));
    throw error}
  if(!isO(o))throw new Error(tx('imp_bad'));
  if('format' in o&&o.format!=='btlb-backup')throw new Error(tx('imp_bad'));
  const wrapped=o.format==='btlb-backup'||(('app' in o||'version' in o)&&(isO(o.state)||isO(o.data)));
  const source=wrapped?(isO(o.state)?o.state:o.data):o;
  if(!isO(source))throw new Error(tx('imp_bad'));
  if(wrapped&&o.version!==undefined&&o.version!==1&&o.version!==SCHEMA_VERSION)throw new Error(tx('imp_bad'));
  if(wrapped&&o.photos!==undefined&&!isO(o.photos))throw new Error(tx('imp_bad'));
  return{o,wrapped,source}}
async function imp(raw){try{
  const {o,wrapped,source}=parseBackupJSON(raw);
  if(!Array.isArray(source.quests)||!Array.isArray(source.shop)||!isO(source.profile))throw new Error(tx('imp_bad'));

  const rawStateVer=source.v===undefined?(wrapped?(o.version||SCHEMA_VERSION):1):Number(source.v);
  if(!Number.isInteger(rawStateVer)||rawStateVer<1||rawStateVer>SCHEMA_VERSION)throw new Error(tx('imp_bad'));
  if(wrapped&&o.version===1&&rawStateVer>SCHEMA_VERSION)throw new Error(tx('imp_bad'));

  // Jalankan migrasi & pemeriksaan invarian SEBELUM menampilkan konfirmasi atau menyentuh database
  const activeAccount=typeof AccountManager!=='undefined'?AccountManager.getActiveAccount():null;
  const activeUid=activeAccount?.uid||null;
  const versionedSource={...source,v:rawStateVer,ownerUid:activeUid,account:activeUid?activeAccount:(source.account||{})};
  const migrated=rawStateVer<SCHEMA_VERSION?migrasiState(versionedSource):versionedSource;
  const f=fix({...mg(migrated),ownerUid:activeUid,localUpdatedAt:Date.now(),account:activeUid?activeAccount:migrated.account});
  validasiInvarianState(f);

  const photos=[],photoIds=allPhotoIds(f);
  if(wrapped){
    for(const [id,p] of Object.entries(o.photos||{})){
      if(!photoIds.has(id))continue;
      if(!isO(p))throw new Error(tx('imp_bad'));
      photos.push([id,base64Blob(p.data,p.type)]);
    }
    if([...photoIds].some(id=>!photos.some(([photoId])=>photoId===id)))throw new Error(tx('imp_bad'));
  }
  const candidate={state:f,photos};
  if(!hasData()){await importCandidate(candidate,false);return}
  const c=$('#cdlg');cbFn=null;
  c.innerHTML=`<h3>${tx('imp_mode_t')}</h3><p class="cm">${esc(tx('imp_mode_m'))}</p><div class="acts"><button type="button" class="b" data-a="no">${tx('cancel')}</button><button type="button" class="b" data-a="impo">${tx('imp_over')}</button><button type="button" class="b p" data-a="impm">${tx('imp_merge')}</button></div>`;
  window._impCand=candidate;showC();
}catch(e){
  console.error('BTLB import failed',e);
  toast(e&&typeof e.message==='string'?e.message:tx('imp_bad'));
}}

// Memetakan foto impor ke ID unik dalam namespace pemilik aktif tanpa membaca foto akun lain.
async function remapImportedPhotos(candidate){
  const {state,photos}=candidate, blobs=new Map(photos), remapped=[], idMap=new Map(), existing=new Set(await BTLBDB.photoKeys(S.ownerUid||null));
  const swap=list=>(list||[]).map(id=>{
    if(!blobs.has(id))return id;
    if(!idMap.has(id)){
      let next=uid();while(existing.has(next)||blobs.has(next))next=uid();
      existing.add(next);idMap.set(id,next);remapped.push([next,blobs.get(id)]);
    }
    return idMap.get(id)});
  const remapEntity=ent=>{
    if(!isO(ent))return;
    if(Array.isArray(ent.photoIds)&&ent.photoIds.length)ent.photoIds=swap(ent.photoIds);
    if(typeof ent.photoId==='string'&&ent.photoId){
      const[nextId]=swap([ent.photoId]);
      if(nextId)ent.photoId=nextId;
    }
    if(Array.isArray(ent.foto)&&ent.foto.length)ent.foto=swap(ent.foto);
    else if(typeof ent.foto==='string'&&ent.foto){
      const[nextId]=swap([ent.foto]);
      ent.foto=nextId?[nextId]:[];
    }
  };
  remapEntity(state.labos);
  (state.labosArchive||[]).forEach(remapEntity);
  (state.chapters||[]).forEach(remapEntity);
  (state.quests||[]).forEach(remapEntity);
  (state.notes||[]).forEach(remapEntity);
  (state.relik||[]).forEach(remapEntity);
  remapEntity(state.profile);
  candidate.photos=remapped;
}

async function importCandidate(candidate,merge){
  if(importing||appOutdated){if(appOutdated)markAppOutdated();return}
  importing=true;
  const busy=$('#busyDlg');
  try{
    if(busy&&!busy.open){busy.innerHTML=`<p>${tx('db_wait')}</p>`;busy.showModal()}
    if(merge)await remapImportedPhotos(candidate);
    const previous=S;
    let next;
    if(merge){
      S=fix(JSON.parse(JSON.stringify(previous)));
      try{applyMerge(candidate.state);next=S}finally{S=previous}
    }else next=candidate.state;
    next.localUpdatedAt=Date.now();
    if(typeof TUTORIAL_KEYS!=='undefined'&&hasData(next)){
      if(!next.prefs||typeof next.prefs!=='object')next.prefs={};
      next.prefs.seenTips=[...TUTORIAL_TIPS];
      next.prefs.tutSeen=[...TUTORIAL_KEYS];
    }
    const state=JSON.parse(JSON.stringify(next)),todayEntry=state.economy.dailyBalanceHistory.find(h=>h.date===today());
    if(todayEntry)todayEntry.closingBalance=state.coins;
    else{state.economy.dailyBalanceHistory.push({date:today(),closingBalance:state.coins,earnedCoins:0,completedMinutes:0});state.economy.dailyBalanceHistory=state.economy.dailyBalanceHistory.slice(-90)}
    const activeIds=allPhotoIds(state);
    const photosToWrite=candidate.photos.filter(([id])=>activeIds.has(id));
    await queueWrite(()=>BTLBDB.atomicUpdate(state,photosToWrite,{replacePhotos:!merge,ownerUid:state.ownerUid||null}));
    S=next;rev++;clearStorageFailure('state');
    if(!merge){resetUI();applyTheme()}
    await gcPhotos();
    if(typeof AccountManager!=='undefined'&&S.ownerUid&&S.ownerUid===S.account?.uid)AccountManager.scheduleSync();
    render();toast(tx(merge?'imp_merge_ok':'imp_ok'));
  }catch(e){reportStorageFailure(e);toast(tx('d_bkfail'))}
  finally{importing=false;if(busy?.open)busy.close()}}

// Menggabungkan state cadangan tervalidasi ke state aktif tanpa duplikasi sambil menjaga kompatibilitas skema.
function applyMerge(f){
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const norm=v=>typeof v==='string'?v.trim().toLowerCase():'';
  const R=defaultRules();

  // 1. Gabungkan Chapters v2 + bangun peta remapping ID (chapterIdMap)
  if(!Array.isArray(S.chapters))S.chapters=[];
  const chapterIdMap=new Map();
  const chIds=new Set(S.chapters.map(ch=>ch.id));
  const addedChapters=[];
  let hasActiveChapter=S.chapters.some(ch=>ch.status==='aktif');
  (f.chapters||[]).forEach(ch=>{
    if(!isO(ch)||!norm(ch.title))return;
    const nch={...ch};
    const dupById=S.chapters.find(cur=>cur.id===ch.id);
    if(dupById){
      chapterIdMap.set(ch.id,dupById.id);
      if(!dupById.reflection&&ch.reflection)dupById.reflection=ch.reflection;
      if(!isO(dupById.snapshot)&&isO(ch.snapshot))dupById.snapshot=ch.snapshot;
      return;
    }
    const dupByContent=S.chapters.find(cur=>
      norm(cur.title)===norm(ch.title)
      &&norm(cur.why)===norm(ch.why)
      &&norm(cur.futureScene)===norm(ch.futureScene)
    );
    if(dupByContent){
      chapterIdMap.set(ch.id,dupByContent.id);
      if(!dupByContent.reflection&&ch.reflection)dupByContent.reflection=ch.reflection;
      if(!isO(dupByContent.snapshot)&&isO(ch.snapshot))dupByContent.snapshot=ch.snapshot;
      return;
    }
    if(nch.status==='aktif'){
      if(hasActiveChapter){
        nch.status='archived';
        if(!(nch.archivedAt>0))nch.archivedAt=Date.now();
      }else{
        hasActiveChapter=true;
      }
    }
    chIds.add(nch.id);
    chapterIdMap.set(ch.id,nch.id);
    S.chapters.push(nch);
    addedChapters.push(nch);
  });

  // Sinkronisasi LABOS aktif & arsip lama dengan chapterIdMap
  if(f.labos){
    const mappedLabosId=chapterIdMap.get(f.labos.id);
    if(mappedLabosId){
      chapterIdMap.set(f.labos.id,mappedLabosId);
    }else if(S.labos){
      if(S.labos.id===f.labos.id||(norm(S.labos.title)===norm(f.labos.title)&&norm(S.labos.why)===norm(f.labos.why))){
        chapterIdMap.set(f.labos.id,S.labos.id);
      }
    }else if(!hasActiveChapter){
      S.labos={...f.labos};
    }
  }
  const laIds=new Set(S.labosArchive.map(x=>x.id));
  (f.labosArchive||[]).forEach(x=>{
    if(!isO(x)||!norm(x.title))return;
    if(chapterIdMap.has(x.id))return;
    const dupArc=S.labosArchive.find(cur=>cur.id===x.id||(norm(cur.title)===norm(x.title)&&norm(cur.why)===norm(x.why)));
    if(dupArc){chapterIdMap.set(x.id,dupArc.id);return}
    if(!laIds.has(x.id)){
      laIds.add(x.id);
      chapterIdMap.set(x.id,x.id);
      S.labosArchive.push({...x});
    }
  });

  // 2. Gabungkan Relik v2 + bangun peta remapping ID (relikIdMap)
  if(!Array.isArray(S.relik))S.relik=[];
  const relikIdMap=new Map();
  const rIds=new Set(S.relik.map(r=>r.id));
  (f.relik||[]).forEach(r=>{
    if(!isO(r)||!norm(r.nama))return;
    const dupById=S.relik.find(cur=>cur.id===r.id);
    if(dupById){
      relikIdMap.set(r.id,dupById.id);
      if((!num(dupById.updatedAt)||r.updatedAt>dupById.updatedAt)&&num(r.updatedAt))dupById.updatedAt=r.updatedAt;
      return;
    }
    const dupByContent=S.relik.find(cur=>
      norm(cur.nama)===norm(r.nama)
      &&norm(cur.alasan)===norm(r.alasan)
      &&norm(cur.yangDijaga)===norm(r.yangDijaga)
    );
    if(dupByContent){
      relikIdMap.set(r.id,dupByContent.id);
      if((!num(dupByContent.updatedAt)||r.updatedAt>dupByContent.updatedAt)&&num(r.updatedAt))dupByContent.updatedAt=r.updatedAt;
      return;
    }
    if(S.relik.length>=R.maxRelik)return;
    rIds.add(r.id);
    relikIdMap.set(r.id,r.id);
    S.relik.push({...r});
  });

  // 3. Gabungkan Quests v2 + remapping parentId & tautan (labos / relik)
  const questIdMap=new Map();
  const qById=new Map(S.quests.map(q=>[q.id,q]));
  const iIds=new Set(S.quests.flatMap(q=>q.items.map(i=>i.id)));
  const addedQuests=[];

  (f.quests||[]).forEach(q=>{
    if(!isO(q)||!norm(q.title))return;
    const dupById=qById.get(q.id);
    if(dupById&&dupById.type===q.type){
      questIdMap.set(q.id,dupById.id);
      if(!dupById.tautan&&isO(q.tautan)){
        const tid=q.tautan.jenis==='labos'?(chapterIdMap.get(q.tautan.id)||q.tautan.id):q.tautan.jenis==='relik'?(relikIdMap.get(q.tautan.id)||q.tautan.id):'';
        if(tid)dupById.tautan={jenis:q.tautan.jenis,id:tid};
      }
      if(!dupById.deadline&&q.deadline)dupById.deadline=q.deadline;
      if(q.type==='monster'){
        if(!dupById.scheduledDate&&q.scheduledDate)dupById.scheduledDate=q.scheduledDate;
        if(!dupById.scheduledTime&&q.scheduledTime)dupById.scheduledTime=q.scheduledTime;
        if(dupById.reminderMinutes==null&&q.reminderMinutes!=null)dupById.reminderMinutes=q.reminderMinutes;
        if((!dupById.recurrence||dupById.recurrence.freq==='none')&&isO(q.recurrence)&&q.recurrence.freq!=='none'){
          dupById.recurrence={...q.recurrence,daysOfWeek:[...(q.recurrence.daysOfWeek||[])]};
        }
      }
      return;
    }
    const dupByContent=S.quests.find(cur=>
      cur.type===q.type
      &&norm(cur.title)===norm(q.title)
      &&norm(cur.note)===norm(q.note)
      &&(cur.parentId||null)===(questIdMap.get(q.parentId)||q.parentId||null)
    );
    if(dupByContent){
      questIdMap.set(q.id,dupByContent.id);
      return;
    }
    let nextQId=q.id;
    while(!nextQId||qById.has(nextQId))nextQId=uid();
    questIdMap.set(q.id,nextQId);
    const nq={
      ...q,
      id:nextQId,
      ...(q.type==='monster'?{
        statusSesi:['idle','running','paused'].includes(q.statusSesi)?q.statusSesi:'idle',
        sisaDetik:typeof q.sisaDetik==='number'&&Number.isFinite(q.sisaDetik)&&q.sisaDetik>=0?Math.round(q.sisaDetik):0,
        waktuSelesai:q.statusSesi==='running'&&typeof q.waktuSelesai==='number'&&Number.isFinite(q.waktuSelesai)&&q.waktuSelesai>0?Math.round(q.waktuSelesai):0,
        ...(isO(q.recurrence)?{recurrence:{...q.recurrence,daysOfWeek:[...(q.recurrence.daysOfWeek||[])]}}: {})
      }:{}),
      items:(q.items||[]).map(it=>iIds.has(it.id)?{...it,id:uid()}:it)
    };
    nq.items.forEach(it=>iIds.add(it.id));
    qById.set(nq.id,nq);
    S.quests.push(nq);
    addedQuests.push(nq);
  });

  // 2. Selesaikan seluruh parentId dan tautan quest baru agar menunjuk ke entitas valid
  addedQuests.forEach(nq=>{
    if(nq.parentId){
      const mappedParent=questIdMap.get(nq.parentId)||nq.parentId;
      nq.parentId=qById.has(mappedParent)?mappedParent:null;
    }
    if(isO(nq.tautan)){
      if(nq.tautan.jenis==='labos'){
        const mappedCh=chapterIdMap.get(nq.tautan.id)||nq.tautan.id;
        nq.tautan={jenis:'labos',id:mappedCh};
      }else if(nq.tautan.jenis==='relik'){
        const mappedRel=relikIdMap.get(nq.tautan.id)||nq.tautan.id;
        nq.tautan={jenis:'relik',id:mappedRel};
      }else{
        nq.tautan=null;
      }
    }
  });

  // 3. Petakan ulang bosIds, miniBosIds, dan relikIds pada chapter baru
  addedChapters.forEach(nch=>{
    if(Array.isArray(nch.bosIds))nch.bosIds=nch.bosIds.map(id=>questIdMap.get(id)||id).filter(id=>qById.has(id));
    if(Array.isArray(nch.miniBosIds))nch.miniBosIds=nch.miniBosIds.map(id=>questIdMap.get(id)||id).filter(id=>qById.has(id));
    if(Array.isArray(nch.relikIds))nch.relikIds=nch.relikIds.map(id=>relikIdMap.get(id)||id).filter(id=>rIds.has(id));
  });

  // 4. Gabungkan Shop & remapping shopIdMap
  const shopIdMap=new Map();
  const sIds=new Set(S.shop.map(x=>x.id));
  (f.shop||[]).forEach(x=>{
    if(!isO(x)||!norm(x.name))return;
    const dupShop=S.shop.find(cur=>cur.id===x.id||(norm(cur.name)===norm(x.name)&&cur.minutes===x.minutes));
    if(dupShop){shopIdMap.set(x.id,dupShop.id);return}
    sIds.add(x.id);
    shopIdMap.set(x.id,x.id);
    S.shop.push({...x});
  });

  // 5. Gabungkan Notes (cegah duplikat ID maupun konten identik)
  const nIds=new Set(S.notes.map(x=>x.id));
  (f.notes||[]).forEach(x=>{
    if(!isO(x)||!norm(x.text))return;
    if(nIds.has(x.id))return;
    const tags=Array.isArray(x.tags)?[...new Set(x.tags.filter(t=>NOTE_MOODS.includes(t)))]:[];
    const linkedQuestId=x.linkedQuestId?(questIdMap.get(x.linkedQuestId)||x.linkedQuestId):'';
    const dupNote=S.notes.find(cur=>cur.t===x.t&&(cur.tag||'')===(x.tag||'')&&eq([...(cur.tags||[])].sort(),[...tags].sort())&&norm(cur.text)===norm(x.text));
    if(dupNote)return;
    nIds.add(x.id);
    S.notes.push({...x,tags,linkedQuestId});
  });
  S.notes.sort((a,b)=>b.t-a.t);

  // 5b. Gabungkan Events (cegah duplikat ID maupun acara identik)
  if(!Array.isArray(S.events))S.events=[];
  const evIds=new Set(S.events.map(ev=>ev.id));
  (f.events||[]).forEach(ev=>{
    if(!isO(ev)||!norm(ev.title)||!ev.date)return;
    if(evIds.has(ev.id))return;
    const dupEv=S.events.find(cur=>cur.date===ev.date&&norm(cur.title)===norm(ev.title)&&(cur.startTime||'')===(ev.startTime||''));
    if(dupEv)return;
    evIds.add(ev.id);
    S.events.push({...ev});
  });

  // 6. Gabungkan Profil
  const P=S.profile, FP=f.profile;
  if(!P.name&&FP.name)P.name=FP.name;
  if(!P.bio&&FP.bio)P.bio=FP.bio;
  if(!['google','pet','initial'].includes(P.avatarMode)&&['google','pet','initial'].includes(FP.avatarMode))P.avatarMode=FP.avatarMode;
  const cIds=new Set(P.characteristics.map(x=>x.id));
  FP.characteristics.forEach(x=>{if(!cIds.has(x.id)){cIds.add(x.id);P.characteristics.push({...x})}});
  const skIds=new Set(P.skills.map(x=>x.id));
  FP.skills.forEach(x=>{if(!skIds.has(x.id)){skIds.add(x.id);P.skills.push({...x})}});
  FP.personality.forEach(x=>{if(!P.personality.some(y=>eq(x,y)))P.personality.push({...x})});
  FP.hobbies.forEach(x=>{if(!P.hobbies.some(y=>eq(x,y)))P.hobbies.push({...x})});
  FP.learning.forEach(x=>{if(!P.learning.some(y=>eq(x,y)))P.learning.push({...x})});

  // 7. Gabungkan Log (coinLog, buyLog, ledger, menunggu, dayLog) + remapping refId & sid
  const remapRefId=id=>{
    if(typeof id!=='string'||!id)return '';
    return questIdMap.get(id)||chapterIdMap.get(id)||relikIdMap.get(id)||shopIdMap.get(id)||id;
  };
  const mLog=(cur,inc)=>{const k=x=>`${x.t}|${x.n??x.price}|${x.why??x.name}`;const s=new Set(cur.map(k));inc.forEach(x=>{if(!s.has(k(x))){s.add(k(x));cur.push({...x})}});cur.sort((a,b)=>b.t-a.t);cur.length=Math.min(cur.length,LOG_MAX)};
  mLog(S.coinLog,f.coinLog||[]);
  mLog(S.buyLog,(f.buyLog||[]).map(b=>({...b,sid:shopIdMap.get(b.sid)||b.sid})));

  if(!Array.isArray(S.ledger))S.ledger=[];
  const lIds=new Set(S.ledger.map(x=>x.id));
  const lKeys=new Set(S.ledger.map(x=>`${x.t}|${x.jenis}|${x.koin}|${x.refId}|${x.ket}`));
  (f.ledger||[]).forEach(x=>{
    if(!isO(x))return;
    const remapped={...x,refId:remapRefId(x.refId)};
    const key=`${remapped.t}|${remapped.jenis}|${remapped.koin}|${remapped.refId}|${remapped.ket}`;
    if(lKeys.has(key))return;
    if(!remapped.id||lIds.has(remapped.id))remapped.id=uid();
    lIds.add(remapped.id);
    lKeys.add(key);
    S.ledger.push(remapped);
  });
  S.ledger.sort((a,b)=>b.t-a.t);
  S.ledger.length=Math.min(S.ledger.length,LOG_MAX);

  if(!Array.isArray(S.menunggu))S.menunggu=[];
  const mKeys=new Set(S.menunggu.map(x=>`${x.tanggalAsal}|${x.tanggalCair}|${x.hariKe}|${x.koin}`));
  (f.menunggu||[]).forEach(x=>{
    if(!isO(x))return;
    const key=`${x.tanggalAsal}|${x.tanggalCair}|${x.hariKe}|${x.koin}`;
    if(!mKeys.has(key)){mKeys.add(key);S.menunggu.push({...x})}
  });

  Object.entries(f.dayLog||{}).forEach(([k,v])=>{if(!S.dayLog[k]||v.d>S.dayLog[k].d)S.dayLog[k]=v});
  if(!isO(S.yearlyStats))S.yearlyStats={};
  Object.entries(f.yearlyStats||{}).forEach(([yr,inc])=>{
    if(!/^\d{4}$/.test(yr)||!isO(inc))return;
    const cur=isO(S.yearlyStats[yr])?S.yearlyStats[yr]:{activeDays:[],moodCounts:{},completedChapters:[],completedBosses:[],favoriteRewards:[]};
    const activeDays=Array.from(new Set([...(cur.activeDays||[]),...(inc.activeDays||[])])).sort();
    const completedChapters=Array.from(new Set([...(cur.completedChapters||[]),...(inc.completedChapters||[])]));
  if(!Array.isArray(S.relikHistory))S.relikHistory=[];
  const rhKeys=new Set(S.relikHistory.map(x=>`${x.ts}|${x.aksi}|${x.relicId}|${x.nama}|${x.prevNama||''}`));
  (f.relikHistory||[]).forEach(x=>{
    if(!isO(x))return;
    const remapped={...x,relicId:relikIdMap.get(x.relicId)||x.relicId};
    const key=`${remapped.ts}|${remapped.aksi}|${remapped.relicId}|${remapped.nama}|${remapped.prevNama||''}`;
    if(!rhKeys.has(key)){
      rhKeys.add(key);
      S.relikHistory.push(remapped);
    }
  });
  S.relikHistory.sort((a,b)=>a.ts-b.ts);
  if(S.relikHistory.length>200)S.relikHistory=S.relikHistory.slice(-200);

    const completedBosses=Array.from(new Set([...(cur.completedBosses||[]),...(inc.completedBosses||[])]));
    const moodCounts={...(cur.moodCounts||{})};
    for(const m of NOTE_MOODS){
      const nextVal=Math.max(Number(moodCounts[m])||0,Number(inc.moodCounts?.[m])||0);
      if(nextVal>0)moodCounts[m]=nextVal;
    }
    const rewardMap=new Map();
    [...(cur.favoriteRewards||[]),...(inc.favoriteRewards||[])].forEach(r=>{
      if(!isO(r)||typeof r.name!=='string')return;
      const name=r.name.trim();
      const count=Math.max(0,Math.round(Number(r.count)||0));
      if(!name||count<=0)return;
      const key=name.toLowerCase();
      const prev=rewardMap.get(key);
      if(!prev||count>prev.count)rewardMap.set(key,{name:prev?prev.name:name,count});
    });
    S.yearlyStats[yr]={activeDays,moodCounts,completedChapters,completedBosses,favoriteRewards:[...rewardMap.values()]};
  });
  if(f.economy?.migrasiV1Selesai)S.economy.migrasiV1Selesai=true;
  S.economy.pinId='';
  S.economy.pinGantiAt='';
  // Gabungkan kosmetik terpasang (entitlementsCache dari berkas impor diabaikan)
  const cosDef=DEF().cosmetics.equipped;
  if(!S.cosmetics||typeof S.cosmetics!=='object')S.cosmetics={equipped:{...cosDef}};
  if(!S.cosmetics.equipped||typeof S.cosmetics.equipped!=='object')S.cosmetics.equipped={...cosDef};
  const fEq=f.cosmetics&&typeof f.cosmetics==='object'&&f.cosmetics.equipped&&typeof f.cosmetics.equipped==='object'?f.cosmetics.equipped:{};
  ['petSkin','petHat','petNeck','petAura','themeId','profileFrame'].forEach(k=>{
    const cur=typeof S.cosmetics.equipped[k]==='string'?S.cosmetics.equipped[k].trim():'';
    const isDef=!cur||cur==='default'||cur==='none';
    const inc=typeof fEq[k]==='string'?fEq[k].trim():'';
    if(isDef&&inc)S.cosmetics.equipped[k]=inc;
  });
  S.v=2;
  S=fix(S);
}

