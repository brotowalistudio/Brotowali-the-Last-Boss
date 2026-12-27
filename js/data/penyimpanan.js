// @tugas: State global, penyimpanan, dan pengelolaan foto lokal
const mg=raw=>merge(DEF(),raw);
var corrupt=false; // true bila data tersimpan tidak terbaca (diamankan, lalu aplikasi mulai dari data baru)
let rev=0, storageReady=false, bootFailed=false, booting=false, importing=false, storageFailed=false, saveFailed=false, appOutdated=false, storageFailureKey='save_recovery', storageFailureType='state', storageFailureDetail='', storageRetry=true;
let hadSwController=Boolean(typeof navigator!=='undefined'&&navigator.serviceWorker&&navigator.serviceWorker.controller);
function isDbClosingError(error){
  if(!error)return false;
  const name=String(error.name||''),msg=String(error.message||'').toLowerCase();
  return name==='InvalidStateError'||msg.includes('closing')||msg.includes('closed')||msg.includes('version')}
function markAppOutdated(){
  if(appOutdated)return;
  appOutdated=true;
  clearTimeout(stT);stT=0;
  updateStorageAlert();
  toast(tx('app_update_msg'))}
if(typeof navigator!=='undefined'&&navigator.serviceWorker&&typeof navigator.serviceWorker.addEventListener==='function'){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadSwController){hadSwController=true;return}
    markAppOutdated()})}
// rev naik tiap save(); jadi kunci cache jd() dan tahun terlama di Perjalanan
let saveQ=Promise.resolve(); // antrean tulis IndexedDB agar simpanan yang lebih lama tidak menimpa yang lebih baru
function queueWrite(write){
  const task=saveQ.catch(()=>{}).then(write);
  saveQ=task.catch(()=>{});
  return task}
function updateStorageAlert(){
  const el=$('#storage-alert');if(!el)return;
  if(appOutdated){
    el.hidden=false;
    el.innerHTML=`<div class="storage-warning" role="status" aria-live="polite"><span>${esc(tx('app_update_msg'))}</span><button type="button" class="b s p" data-a="reloadApp">${esc(tx('app_update_btn'))}</button></div>`;
    return}
  if(bootFailed||!(storageFailed||saveFailed)){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  el.innerHTML=`<div class="storage-warning" role="alert"><span>${esc(tx(storageFailureKey))}</span>${storageRetry?`<button type="button" class="b s" data-a="retrySave">${tx('save_retry')}</button>`:''}</div>`}
function clearStorageFailure(type){
  if(!(storageFailed||saveFailed)||(type&&storageFailureType!==type))return;
  storageFailed=false;saveFailed=false;storageFailureKey='save_recovery';storageFailureType='state';storageFailureDetail='';storageRetry=true;updateStorageAlert()}
function reportStorageFailure(error,key='save_recovery',retry=true,type='state'){
  if(appOutdated||isDbClosingError(error)){markAppOutdated();return}
  storageFailed=true;
  saveFailed=true;
  storageFailureKey=key;
  storageFailureType=type;
  storageFailureDetail=error&&typeof error.message==='string'?error.message:'';
  storageRetry=retry;
  updateStorageAlert();
  console.error('BTLB storage/migration failure',error);
  toast(tx('savefail'))}
// Menyimpan snapshot aktif secara antrean dan mempartisi salinan akun menurut ownerUid.
function save(forceRetry=false,options={}){
  if(!storageReady||importing||bootFailed||appOutdated||((storageFailed||saveFailed)&&!(forceRetry&&storageFailureType==='state')))return;
  if(!options.preserveTimestamp)S.localUpdatedAt=Math.max(Date.now(),(Number(S.localUpdatedAt)||0)+1);
  rev++;try{tEntry().closingBalance=S.coins}catch(e){} // salinan aktif tetap di memori (S); byte-nya ditulis ke IndexedDB, bukan localStorage
  let data;try{data=JSON.parse(JSON.stringify(S))}catch(e){reportStorageFailure(e);return}
  queueWrite(()=>BTLBDB.persistState(data)).then(()=>clearStorageFailure('state'),reportStorageFailure);
  if(!options.skipCloudSync&&!options.skipAccountSync&&typeof AccountManager!=='undefined')AccountManager.scheduleSync()}

// Mengulang penyimpanan snapshot state aktif tanpa menyembunyikan peringatan sebelum IndexedDB berhasil menulis.
function retrySave(){
  clearTimeout(stT);stT=0;
  save(true);
}

let stT=0; // simpan tertunda (debounce 300 ms) untuk pengetikan beruntun; flushSave() menuntaskannya saat aplikasi disembunyikan
function saveSoon(){if(appOutdated)return;clearTimeout(stT);stT=setTimeout(()=>{stT=0;save()},300)}
function flushSave(){if(stT){clearTimeout(stT);stT=0;save()}}
let S=fix(DEF()), tab='home', nd={text:'',tags:[]}, setTab='pref', filter='all', open=new Set(), draft=null, jTab='daily', mo=new Date().getMonth(), yr=new Date().getFullYear(), ask=[], curQ=null, shTab='etalase', bioOpen=false, pcq='', cbDay=0, lbd=null, aturS=new Set(), fs=null, fsStack=[]; // fs = layar penuh yang sedang terbuka; fsStack = riwayat layar penuh bertingkat untuk tombol Back
let noteEdit=null; // draf foto saat dialog ubah catatan terbuka
let nTagFs=new Set(), nTagDraft=null; // filter multi-label suasana hati catatan (memori UI, tidak disimpan)
const photoUrls=new Map(), photoLoads=new Map();
let photoGeneration=0;
function readLegacyRaw(){ // sekali, hanya bila store state masih kosong: baca localStorage lama (labos.v1 / rasagame.v1)
  let raw=null, fromOld=false;
  try{
    raw=localStorage.getItem(KEY);
    if(raw===null){raw=localStorage.getItem(OLD_KEY);fromOld=raw!==null}
  }catch(e){
    return null;
  }
  if(raw===null)return null;
  let parsed;
  try{
    parsed=JSON.parse(raw);
  }catch(e){
    corrupt=true;
    try{if(!fromOld)localStorage.setItem(KEY+'.rusak',raw)}catch(_){}
    return null;
  }
  if(!isO(parsed)){
    corrupt=true;
    return null;
  }
  return parsed;
}
function itemPhotoIds(item){
  if(!isO(item))return[];
  const out=[];
  if(Array.isArray(item.photoIds))item.photoIds.forEach(id=>{if(typeof id==='string'&&id)out.push(id)});
  if(typeof item.photoId==='string'&&item.photoId)out.push(item.photoId);
  if(Array.isArray(item.foto))item.foto.forEach(id=>{if(typeof id==='string'&&id)out.push(id)});
  else if(typeof item.foto==='string'&&item.foto)out.push(item.foto);
  return out}
function allPhotoIds(s){
  const set=new Set();
  if(!isO(s))return set;
  itemPhotoIds(s.labos).forEach(id=>set.add(id));
  (s.labosArchive||[]).forEach(a=>itemPhotoIds(a).forEach(id=>set.add(id)));
  (s.chapters||[]).forEach(ch=>itemPhotoIds(ch).forEach(id=>set.add(id)));
  (s.quests||[]).forEach(q=>itemPhotoIds(q).forEach(id=>set.add(id)));
  (s.notes||[]).forEach(n=>itemPhotoIds(n).forEach(id=>set.add(id)));
  (s.relik||[]).forEach(r=>itemPhotoIds(r).forEach(id=>set.add(id)));
  itemPhotoIds(s.profile).forEach(id=>set.add(id));
  return set}
// Menghitung ukuran state dan foto pada namespace tamu atau akun aktif.
async function updateDataSize(){
  const el=$('#data-size');if(!el)return;
  try{
    const ownerUid=S.ownerUid||null;
    const stateBytes=new Blob([JSON.stringify(S)]).size;
    const photos=await Promise.all([...allPhotoIds(S)].map(id=>BTLBDB.getPhoto(id,ownerUid)));
    const photoBytes=photos.reduce((sum,blob)=>sum+(blob instanceof Blob?blob.size:0),0);
    if($('#data-size')===el)el.textContent=tx('d_sz',((stateBytes+photoBytes)/1024).toFixed(1));
  }catch(error){
    if($('#data-size')===el)el.textContent=tx('d_sz_fail');
    console.error('BTLB data size estimate failed',error)}
}
function blobBase64(blob){return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{const result=String(reader.result||''),i=result.indexOf(',');if(i<0)reject(new Error('Invalid photo data'));else resolve(result.slice(i+1))};
  reader.onerror=()=>reject(reader.error||new Error('Could not read photo'));
  reader.readAsDataURL(blob)})}
function base64Blob(data,type){
  if(typeof data!=='string'||!/^image\/[a-z0-9.+-]+$/i.test(type))throw new Error('Invalid photo backup');
  const raw=atob(data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Blob([bytes],{type})}
async function copyBackupText(text){
  if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
    try{await navigator.clipboard.writeText(text);return}catch(error){
      console.warn('BTLB async clipboard unavailable; trying textarea fallback',error)}}
  const ta=document.createElement('textarea');
  ta.value=text;
  ta.setAttribute('readonly','');
  ta.style.position='fixed';
  ta.style.opacity='0';
  ta.style.pointerEvents='none';
  document.body.appendChild(ta);
  try{
    ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length);
    if(!document.execCommand('copy'))throw new Error('Clipboard copy command was rejected.');
  }finally{ta.remove()}
}
async function copyBackupJSON(json){
  if(typeof json!=='string')throw new TypeError('Backup JSON must be a string.');
  await copyBackupText(json);
  return json.length>55000;
}
function removeMissingPhotoReferences(state,missingIds){
  if(!missingIds.size)return;
  const entities=[state.labos,...(state.labosArchive||[]),...(state.chapters||[]),
    ...(state.quests||[]),...(state.notes||[]),...(state.relik||[])];
  for(const entity of entities){
    if(!isO(entity))continue;
    if(Array.isArray(entity.photoIds)){
      entity.photoIds=entity.photoIds.filter(id=>!missingIds.has(id));
      if(!entity.photoIds.length)delete entity.photoIds;
    }
    if(typeof entity.photoId==='string'&&missingIds.has(entity.photoId))delete entity.photoId;
    if(Array.isArray(entity.foto)){
      entity.foto=entity.foto.filter(id=>!missingIds.has(id));
      if(!entity.foto.length)delete entity.foto;
    }else if(typeof entity.foto==='string'&&missingIds.has(entity.foto))delete entity.foto;
  }
}
// Membuat cadangan state skema terkini beserta foto yang dirujuknya.
async function backupJSON(){
  const rawCopy=JSON.parse(JSON.stringify(S));
  rawCopy.ownerUid=null;
  rawCopy.account={...(rawCopy.account||{}),uid:null,email:null,displayName:null,avatarUrl:null,isPremium:false,premiumType:null,lastSyncAt:null,gcalConnected:false};
  const state=rawCopy.v===SCHEMA_VERSION?fix(rawCopy):migrasiState(rawCopy);
  const photos={},missingPhotoIds=new Set();
  for(const id of allPhotoIds(state)){
    const blob=await BTLBDB.getPhoto(id,S.ownerUid||null);
    if(!(blob instanceof Blob)){missingPhotoIds.add(id);continue}
    photos[id]={type:blob.type||'image/jpeg',data:await blobBase64(blob)};
  }
  if(missingPhotoIds.size){
    console.warn('BTLB backup skipped missing photos', [...missingPhotoIds]);
    removeMissingPhotoReferences(state,missingPhotoIds);
  }
  const payload={format:'btlb-backup',version:SCHEMA_VERSION,state,photos};
  return JSON.stringify(payload)}
// Membersihkan foto yatim hanya dari namespace state aktif.
function gcPhotos(){
  if(appOutdated)return Promise.resolve();
  const ownerUid=S.ownerUid||null;
  const keep=allPhotoIds(S);
  for(const id of photoUrls.keys())if(!keep.has(id))revokePhoto(id);
  return BTLBDB.photoKeys(ownerUid).then(keys=>{
    const live=allPhotoIds(S),pending=new Set([
      ...(fs?.photoAdded||[]),...(fs?.photoIds||[]),...(fs?.d?.photoIds||[]),
      ...(Array.isArray(fs?.foto)?fs.foto:[]),...(Array.isArray(fs?.r?.foto)?fs.r.foto:[]),
      ...(noteEdit?.photoIds||[]),...(noteEdit?.added||[]),...(nd.photoIds||[])
    ]);
    return BTLBDB.delPhotos((keys||[]).filter(id=>!live.has(id)&&!pending.has(id)),ownerUid)
  }).catch(error=>console.error('BTLB photo cleanup failed',error))}
function revokePhoto(id){
  photoLoads.delete(id);
  const url=photoUrls.get(id);if(url){URL.revokeObjectURL(url);photoUrls.delete(id)}}
function resetPhotoUrls(){
  photoGeneration++;
  photoUrls.forEach(url=>URL.revokeObjectURL(url));
  photoUrls.clear();photoLoads.clear()}
// Menghapus foto tertentu dari namespace pemilik aktif tanpa menyentuh akun lain.
function dropPhotos(ids){
  const list=[...new Set(ids||[])].filter(Boolean);list.forEach(revokePhoto);
  if(appOutdated)return Promise.resolve();
  return BTLBDB.delPhotos(list,S.ownerUid||null)}
function releaseDraftPhotos(closing){ // foto yang diunggah di form lalu dibatalkan tidak dibiarkan tertinggal di store photos
  if(!closing)return;
  const keep=allPhotoIds(S), ids=new Set(closing.photoAdded||[]);
  if(closing.k==='notes')(nd.photoIds||[]).forEach(id=>ids.add(id));
  dropPhotos([...ids].filter(id=>!keep.has(id)));
  if(closing.k==='notes')nd.photoIds=[]}
function abandonNoteEdit(){
  if(!noteEdit)return;
  const edit=noteEdit;noteEdit=null;
  if(edit.saved)return;
  const keep=new Set((S.notes.find(n=>n.id===edit.id)?.photoIds)||[]);
  dropPhotos((edit.added||[]).filter(id=>!keep.has(id)))}
function commitPhotoList(base,next){const drop=new Set([...(base||[]),...(fs?.photoAdded||[])]);next.forEach(id=>drop.delete(id));dropPhotos([...drop]);if(fs?.photoAdded)fs.photoAdded=fs.photoAdded.filter(id=>next.includes(id));return next}
function maxBySlot(slot){if(slot==='labos')return 3;if(slot==='relik'||slot==='note-new'||slot==='note-edit')return 1;if(slot==='quest')return fs?.d?.type==='bos'?2:fs?.d?.type==='mini'?1:0;return 0}
function draftBySlot(slot){if(slot==='labos'||slot==='relik')return fs;if(slot==='quest')return fs?.d;if(slot==='note-new')return nd;if(slot==='note-edit')return noteEdit;return null}
function photoEditor(slot,ids){
  const max=maxBySlot(slot);if(!max)return '';
  const list=ids||[], n=list.length, full=n>=max;
  const thumbs=list.map(id=>`<span class="pht"><button type="button" class="ph" data-a="phopen" data-ph="${esc(id)}" aria-label="${esc(tx('ph_open'))}"><img data-phsrc="${esc(id)}" alt=""></button><button type="button" class="phx" data-a="phdel" data-slot="${slot}" data-ph="${esc(id)}" aria-label="${esc(tx('ph_del'))}">×</button></span>`).join('');
  return `<div class="phbox" data-slot="${slot}"><div class="phs">${thumbs}</div><label class="b s phadd${full?' off':''}">${tx('ph_add')} <span class="phq">${n}/${max}</span>${full?'':`<input type="file" class="phfile" accept="image/*" data-slot="${slot}" hidden>`}</label></div>`}
function photoView(ids){
  const list=(ids||[]).filter(Boolean);if(!list.length)return '';
  return `<div class="phs phview">${list.map(id=>`<button type="button" class="ph" data-a="phopen" data-ph="${esc(id)}" aria-label="${esc(tx('ph_open'))}"><img data-phsrc="${esc(id)}" alt=""></button>`).join('')}</div>`}
// Memuat Blob foto hanya dari namespace pemilik state yang sedang aktif.
function hydratePhotos(root){
  (root||document).querySelectorAll('img[data-phsrc]').forEach(img=>{
    const id=img.dataset.phsrc;if(!id)return;
    if(photoUrls.has(id)){img.src=photoUrls.get(id);return}
    if(photoLoads.has(id))return;
    const generation=photoGeneration;
    let load;
    load=BTLBDB.getPhoto(id,S.ownerUid||null).then(blob=>{
      if(generation!==photoGeneration||photoLoads.get(id)!==load)return;
      const targets=[...document.querySelectorAll('img[data-phsrc]')].filter(el=>el.dataset.phsrc===id);
      if(!targets.length)return;
      if(!(blob instanceof Blob)){
        targets.forEach(el=>{
          const ph=el.closest('.ph');
          if(ph){
            ph.classList.add('ph-missing');
            ph.disabled=true;
            ph.setAttribute('aria-label',tx('ph_missing_aria'));
            ph.innerHTML=`<span class="ph-miss-lbl">${esc(tx('ph_missing'))}</span>`;
          }else{
            el.removeAttribute('src');
            el.alt=tx('ph_missing');
          }
        });
        return;
      }
      const url=URL.createObjectURL(blob);photoUrls.set(id,url);
      targets.forEach(el=>el.src=url);
    }).catch(error=>console.error('BTLB photo load failed',id,error));
    photoLoads.set(id,load);
    load.then(()=>{if(photoLoads.get(id)===load)photoLoads.delete(id)})})}
function refreshPhotoBox(slot){
  const box=document.querySelector(`.phbox[data-slot="${slot}"]`);if(!box)return;
  box.outerHTML=photoEditor(slot,draftBySlot(slot)?.photoIds||[]);hydratePhotos()}
function compressPhoto(file){
  const encode=(source,width,height)=>new Promise((resolve,reject)=>{
    if(!(width>0&&height>0)){reject(new Error('Invalid photo dimensions'));return}
    const scale=Math.min(1,900/Math.max(width,height));
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const context=canvas.getContext('2d');
    if(!context){reject(new Error('Canvas unavailable'));return}
    try{
      context.drawImage(source,0,0,w,h);
      const fromDataUrl=()=>{
        const data=canvas.toDataURL('image/jpeg',0.8),i=data.indexOf(',');
        if(i<0)throw new Error('Photo encoding failed');
        const raw=atob(data.slice(i+1)),bytes=new Uint8Array(raw.length);
        for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n);
        return new Blob([bytes],{type:'image/jpeg'})};
      if(typeof canvas.toBlob==='function')canvas.toBlob(blob=>{
        if(blob)resolve(blob);
        else try{resolve(fromDataUrl())}catch(error){reject(error)}
      },'image/jpeg',0.8);
      else resolve(fromDataUrl());
    }catch(error){reject(error)}});
  const fallback=()=>new Promise((resolve,reject)=>{
    const image=new Image();let url='';
    const cleanup=()=>{if(url)URL.revokeObjectURL(url)};
    image.onload=()=>{cleanup();encode(image,image.naturalWidth,image.naturalHeight).then(resolve,reject)};
    image.onerror=()=>{cleanup();reject(new Error('Photo decode failed'))};
    try{
      if(typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'){
        url=URL.createObjectURL(file);image.src=url;
      }else{
        const reader=new FileReader();
        reader.onload=()=>{const source=String(reader.result||'');if(!source.startsWith('data:image/')){reject(new Error('Photo read failed'));return}image.src=source};
        reader.onerror=()=>reject(reader.error||new Error('Photo read failed'));
        reader.readAsDataURL(file);
      }
    }catch(error){cleanup();reject(error)}});
  if(typeof createImageBitmap!=='function')return fallback();
  return createImageBitmap(file).then(bitmap=>encode(bitmap,bitmap.width,bitmap.height).then(blob=>{
    bitmap.close?.();return blob;
  },error=>{bitmap.close?.();throw error})).catch(()=>fallback())}
function trackAdded(id){if(noteEdit)noteEdit.added.push(id);else if(fs)(fs.photoAdded||(fs.photoAdded=[])).push(id)}
// Menyimpan foto baru ke namespace pemilik aktif dan membatalkan unggahan jika akun berganti.
async function onPhotoFile(input){
  if(appOutdated){markAppOutdated();return}
  const slot=input.dataset.slot, draft=draftBySlot(slot), max=maxBySlot(slot), file=input.files&&input.files[0], ownerUid=S.ownerUid||null;
  input.value='';
  if(!draft||!file||max<1)return;
  if(!draft.photoIds)draft.photoIds=[];
  if(draft.photoIds.length>=max)return;
  let blob=null, stored=false;
  try{
    blob=await compressPhoto(file);
    const id=uid();
    await BTLBDB.putPhoto(id,blob,ownerUid);
    stored=true;
    if(ownerUid!==(S.ownerUid||null)){await BTLBDB.delPhotos([id],ownerUid);return}
    const url=URL.createObjectURL(blob);photoUrls.set(id,url);
    if(draft.photoIds.length>=max){revokePhoto(id);await BTLBDB.delPhotos([id],ownerUid);return}
    draft.photoIds.push(id);trackAdded(id);
    clearStorageFailure('photo');
    if(slot==='note-edit')refreshPhotoBox(slot);else render();
  }catch(e){if(blob&&!stored)reportStorageFailure(e,'photo_storage_recovery',false,'photo');else toast(tx('ph_fail'))}}
function detachPhoto(slot,id){
  const draft=draftBySlot(slot);if(!draft?.photoIds)return;
  draft.photoIds=draft.photoIds.filter(x=>x!==id);
  const fresh=(fs?.photoAdded||[]).includes(id)||(noteEdit?.added||[]).includes(id);
  if(fresh){if(fs?.photoAdded)fs.photoAdded=fs.photoAdded.filter(x=>x!==id);if(noteEdit?.added)noteEdit.added=noteEdit.added.filter(x=>x!==id);dropPhotos([id])}
  if(slot==='note-edit')refreshPhotoBox(slot);else render()}
