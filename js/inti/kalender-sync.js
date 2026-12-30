// @tugas: Sinkronisasi Premium ke Google Calendar & Google Tasks melalui Supabase Edge Function (OAuth server-side)
const CALENDAR_CALLBACK_KEY='btlb_gcal_callback';
const unavailableCalendarProvider={
  async connect(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async disconnect(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async syncTaskReminder(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async removeReminder(){throw new Error('Google Calendar adapter belum dikonfigurasi.')}
};
let calendarProvider=unavailableCalendarProvider;
let calendarCallbackPromise=null;

// Menolak akses Google Calendar sebelum akun Premium aktif.
function requirePremiumCalendar(){
  const ok=typeof isCalendarPremium==='function'
    ?isCalendarPremium()
    :(typeof S!=='undefined'&&S.account?.isPremium===true);
  if(!ok)throw new Error('Google Calendar memerlukan akun Premium.');
}

// Menggeser tanggal YYYY-MM-DD sebanyak N hari kalender.
function addCalendarDays(dateStr,days){
  const[y,m,d]=dateStr.split('-').map(Number);
  const dt=new Date(y,m-1,d+days);
  const p=n=>String(n).padStart(2,'0');
  return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())}`;
}

// Mengubah tanggal YYYY-MM-DD dan jam HH:mm lokal menjadi objek Date.
function parseCalendarLocalDateTime(dateStr,timeStr){
  if(typeof dateStr!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))return new Date(NaN);
  const[y,m,d]=dateStr.split('-').map(Number);
  let hh=9,mm=0;
  if(typeof timeStr==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr)){
    [hh,mm]=timeStr.split(':').map(Number);
  }
  return new Date(y,m-1,d,hh,mm,0,0);
}

// Mengubah objek Date menjadi tanggal 'YYYY-MM-DD' dan jam 'HH:mm' lokal.
function formatCalendarLocalDate(dt){
  const p=n=>String(n).padStart(2,'0');
  return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())}`;
}
function formatCalendarLocalTime(dt){
  const p=n=>String(n).padStart(2,'0');
  return `${p(dt.getHours())}:${p(dt.getMinutes())}`;
}

// Memeriksa apakah entitas memiliki jadwal atau tenggat yang dapat disinkronkan ke Google Calendar.
function hasSyncableSchedule(task){
  if(!task||typeof task!=='object')return false;
  if(task.reminderTime)return true;
  if(!task.type&&task.date)return true;
  if(task.type==='monster'&&task.scheduledDate)return true;
  if(task.type&&task.type!=='daily'&&task.deadline)return true;
  return false;
}

// Menandai perubahan jadwal yang berasal dari edit langsung pengguna di BTLB.
function markCalendarItemChanged(task){
  if(!task||typeof task!=='object')return;
  task.needsCalendarSync=true;
  delete task.gcalError;
  delete task.gcalDetached;
  task.updatedAt=typeof nextItemUpdatedAt==='function'?nextItemUpdatedAt(task):Math.max(Date.now(),(Number(task.updatedAt)||0)+1);
}

// Menghapus prefix tanda selesai ('✓ ' atau '✔ ') agar tidak dobel di judul Monster.
function stripMonsterDonePrefix(text){
  return String(text||'').replace(/^(?:(?:✓|✔)\s*)+/,'').trim();
}
function isMonsterItemDone(task){
  return Boolean(task&&task.type==='monster'&&(task.done===true||task.status==='selesai'));
}

// Membentuk payload API Google Tasks dari objek Monster.
function buildGoogleTaskPayload(quest){
  if(!quest||typeof quest!=='object')throw new TypeError('Objek Monster tidak valid.');
  const title=String(quest.title||'Monster BTLB').trim().slice(0,1024);
  const notes=typeof quest.note==='string'?quest.note.slice(0,8192):'';
  const isDone=quest.done===true||quest.status==='selesai';
  const payload={
    title,
    notes,
    status:isDone?'completed':'needsAction'
  };
  if(quest.scheduledDate&&/^\d{4}-\d{2}-\d{2}$/.test(quest.scheduledDate)){
    payload.due=`${quest.scheduledDate}T00:00:00.000Z`;
  }
  return payload;
}

// Membentuk payload API Google Calendar dari Acara, Monster terjadwal, Tenggat Quest, atau reminderTime lama.
function buildCalendarEventPayload(task){
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  const rawTitle=String(task.title||task.text||'Pengingat BTLB');
  const summary=(task.type==='monster'
    ?(isMonsterItemDone(task)?`✓ ${stripMonsterDonePrefix(rawTitle)||'Monster'}`:(stripMonsterDonePrefix(rawTitle)||'Monster'))
    :rawTitle).slice(0,500);
  const baseDesc='Dibuat oleh BTLB — Brotowali The Last Boss.';
  const description=task.note?`${String(task.note).slice(0,500)}\n\n${baseDesc}`:baseDesc;
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  if(!task.type&&task.date){
    if(task.allDay||!task.startTime){
      const endDate=task.endDate&&task.endDate>=task.date?task.endDate:task.date;
      return{summary,description,start:{date:task.date},end:{date:addCalendarDays(endDate,1)}};
    }
    const start=parseCalendarLocalDateTime(task.date,task.startTime||'09:00');
    if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu Event Google Calendar tidak valid.');
    const endDate=task.endDate&&task.endDate>=task.date?task.endDate:task.date;
    let end=task.endTime?parseCalendarLocalDateTime(endDate,task.endTime):new Date(start.getTime()+60*60*1000);
    if(!Number.isFinite(end.getTime())||end.getTime()<=start.getTime())end=new Date(start.getTime()+60*60*1000);
    return{summary,description,start:{dateTime:start.toISOString(),timeZone:tz},end:{dateTime:end.toISOString(),timeZone:tz}};
  }
  if(task.type==='monster'&&task.scheduledDate){
    if(!task.scheduledTime){
      return{summary,description,start:{date:task.scheduledDate},end:{date:addCalendarDays(task.scheduledDate,1)}};
    }
    const start=parseCalendarLocalDateTime(task.scheduledDate,task.scheduledTime);
    if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu jadwal Monster tidak valid.');
    const mins=Number(task.menit!==undefined?task.menit:task.minutes)||30;
    const end=new Date(start.getTime()+mins*60*1000);
    return{summary,description,start:{dateTime:start.toISOString(),timeZone:tz},end:{dateTime:end.toISOString(),timeZone:tz}};
  }
  if(task.type&&task.type!=='daily'&&task.deadline){
    const dl=String(task.deadline).trim();
    if(dl.length>10){
      const start=parseCalendarLocalDateTime(dl.slice(0,10),dl.slice(11,16));
      if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu tenggat Quest tidak valid.');
      const end=new Date(start.getTime()+30*60*1000);
      return{summary,description,start:{dateTime:start.toISOString(),timeZone:tz},end:{dateTime:end.toISOString(),timeZone:tz}};
    }
    return{summary,description,start:{date:dl},end:{date:addCalendarDays(dl,1)}};
  }
  const start=new Date(Number(task.reminderTime));
  if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu pengingat Google Calendar tidak valid.');
  const end=new Date(start.getTime()+30*60*1000);
  return{summary,description,start:{dateTime:start.toISOString(),timeZone:tz},end:{dateTime:end.toISOString(),timeZone:tz}};
}

// Menentukan URL Edge Function google-calendar dari konfigurasi Supabase aktif.
function getGoogleCalendarEndpoint(){
  const base=(typeof SUPABASE_URL==='string'&&SUPABASE_URL.trim())
    ?SUPABASE_URL.trim().replace(/\/+$/,'')
    :'https://lpwwzrdmsajsvtvfzwtz.supabase.co';
  return `${base}/functions/v1/google-calendar`;
}

// Menentukan redirect_uri callback OAuth Google Calendar sesuai origin dan path aplikasi aktif.
function getCalendarRedirectUri(){
  const base=new URL(window.location.href);
  if(!base.pathname.endsWith('/')&&!/\.html?$/i.test(base.pathname)){
    base.pathname+='/';
  }
  return new URL('./gcal-callback.html',base.href).href;
}

// Memperbarui status koneksi Google Calendar pada state akun dan UI tanpa menyentuh token klien.
function applyCalendarConnectionStatus(status){
  if(typeof S==='undefined'||!S?.account)return null;
  const connected=status?.connected===true;
  const reconnectRequired=status?.reconnect_required===true;
  S.account.gcalConnected=connected;
  S.account.gcalReconnectRequired=reconnectRequired;
  if(typeof status?.google_email==='string'&&status.google_email.trim()){
    S.account.gcalEmail=status.google_email.trim().slice(0,120);
  }else if(!connected&&!reconnectRequired){
    S.account.gcalEmail=null;
  }
  if(connected){
    S.account.calendarSyncEnabled=true;
  }else if(!reconnectRequired){
    S.account.calendarSyncEnabled=false;
  }
  if(typeof save==='function')save(false,{skipAccountSync:true});
  if(typeof render==='function')render({background:true});
  return status;
}

// Mengirim permintaan ke Edge Function google-calendar dengan header autentikasi Supabase dan menangani 401.
async function callGoogleCalendarFunction(payload){
  let response;
  if(typeof AccountManager!=='undefined'&&typeof AccountManager.invokeCalendarFunction==='function'){
    response=await AccountManager.invokeCalendarFunction(payload);
  }else{
    const headers={'Content-Type':'application/json'};
    if(typeof SUPABASE_ANON_KEY==='string'&&SUPABASE_ANON_KEY.trim())headers.apikey=SUPABASE_ANON_KEY.trim();
    // Batasi waktu tunggu permintaan fallback agar status sinkronisasi tidak menggantung.
    const timeoutMs=20000;
    const controller=typeof AbortController==='function'?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),timeoutMs):0;
    try{
      response=await fetch(getGoogleCalendarEndpoint(),{
        method:'POST',
        headers,
        body:JSON.stringify(payload),
        ...(controller?{signal:controller.signal}:{})
      });
    }catch(error){
      if(error?.name==='AbortError')throw new Error('Permintaan Google Calendar timeout.');
      throw error;
    }finally{
      if(timer)clearTimeout(timer);
    }
  }
  if(response.status===204)return null;
  let data=null;
  if(typeof response.text==='function'){
    const raw=await response.text();
    if(raw){
      try{data=JSON.parse(raw)}catch(_){data={message:raw}}
    }
  }else if(typeof response.json==='function'){
    data=await response.json();
  }
  if(response.status===401){
    const errCode=typeof data?.error==='string'?data.error:'reconnect_required';
    if(errCode==='not_connected'){
      applyCalendarConnectionStatus({connected:false,reconnect_required:false,google_email:null});
    }else{
      applyCalendarConnectionStatus({connected:false,reconnect_required:true});
    }
    const error=new Error(errCode==='not_connected'
      ?'Google Calendar belum terhubung.'
      :'Koneksi Google Calendar perlu dihubungkan ulang.');
    error.status=401;
    error.code=errCode;
    error.calendarTokenExpired=true;
    error.reconnectRequired=errCode!=='not_connected';
    throw error;
  }
  if(!response.ok){
    const detail=data?.detail||data?.error||data?.message||'';
    const error=new Error(`Google Calendar gagal (${response.status})${detail?`: ${String(detail).slice(0,300)}`:''}`);
    error.status=response.status;
    error.code=typeof data?.error==='string'?data.error:'';
    throw error;
  }
  return data;
}

// Meneruskan request Google Calendar / Google Tasks API melalui aksi proxy pada Edge Function.
async function proxyCalendarRequest(method,path,{query,body}={}){
  const payload={action:'proxy',method,path};
  if(query&&typeof query==='object')payload.query=query;
  if(body!==undefined)payload.body=body;
  return callGoogleCalendarFunction(payload);
}

// Cache daftar kalender Google & helper kalender sekunder khusus "BTLB Monster".
const MONSTER_CALENDAR_SUMMARY='BTLB Monster';
let cachedCalendarList=[];
let monsterCalendarPromise=null;
function isCalendarReadOnly(accessRole){
  return accessRole==='reader'||accessRole==='freeBusyReader';
}
function getCalendarList(){
  return cachedCalendarList.slice();
}
function canWriteCalendar(calendarId='primary'){
  const calId=(typeof calendarId==='string'&&calendarId.trim())?calendarId.trim():'primary';
  const meta=cachedCalendarList.find(c=>c&&(c.primary?calId==='primary'||c.id===calId:c.id===calId));
  if(meta&&isCalendarReadOnly(meta.accessRole))return false;
  return true;
}

// Mengambil daftar kalender milik akun Google (primer, sekunder, dan bersama).
async function fetchCalendarList(){
  requirePremiumCalendar();
  const list=[];
  let pageToken='';
  try{
    do{
      const query={maxResults:250,showDeleted:'false'};
      if(pageToken)query.pageToken=pageToken;
      const data=await proxyCalendarRequest('GET','/users/me/calendarList',{query});
      if(Array.isArray(data?.items)){
        for(const item of data.items){
          if(!item||!item.id||item.deleted===true)continue;
          list.push({
            id:String(item.id).trim(),
            summary:String(item.summaryOverride||item.summary||item.id).trim().slice(0,120),
            primary:item.primary===true,
            accessRole:typeof item.accessRole==='string'?item.accessRole:'reader',
            selected:item.selected!==false
          });
        }
      }
      pageToken=typeof data?.nextPageToken==='string'&&data.nextPageToken.trim()?data.nextPageToken.trim():'';
    }while(pageToken);
  }catch(error){
    console.warn('[GCal] calendarList unavailable, fallback to primary:',error?.status||error?.message||'');
  }
  if(!list.length){
    list.push({id:'primary',summary:'Primary',primary:true,accessRole:'owner',selected:true});
  }
  cachedCalendarList=list;
  return list;
}

// Memastikan kalender sekunder "BTLB Monster" tersedia secara idempoten (anti duplikat paralel).
async function ensureMonsterCalendar(preloadedList){
  requirePremiumCalendar();
  if(monsterCalendarPromise)return monsterCalendarPromise;
  monsterCalendarPromise=(async()=>{
    try{
      const list=Array.isArray(preloadedList)&&preloadedList.length?preloadedList:await fetchCalendarList();
      const savedId=typeof S?.account?.gcalMonsterCalendarId==='string'?S.account.gcalMonsterCalendarId.trim():'';
      if(savedId){
        const bySaved=list.find(c=>c&&c.id===savedId&&!isCalendarReadOnly(c.accessRole));
        if(bySaved)return bySaved.id;
      }
      const bySummary=list.find(c=>c&&!c.primary&&c.summary===MONSTER_CALENDAR_SUMMARY&&!isCalendarReadOnly(c.accessRole));
      if(bySummary){
        if(S?.account&&S.account.gcalMonsterCalendarId!==bySummary.id){
          S.account.gcalMonsterCalendarId=bySummary.id;
          if(typeof save==='function')save(false,{skipAccountSync:true});
        }
        return bySummary.id;
      }
      const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
      const created=await proxyCalendarRequest('POST','/calendars',{
        body:{summary:MONSTER_CALENDAR_SUMMARY,timeZone:tz}
      });
      const newId=typeof created?.id==='string'?created.id.trim():'';
      if(!newId)return null;
      cachedCalendarList=[
        ...cachedCalendarList.filter(c=>c.id!==newId),
        {id:newId,summary:MONSTER_CALENDAR_SUMMARY,primary:false,accessRole:'owner',selected:true}
      ];
      if(S?.account){
        S.account.gcalMonsterCalendarId=newId;
        if(typeof save==='function')save(false,{skipAccountSync:true});
      }
      return newId;
    }catch(error){
      console.warn('[GCal] ensureMonsterCalendar failed:',error?.status||error?.message||'');
      return null;
    }finally{
      monsterCalendarPromise=null;
    }
  })();
  return monsterCalendarPromise;
}

// Mengirim operasi event Google Calendar melalui proxy Edge Function (mendukung multi-kalender).
async function requestCalendarEvent(method,eventId,payload,calendarId='primary'){
  const calId=(typeof calendarId==='string'&&calendarId.trim())?calendarId.trim():'primary';
  if((method==='POST'||method==='PATCH'||method==='DELETE')&&!canWriteCalendar(calId)){
    console.warn('[GCal] skip write to read-only calendar:',calId);
    return null;
  }
  const base=`/calendars/${encodeURIComponent(calId)}/events`;
  const path=eventId?`${base}/${encodeURIComponent(eventId)}`:base;
  let body=payload;
  if(method==='PATCH'&&payload){
    body={...payload,start:{...payload.start},end:{...payload.end}};
    if(body.start.dateTime){body.start.date=null;body.end.date=null}
    else if(body.start.date){body.start.dateTime=null;body.end.dateTime=null}
  }
  return proxyCalendarRequest(method,path,{body});
}

// Menyinkronkan satu Monster ke Google Tasks (POST atau PATCH).
async function syncGoogleTask(quest){
  requirePremiumCalendar();
  if(!quest||quest.type!=='monster')return null;
  const body=buildGoogleTaskPayload(quest);
  let res;
  try{
    if(quest.gtaskId){
      try{
        res=await proxyCalendarRequest('PATCH',`/tasks/v1/lists/@default/tasks/${encodeURIComponent(quest.gtaskId)}`,{body});
      }catch(err){
        if(err?.status===404||err?.status===410){
          delete quest.gtaskId;
          res=await proxyCalendarRequest('POST','/tasks/v1/lists/@default/tasks',{body});
        }else{
          throw err;
        }
      }
    }else{
      res=await proxyCalendarRequest('POST','/tasks/v1/lists/@default/tasks',{body});
    }
  }catch(err){
    console.warn('[GTasks] sync failed:',quest.id||'',err?.message||'');
    return null;
  }
  if(res?.id){
    quest.gtaskId=res.id;
    quest.gtaskUpdatedAt=Date.parse(res.updated)||Date.now();
    quest.needsGtaskSync=false;
    delete quest.gtaskError;
    if(typeof save==='function')save(false,{skipAccountSync:true});
    return res.id;
  }
  return null;
}

// Menghapus satu task dari Google Tasks.
async function deleteGoogleTask(gtaskId){
  requirePremiumCalendar();
  if(!gtaskId)return;
  try{
    await proxyCalendarRequest('DELETE',`/tasks/v1/lists/@default/tasks/${encodeURIComponent(gtaskId)}`);
  }catch(err){
    if(err?.status!==404&&err?.status!==410)console.warn('[GTasks] delete failed:',gtaskId,err?.message||'');
  }
}

// Mengirim semua Monster yang berubah atau belum punya gtaskId ke Google Tasks.
async function syncAllGoogleTasks(){
  requirePremiumCalendar();
  const monsters=(S.quests||[]).filter(q=>q.type==='monster'&&!q.gtaskError&&(q.needsGtaskSync===true||(!q.gtaskId&&q.scheduledDate)));
  for(const m of monsters){
    try{
      await syncGoogleTask(m);
    }catch(err){
      console.warn('[GTasks] batch sync failed:',m.id||'',err?.message||'');
    }
  }
}

// Kunci in-flight per task.id agar syncItemCalendarSafe() dan syncAllReminders() tidak mengirim POST ganda bersamaan.
const inFlightPushIds=new Set();
const PULL_CONCURRENCY=5;

// Menyinkronkan satu pengingat secara idempoten (Monster diarahkan ke kalender sekunder "BTLB Monster").
async function syncTaskReminder(task){
  requirePremiumCalendar();
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  if(!hasSyncableSchedule(task))return null;
  const pushKey=task.id?String(task.id):'';
  if(pushKey&&inFlightPushIds.has(pushKey)){
    console.log('[GCal] skip duplicate in-flight push:',pushKey);
    return null;
  }
  if(pushKey)inFlightPushIds.add(pushKey);
  try{
    let calId=(typeof task.gcalCalendarId==='string'&&task.gcalCalendarId.trim())?task.gcalCalendarId.trim():'primary';
    if(!task.gcalEventId&&task.type==='monster'){
      const monsterCalId=await ensureMonsterCalendar();
      if(!monsterCalId)return null;
      calId=monsterCalId;
    }
    if(task.gcalReadOnly||!canWriteCalendar(calId)){
      console.warn('[GCal] skip sync for read-only event/calendar:',calId,task.id||'');
      return null;
    }
    const payload=buildCalendarEventPayload(task);
    let event;
    try{
      if(task.gcalEventId){
        try{
          event=await requestCalendarEvent('PATCH',task.gcalEventId,payload,calId);
        }catch(error){
          if(error?.status===404||error?.status===410){
            delete task.gcalEventId;
            delete task.gcalCalendarId;
            task.needsCalendarSync=false;
            task.gcalDetached=true;
            save(false,{skipAccountSync:true});
            return null;
          }else{
            throw error;
          }
        }
      }
      if(!event){
        if(task.gcalError||task.gcalDetached)return null;
        event=await requestCalendarEvent('POST',null,payload,calId);
      }
    }catch(error){
      const status=Number(error?.status);
      if(status===401||status===403||status===429)throw error;
      if(status===400){
        const isGcalError=error.code==='invalid'||(error.message&&/invalid|bad request|validation/i.test(error.message));
        if(isGcalError){
          task.gcalError=true;
          task.needsCalendarSync=false;
        }
        console.warn(`Gcal 400: ${task.id||'task'} - ${error.message}`);
        save(false,{skipAccountSync:true});
        return null;
      }
      throw error;
    }
    if(!event?.id)return null;
    task.gcalEventId=event.id;
    task.gcalCalendarId=calId;
    task.needsCalendarSync=false;
    delete task.gcalError;
    delete task.gcalDetached;
    task.gcalUpdatedAt=Date.parse(event.updated)||Date.now();
    save(false,{skipAccountSync:true});
    return event.id;
  }finally{
    if(pushKey)inFlightPushIds.delete(pushKey);
  }
}

// Menghapus satu event kalender sesuai gcalCalendarId asalnya (default 'primary').
async function removeReminder(task){
  requirePremiumCalendar();
  if(!task?.gcalEventId){
    console.warn('[GCal] delete skipped: missing gcalEventId',task?.id||'');
    return;
  }
  const calId=(typeof task.gcalCalendarId==='string'&&task.gcalCalendarId.trim())?task.gcalCalendarId.trim():'primary';
  if(task.gcalReadOnly){
    console.warn('[GCal] delete skipped: read-only event',calId,task.gcalEventId,task.id||'');
    return;
  }
  if(!canWriteCalendar(calId)){
    console.warn('[GCal] delete skipped: read-only calendar',calId,task.gcalEventId,task.id||'');
    return;
  }
  try{
    await requestCalendarEvent('DELETE',task.gcalEventId,undefined,calId);
    console.log('[GCal] delete:',calId,task.gcalEventId);
  }catch(error){
    if(error?.status!==404&&error?.status!==410)throw error;
    console.log('[GCal] delete already gone:',error.status,calId,task.gcalEventId);
  }
  delete task.gcalEventId;
  delete task.gcalCalendarId;
  save(false,{skipAccountSync:true});
}

// Mengirim item kalender lokal (termasuk Monster ke kalender "BTLB Monster") yang berubah atau belum tersinkron.
async function syncAllReminders(){
  requirePremiumCalendar();
  const tasks=[];
  (S.events||[]).forEach(ev=>{
    const calId=ev.gcalCalendarId||'primary';
    if(ev.gcalReadOnly||!canWriteCalendar(calId))return;
    if(hasSyncableSchedule(ev)&&!ev.gcalError&&!ev.gcalDetached&&(ev.needsCalendarSync===true||!ev.gcalEventId))tasks.push(ev);
  });
  (S.quests||[]).forEach(quest=>{
    const isDone=quest.status==='selesai'||quest.done===true;
    if(quest.type==='monster'){
      if(hasSyncableSchedule(quest)&&!quest.gcalError&&!quest.gcalDetached){
        if(isDone){
          if(quest.gcalEventId&&quest.needsCalendarSync===true)tasks.push(quest);
        }else if(quest.needsCalendarSync===true||!quest.gcalEventId){
          tasks.push(quest);
        }
      }
    }else if(quest.type!=='daily'&&!isDone&&hasSyncableSchedule(quest)&&
      !quest.gcalError&&!quest.gcalDetached&&(quest.needsCalendarSync===true||!quest.gcalEventId)){
      tasks.push(quest);
    }
    (quest.items||[]).forEach(item=>{
      if(item.reminderTime&&!item.gcalError&&!item.gcalDetached&&(item.needsCalendarSync===true||!item.gcalEventId))tasks.push(item);
    });
  });
  for(const task of tasks){
    try{
      await CalendarProvider.syncTaskReminder(task);
    }catch(error){
      const status=Number(error?.status);
      if(status===401||status===403||status===429)throw error;
      console.warn('BTLB individual task sync failed',task.id||'unknown',error?.message||'');
    }
  }
  if(typeof render==='function')render({background:true});
}

// Menjalankan sinkronisasi atau penghapusan event Google Calendar di latar belakang.
function syncItemCalendarSafe(item,action='sync'){
  if(!item||typeof isCalendarPremium!=='function'||!isCalendarPremium())return;
  if(!S?.account?.gcalConnected||!S?.account?.calendarSyncEnabled)return;
  if(action==='remove'){
    if(item.gcalEventId){
      lastCalendarSyncAt=Date.now();
      Promise.resolve().then(()=>CalendarProvider.removeReminder(item)).catch(err=>console.warn('[GCal] action failed:',action,err));
    }
    return;
  }
  if(hasSyncableSchedule(item))Promise.resolve().then(()=>CalendarProvider.syncTaskReminder(item)).catch(err=>console.warn('[GCal] action failed:',action,err));
}

// Melindungi riwayat Monster yang sudah selesai atau sudah dibayar dari penghapusan jarak jauh.
function isMonsterProtectedFromRemoteDelete(q){
  return Boolean(q&&(q.done===true||q.status==='selesai'||q.paid===true));
}

// Mengambil event dari seluruh kalender Google aktif (prioritas primary & "BTLB Monster", sisanya paralel terbatas).
async function pullCalendarEvents(){
  requirePremiumCalendar();
  const startedAt=Date.now();
  const nowMs=startedAt;
  const timeMin=new Date(nowMs-30*86400000).toISOString();
  const timeMax=new Date(nowMs+400*86400000).toISOString();
  const rangeStart=formatCalendarLocalDate(new Date(nowMs-30*86400000));
  const rangeEnd=formatCalendarLocalDate(new Date(nowMs+400*86400000));
  const calendars=await fetchCalendarList();
  const monsterCalId=await ensureMonsterCalendar(calendars);
  const activeCalendars=calendars.filter(cal=>cal&&cal.id&&(cal.primary||cal.selected!==false||(monsterCalId&&cal.id===monsterCalId)));
  if(monsterCalId&&!activeCalendars.some(c=>c.id===monsterCalId)){
    activeCalendars.push({id:monsterCalId,summary:MONSTER_CALENDAR_SUMMARY,primary:false,accessRole:'owner',selected:true});
  }
  if(!Array.isArray(S.events))S.events=[];
  if(!Array.isArray(S.quests))S.quests=[];
  if(!Array.isArray(S.deletedGcalIds))S.deletedGcalIds=[];
  const deletedSet=new Set(S.deletedGcalIds);
  let added=0,updated=0,totalItems=0;

  const fetchCalendarItems=async cal=>{
    const calId=cal.primary?'primary':String(cal.id).trim();
    const isMonsterCal=Boolean(monsterCalId&&calId===monsterCalId);
    const readOnly=isCalendarReadOnly(cal.accessRole);
    const items=[];
    let pageToken='';
    try{
      do{
        const query={singleEvents:'true',orderBy:'startTime',maxResults:250,timeMin,timeMax,showDeleted:'true'};
        if(pageToken)query.pageToken=pageToken;
        const data=await proxyCalendarRequest('GET',`/calendars/${encodeURIComponent(calId)}/events`,{query});
        if(Array.isArray(data?.items))items.push(...data.items);
        pageToken=typeof data?.nextPageToken==='string'&&data.nextPageToken.trim()?data.nextPageToken.trim():'';
      }while(pageToken);
      return{calId,isMonsterCal,readOnly,items};
    }catch(error){
      const st=Number(error?.status);
      // Lempar ulang error kritis agar kegagalan sinkronisasi tidak terlihat sukses.
      if(st===401||st===429||(st===403&&(cal.primary||calId==='primary')))throw error;
      console.warn('[GCal] pull skipped for calendar:',cal.summary||calId,error?.status||error?.message||'');
      return null;
    }
  };

  const processCalendarResult=async result=>{
    if(!result)return false;
    const{calId,isMonsterCal,readOnly,items}=result;
    let changedEvents=false,changedQuests=false;
    totalItems+=items.length;
    const remoteActiveIds=new Set(items.filter(item=>item&&item.id&&item.status!=='cancelled')
      .map(item=>String(item.id).trim().slice(0,256)).filter(Boolean));
    for(const ev of items){
      if(!ev||!ev.id)continue;
      const gcalId=String(ev.id).trim().slice(0,256);
      if(ev.status==='cancelled'){
        if(isMonsterCal){
          const existingMonster=S.quests.find(x=>x&&x.type==='monster'&&x.gcalEventId===gcalId);
          if(existingMonster){
            if(isMonsterProtectedFromRemoteDelete(existingMonster)){
              delete existingMonster.gcalEventId;
              delete existingMonster.gcalCalendarId;
              existingMonster.needsCalendarSync=false;
              existingMonster.gcalDetached=true;
            }else{
              if(typeof recordDeletedGcalId==='function')recordDeletedGcalId(gcalId);
              deletedSet.add(gcalId);
              if(typeof cancelItemReminder==='function')await cancelItemReminder(existingMonster.id);
              S.quests=S.quests.filter(x=>x.id!==existingMonster.id);
            }
            changedQuests=true;
          }
          continue;
        }
        const existingEv=S.events.find(x=>x.gcalEventId===gcalId&&(x.gcalCalendarId||'primary')===calId);
        if(existingEv){
          if(typeof cancelItemReminder==='function')await cancelItemReminder(existingEv.id);
          S.events=S.events.filter(x=>x.id!==existingEv.id);
          changedEvents=true;
        }
        const existingQuest=S.quests.find(x=>x.gcalEventId===gcalId&&(x.gcalCalendarId||'primary')===calId);
        if(existingQuest){
          delete existingQuest.gcalEventId;
          delete existingQuest.gcalCalendarId;
          existingQuest.needsCalendarSync=false;
          existingQuest.gcalDetached=true;
          if(typeof cancelItemReminder==='function')await cancelItemReminder(existingQuest.id);
          changedQuests=true;
        }
        continue;
      }
      if(deletedSet.has(gcalId))continue;
      const gcalRecId=typeof ev.recurringEventId==='string'&&ev.recurringEventId.trim()?ev.recurringEventId.trim().slice(0,256):'';
      if(gcalRecId&&deletedSet.has(gcalRecId))continue;
      const seriesId=gcalRecId?'gcal-'+gcalRecId:'';
      const rawSummary=String(ev.summary||'').trim();
      let note=typeof ev.description==='string'?ev.description:'';
      note=note.replace(/\n\nDibuat oleh BTLB — Brotowali The Last Boss\.$/,'').replace(/^Dibuat oleh BTLB — Brotowali The Last Boss\.$/,'').trim().slice(0,500);
      let date='',endDate='',allDay=false,startTime='',endTime='',durationMinutes=0;
      if(ev.start?.date){
        allDay=true;
        date=String(ev.start.date).slice(0,10);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
        if(ev.end?.date){
          const rawEnd=String(ev.end.date).slice(0,10);
          if(/^\d{4}-\d{2}-\d{2}$/.test(rawEnd)){
            const inclEnd=addCalendarDays(rawEnd,-1);
            if(inclEnd>date)endDate=inclEnd;
          }
        }
      }else if(ev.start?.dateTime){
        const startDt=new Date(ev.start.dateTime);
        if(!Number.isFinite(startDt.getTime()))continue;
        date=formatCalendarLocalDate(startDt);
        startTime=formatCalendarLocalTime(startDt);
        if(ev.end?.dateTime){
          const endDt=new Date(ev.end.dateTime);
          if(Number.isFinite(endDt.getTime())){
            const endD=formatCalendarLocalDate(endDt);
            if(endD>date)endDate=endD;
            const endT=formatCalendarLocalTime(endDt);
            if(endD>date||endT>startTime)endTime=endT;
            const diffMin=Math.round((endDt.getTime()-startDt.getTime())/60000);
            if(diffMin>0)durationMinutes=diffMin;
          }
        }
      }else{
        continue;
      }
      const remoteUpdatedAt=Date.parse(ev.updated);
      if(isMonsterCal){
        const isDone=/^(?:✓|✔)\s*/.test(rawSummary);
        const title=(stripMonsterDonePrefix(rawSummary)||'Monster').slice(0,120);
        const scheduledDate=date;
        const scheduledTime=allDay?'':startTime;
        const existingMonster=S.quests.find(x=>x&&x.type==='monster'&&x.gcalEventId===gcalId);
        const gcalUpdatedAt=remoteUpdatedAt||existingMonster?.gcalUpdatedAt||Date.now();
        if(existingMonster){
          // Tolak penimpaan saat lokal bersih bila timestamp remote lebih lama atau tidak valid.
          const localUpdatedAt=Number(existingMonster.updatedAt||0);
          if(existingMonster.needsCalendarSync===true){
            if(!(remoteUpdatedAt>localUpdatedAt))continue;
          }else if((Number.isFinite(remoteUpdatedAt)&&remoteUpdatedAt<=localUpdatedAt)||(!Number.isFinite(remoteUpdatedAt)&&localUpdatedAt>0)){
            continue;
          }
          const nextMenit=(!allDay&&durationMinutes>0)?durationMinutes:(existingMonster.menit===0?0:(Number(existingMonster.menit)||15));
          const previous=JSON.stringify([
            existingMonster.title,existingMonster.note,existingMonster.scheduledDate,
            existingMonster.scheduledTime,existingMonster.menit,existingMonster.done,
            existingMonster.status,existingMonster.gcalCalendarId,existingMonster.needsCalendarSync,
            existingMonster.updatedAt,existingMonster.gcalUpdatedAt
          ]);
          existingMonster.title=title;
          if(note)existingMonster.note=note;
          existingMonster.scheduledDate=scheduledDate;
          existingMonster.scheduledTime=scheduledTime;
          existingMonster.menit=nextMenit;
          existingMonster.done=isDone;
          existingMonster.status=isDone?'selesai':'belum';
          existingMonster.gcalCalendarId=monsterCalId;
          existingMonster.needsCalendarSync=false;
          existingMonster.updatedAt=gcalUpdatedAt;
          existingMonster.gcalUpdatedAt=gcalUpdatedAt;
          updated++;
          if(previous!==JSON.stringify([
            existingMonster.title,existingMonster.note,existingMonster.scheduledDate,
            existingMonster.scheduledTime,existingMonster.menit,existingMonster.done,
            existingMonster.status,existingMonster.gcalCalendarId,existingMonster.needsCalendarSync,
            existingMonster.updatedAt,existingMonster.gcalUpdatedAt
          ]))changedQuests=true;
        }else{
          // Rekonsiliasi Monster lokal yang baru dibuat (belum punya gcalEventId) agar tidak tercipta entri duplikat.
          const pendingMatch=S.quests.find(q=>
            q&&
            q.type==='monster'&&
            !q.gcalEventId&&
            q.needsCalendarSync===true&&
            (stripMonsterDonePrefix(q.title||'')||'Monster').slice(0,120)===title&&
            (q.scheduledDate||'')===scheduledDate&&
            (q.scheduledTime||'')===scheduledTime
          );
          if(pendingMatch){
            pendingMatch.gcalEventId=gcalId;
            pendingMatch.gcalCalendarId=monsterCalId;
            pendingMatch.needsCalendarSync=false;
            delete pendingMatch.gcalError;
            delete pendingMatch.gcalDetached;
            pendingMatch.gcalUpdatedAt=gcalUpdatedAt;
            if(!pendingMatch.updatedAt||gcalUpdatedAt>Number(pendingMatch.updatedAt))pendingMatch.updatedAt=gcalUpdatedAt;
            updated++;
            changedQuests=true;
          }else{
            S.quests.push({
              id:typeof uid==='function'?uid():('m_'+Math.random().toString(36).slice(2,10)),
              items:[],
              aturanLama:false,
              status:isDone?'selesai':'belum',
              title,
              note,
              type:'monster',
              parentId:null,
              tautan:null,
              menit:(!allDay&&durationMinutes>0)?durationMinutes:15,
              kesulitan:'easy',
              sisaDetik:0,
              waktuSelesai:0,
              waktuMulai:0,
              statusSesi:'idle',
              modeSesi:'countdown',
              done:isDone,
              paid:false,
              deadline:'',
              scheduledDate,
              scheduledTime,
              reminderMinutes:null,
              recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''},
              needsCalendarSync:false,
              notifiedAt:null,
              gcalEventId:gcalId,
              gcalCalendarId:monsterCalId,
              gcalUpdatedAt,
              updatedAt:gcalUpdatedAt,
              createdAt:Date.now()
            });
            added++;
            changedQuests=true;
          }
        }
        continue;
      }
      const title=(rawSummary||'Event').slice(0,120);
      const existingEv=S.events.find(x=>x.gcalEventId===gcalId&&(x.gcalCalendarId||'primary')===calId);
      const existingQuest=S.quests.find(x=>x.gcalEventId===gcalId&&(x.gcalCalendarId||'primary')===calId);
      const gcalUpdatedAt=remoteUpdatedAt||existingEv?.gcalUpdatedAt||existingQuest?.gcalUpdatedAt||Date.now();
      if(existingEv){
        // Tolak penimpaan saat lokal bersih bila timestamp remote lebih lama atau tidak valid.
        const localUpdatedAt=Number(existingEv.updatedAt||0);
        if(existingEv.needsCalendarSync===true){
          if(!(remoteUpdatedAt>localUpdatedAt))continue;
        }else if((Number.isFinite(remoteUpdatedAt)&&remoteUpdatedAt<=localUpdatedAt)||(!Number.isFinite(remoteUpdatedAt)&&localUpdatedAt>0)){
          continue;
        }
        const previous=JSON.stringify([
          existingEv.title,existingEv.date,existingEv.endDate,existingEv.allDay,
          existingEv.startTime,existingEv.endTime,existingEv.note,existingEv.gcalCalendarId,
          existingEv.gcalReadOnly,existingEv.needsCalendarSync,
          existingEv.updatedAt,existingEv.gcalUpdatedAt
        ]);
        existingEv.title=title;
        existingEv.date=date;
        existingEv.endDate=endDate;
        existingEv.allDay=allDay;
        existingEv.startTime=startTime;
        existingEv.endTime=endTime;
        existingEv.gcalCalendarId=calId;
        if(readOnly)existingEv.gcalReadOnly=true;
        else delete existingEv.gcalReadOnly;
        if(gcalRecId){
          existingEv.gcalRecurringEventId=gcalRecId;
          existingEv.seriesId=seriesId;
          if(!existingEv.recurrence||typeof existingEv.recurrence!=='object'){
            existingEv.recurrence={freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId};
          }else if(!existingEv.recurrence.seriesId){
            existingEv.recurrence.seriesId=seriesId;
          }
        }
        if(note)existingEv.note=note;
        existingEv.needsCalendarSync=false;
        existingEv.updatedAt=gcalUpdatedAt;
        existingEv.gcalUpdatedAt=gcalUpdatedAt;
        updated++;
        if(previous!==JSON.stringify([
          existingEv.title,existingEv.date,existingEv.endDate,existingEv.allDay,
          existingEv.startTime,existingEv.endTime,existingEv.note,existingEv.gcalCalendarId,
          existingEv.gcalReadOnly,existingEv.needsCalendarSync,
          existingEv.updatedAt,existingEv.gcalUpdatedAt
        ]))changedEvents=true;
      }else if(existingQuest){
        // Tolak penimpaan saat lokal bersih bila timestamp remote lebih lama atau tidak valid.
        const localUpdatedAt=Number(existingQuest.updatedAt||0);
        if(existingQuest.needsCalendarSync===true){
          if(!(remoteUpdatedAt>localUpdatedAt))continue;
        }else if((Number.isFinite(remoteUpdatedAt)&&remoteUpdatedAt<=localUpdatedAt)||(!Number.isFinite(remoteUpdatedAt)&&localUpdatedAt>0)){
          continue;
        }
        const previous=JSON.stringify([
          existingQuest.title,existingQuest.scheduledDate,existingQuest.scheduledTime,
          existingQuest.deadline,existingQuest.gcalCalendarId,
          existingQuest.needsCalendarSync,existingQuest.updatedAt,existingQuest.gcalUpdatedAt
        ]);
        existingQuest.title=title;
        existingQuest.gcalCalendarId=calId;
        if(existingQuest.type==='monster'){
          existingQuest.scheduledDate=date;
          existingQuest.scheduledTime=allDay?'':startTime;
        }else if(existingQuest.type&&existingQuest.type!=='daily'){
          existingQuest.deadline=allDay?date:`${date} ${startTime}`;
        }
        existingQuest.needsCalendarSync=false;
        existingQuest.updatedAt=gcalUpdatedAt;
        existingQuest.gcalUpdatedAt=gcalUpdatedAt;
        updated++;
        if(previous!==JSON.stringify([
          existingQuest.title,existingQuest.scheduledDate,existingQuest.scheduledTime,
          existingQuest.deadline,existingQuest.gcalCalendarId,
          existingQuest.needsCalendarSync,existingQuest.updatedAt,existingQuest.gcalUpdatedAt
        ]))changedQuests=true;
      }else{
        const newEv={
          id:typeof uid==='function'?uid():('ev_'+Math.random().toString(36).slice(2,10)),
          title,
          date,
          endDate,
          allDay,
          startTime,
          endTime,
          note,
          reminderMinutes:10,
          gcalEventId:gcalId,
          gcalCalendarId:calId,
          gcalRecurringEventId:gcalRecId,
          seriesId,
          recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId},
          excludedDates:[],
          notifiedAt:null,
          createdAt:Date.now(),
          needsCalendarSync:false,
          updatedAt:gcalUpdatedAt,
          gcalUpdatedAt
        };
        if(readOnly)newEv.gcalReadOnly=true;
        S.events.push(newEv);
        added++;
        changedEvents=true;
      }
    }
    if(isMonsterCal){
      const staleMonsters=S.quests.filter(q=>
        q&&
        q.type==='monster'&&
        q.gcalEventId&&
        q.gcalCalendarId===monsterCalId&&
        q.scheduledDate>=rangeStart&&
        q.scheduledDate<=rangeEnd&&
        !inFlightPushIds.has(String(q.id||''))&&
        !remoteActiveIds.has(q.gcalEventId)
      );
      if(staleMonsters.length){
        const removeIds=new Set();
        for(const q of staleMonsters){
          if(isMonsterProtectedFromRemoteDelete(q)){
            delete q.gcalEventId;
            delete q.gcalCalendarId;
            q.needsCalendarSync=false;
            q.gcalDetached=true;
          }else{
            if(typeof recordDeletedGcalId==='function')recordDeletedGcalId(q.gcalEventId);
            deletedSet.add(q.gcalEventId);
            if(typeof cancelItemReminder==='function')await cancelItemReminder(q.id);
            removeIds.add(q.id);
          }
        }
        if(removeIds.size)S.quests=S.quests.filter(q=>!removeIds.has(q.id));
        changedQuests=true;
      }
    }else{
      // Jangan hapus event lokal yang masih punya perubahan belum terkirim ke server.
      const staleEvents=S.events.filter(ev=>
        ev.gcalEventId&&
        ev.needsCalendarSync!==true&&
        (ev.gcalCalendarId||'primary')===calId&&
        ev.date>=rangeStart&&
        ev.date<=rangeEnd&&
        !inFlightPushIds.has(String(ev.id||''))&&
        !remoteActiveIds.has(ev.gcalEventId)
      );
      if(typeof cancelItemReminder==='function')await Promise.all(staleEvents.map(ev=>cancelItemReminder(ev.id)));
      if(staleEvents.length){
        const staleIds=new Set(staleEvents.map(ev=>ev.id));
        S.events=S.events.filter(ev=>!staleIds.has(ev.id));
        changedEvents=true;
      }
    }
    return changedEvents||changedQuests;
  };

  const flushBatchChanges=batchChanged=>{
    if(!batchChanged)return;
    if(typeof save==='function')save(false,{skipAccountSync:true});
    if(typeof render==='function')render({background:true});
  };

  // Batch 1: prioritaskan primary & kalender "BTLB Monster" agar UI segera diperbarui.
  const isPriorityCal=cal=>cal.primary===true||Boolean(monsterCalId&&String(cal.id).trim()===monsterCalId);
  const priorityCalendars=activeCalendars.filter(isPriorityCal);
  const otherCalendars=activeCalendars.filter(cal=>!isPriorityCal(cal));

  const priorityResults=await Promise.all(priorityCalendars.map(fetchCalendarItems));
  let priorityChanged=false;
  for(const res of priorityResults){
    if(await processCalendarResult(res))priorityChanged=true;
  }
  flushBatchChanges(priorityChanged);

  // Batch berikutnya: tarik kalender sekunder/lainnya secara paralel terbatas (concurrency 5) & flush UI per kalender.
  let nextIdx=0;
  let processChain=Promise.resolve();
  const worker=async()=>{
    while(nextIdx<otherCalendars.length){
      const cal=otherCalendars[nextIdx++];
      const res=await fetchCalendarItems(cal);
      if(!res)continue;
      const run=processChain.then(async()=>{
        const changed=await processCalendarResult(res);
        flushBatchChanges(changed);
      });
      processChain=run.catch(()=>{});
      await run;
    }
  };
  await Promise.all(Array.from({length:Math.min(PULL_CONCURRENCY,otherCalendars.length)},worker));

  console.log('[GCal] pulled calendars:',activeCalendars.length,'events:',totalItems,'added:',added,'updated:',updated,'monsterCal:',monsterCalId||'none','ms:',Date.now()-startedAt);
  return{added,updated,total:totalItems,calendars:activeCalendars.length,monsterCalendarId:monsterCalId||null};
}

// Mengambil tugas dari Google Tasks dan menyinkronkannya ke Monster (S.quests[]).
async function pullGoogleTasks(){
  requirePremiumCalendar();
  const items=[];
  let pageToken='';
  do{
    const query={showCompleted:'true',showHidden:'true',maxResults:100};
    if(pageToken)query.pageToken=pageToken;
    const data=await proxyCalendarRequest('GET','/tasks/v1/lists/@default/tasks',{query});
    if(Array.isArray(data?.items))items.push(...data.items);
    pageToken=typeof data?.nextPageToken==='string'&&data.nextPageToken.trim()?data.nextPageToken.trim():'';
  }while(pageToken);
  console.log('[GTasks] pulled:',items.length);
  if(!Array.isArray(S.quests))S.quests=[];
  let added=0,updated=0,changed=false;
  for(const task of items){
    if(!task||!task.id||task.deleted===true)continue;
    const gtaskId=String(task.id).trim();
    const title=(String(task.title||'').trim()||'Tugas').slice(0,120);
    const note=typeof task.notes==='string'?task.notes.trim().slice(0,500):'';
    const isDone=task.status==='completed';
    const scheduledDate=typeof task.due==='string'&&/^\d{4}-\d{2}-\d{2}/.test(task.due)?task.due.slice(0,10):'';
    const remoteUpdatedAt=Date.parse(task.updated)||0;
    const local=S.quests.find(q=>q.type==='monster'&&q.gtaskId===gtaskId);
    if(local){
      if(remoteUpdatedAt>Number(local.updatedAt||0)){
        local.title=title;
        local.note=note;
        local.done=isDone;
        local.status=isDone?'selesai':'belum';
        // Selaraskan doneAt dan selesai mengikuti konvensi pembukaan ulang Monster.
        if(isDone){
          if(!(local.doneAt>0))local.doneAt=remoteUpdatedAt||Date.now();
          if(!local.selesai&&typeof today==='function')local.selesai=today();
        }else{
          delete local.doneAt;
          delete local.selesai;
        }
        if(scheduledDate)local.scheduledDate=scheduledDate;
        local.gtaskUpdatedAt=remoteUpdatedAt||Date.now();
        local.updatedAt=remoteUpdatedAt||Date.now();
        local.needsGtaskSync=false;
        updated++;
        changed=true;
      }
    }else{
      const now=Date.now();
      S.quests.push({
        id:typeof uid==='function'?uid():('gt_'+Math.random().toString(36).slice(2,10)),
        items:[],
        aturanLama:false,
        status:isDone?'selesai':'belum',
        title,
        note,
        type:'monster',
        parentId:null,
        tautan:null,
        menit:15,
        kesulitan:'easy',
        sisaDetik:0,
        waktuSelesai:0,
        waktuMulai:0,
        statusSesi:'idle',
        modeSesi:'countdown',
        done:isDone,
        paid:false,
        deadline:'',
        scheduledDate,
        scheduledTime:'',
        reminderMinutes:null,
        recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''},
        needsCalendarSync:false,
        needsGtaskSync:false,
        notifiedAt:null,
        gtaskId,
        gtaskUpdatedAt:remoteUpdatedAt||now,
        updatedAt:remoteUpdatedAt||now,
        createdAt:now
      });
      added++;
      changed=true;
    }
  }
  if(changed&&typeof save==='function')save(false,{skipAccountSync:true});
  if(changed&&typeof render==='function')render({background:true});
  return{added,updated,total:items.length};
}

// Menarik perubahan Google Calendar (termasuk "BTLB Monster") terlebih dahulu, lalu mengirim perubahan lokal.
const CALENDAR_SYNC_COOLDOWN_MS=20000;
const CALENDAR_SYNC_FAIL_COOLDOWN_MS=5000;
let calendarSyncPromise=null;
let lastCalendarSyncAt=0;
let lastCalendarSyncFailAt=0;
function syncCalendarIfReady({force=false,cooldownMs=CALENDAR_SYNC_COOLDOWN_MS}={}){
  if(calendarSyncPromise)return calendarSyncPromise;
  if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return Promise.resolve(null);
  if(!S?.ownerUid||!S?.account?.gcalConnected||!S?.account?.calendarSyncEnabled)return Promise.resolve(null);
  const nowMs=Date.now();
  const activeCooldown=Number.isFinite(cooldownMs)&&cooldownMs>=0?cooldownMs:CALENDAR_SYNC_COOLDOWN_MS;
  if(!force&&((lastCalendarSyncAt>0&&nowMs-lastCalendarSyncAt<activeCooldown)||(lastCalendarSyncFailAt>0&&nowMs-lastCalendarSyncFailAt<CALENDAR_SYNC_FAIL_COOLDOWN_MS))){
    return Promise.resolve(null);
  }
  calendarSyncPromise=(async()=>{
    try{
      await CalendarProvider.pullCalendarEvents();
      await CalendarProvider.syncAllReminders();
      lastCalendarSyncAt=Date.now();
      lastCalendarSyncFailAt=0;
      return true;
    }catch(error){
      lastCalendarSyncFailAt=Date.now();
      console.warn('BTLB automatic Google Calendar sync skipped',error?.status||error?.message||'');
      return null;
    }finally{
      calendarSyncPromise=null;
    }
  })();
  return calendarSyncPromise;
}

// Auto-sync berkala setiap 2 menit (visibilitychange sudah ditangani di boot.js).
function initCalendarSyncLoop(){
  if(typeof window==='undefined')return;
  if(window.__btlbCalSyncLoop)return;
  window.__btlbCalSyncLoop=setInterval(()=>{
    if(!document.hidden)syncCalendarIfReady();
  },120000);
}
if(typeof window!=='undefined')initCalendarSyncLoop();

// Mengambil status koneksi Google Calendar terkini dari server Edge Function.
async function refreshStatus(){
  if(typeof S==='undefined'||!S?.ownerUid)return null;
  const status=await callGoogleCalendarFunction({action:'status'});
  return applyCalendarConnectionStatus(status);
}

// Menyelesaikan pertukaran code OAuth Google Calendar di server setelah redirect atau postMessage.
async function handleCalendarCallbackPayload(payload){
  if(!payload||typeof payload!=='object')return null;
  const err=typeof payload.error==='string'?payload.error.trim():'';
  const code=typeof payload.code==='string'?payload.code.trim():'';
  const state=typeof payload.state==='string'?payload.state.trim():'';
  if(err){
    await refreshStatus().catch(()=>{});
    if(typeof toast==='function'){
      toast(typeof tx==='function'
        ?tx(err==='access_denied'?'acc_calendar_cancelled':'acc_calendar_connect_failed')
        :'Koneksi Google Calendar dibatalkan atau gagal.');
    }
    return{ok:false,error:err};
  }
  if(!code||!state)return null;
  try{
    requirePremiumCalendar();
    const res=await callGoogleCalendarFunction({action:'exchange',code,state});
    applyCalendarConnectionStatus({
      connected:res?.connected!==false,
      reconnect_required:false,
      google_email:res?.google_email||null
    });
    if(typeof AccountManager!=='undefined'&&typeof AccountManager.setCalendarSyncEnabled==='function'){
      await AccountManager.setCalendarSyncEnabled(true).catch(()=>{});
    }
    if(typeof toast==='function'){
      toast(typeof tx==='function'?tx('acc_calendar_connected_toast'):'Google Calendar berhasil dihubungkan.');
    }
    try{
      await pullCalendarEvents();
      await syncAllReminders();
    }catch(syncErr){
      console.warn('BTLB initial Google Calendar sync after connect failed',syncErr?.status||syncErr?.message||'');
    }
    return{ok:true,...res};
  }catch(error){
    await refreshStatus().catch(()=>{});
    if(typeof toast==='function'){
      toast(error?.message||(typeof tx==='function'?tx('acc_calendar_connect_failed'):'Gagal menghubungkan Google Calendar.'));
    }
    return{ok:false,error:error?.message||'exchange_failed'};
  }
}

// Memproses kembalian btlb_gcal_callback di sessionStorage setelah sesi Supabase siap.
async function processPendingCallback(){
  if(calendarCallbackPromise)return calendarCallbackPromise;
  let raw='';
  try{
    raw=window.sessionStorage?.getItem(CALENDAR_CALLBACK_KEY)||'';
    if(raw)window.sessionStorage.removeItem(CALENDAR_CALLBACK_KEY);
  }catch(_){}
  if(!raw)return null;
  let payload=null;
  try{payload=JSON.parse(raw)}catch(_){return null}
  calendarCallbackPromise=handleCalendarCallbackPayload(payload).finally(()=>{calendarCallbackPromise=null});
  return calendarCallbackPromise;
}

// Memulai OAuth server-side Google Calendar melalui aksi start pada Edge Function.
async function connect(){
  requirePremiumCalendar();
  const res=await callGoogleCalendarFunction({
    action:'start',
    redirect_uri:getCalendarRedirectUri(),
    return_to:window.location.origin+window.location.pathname
  });
  const authUrl=typeof res?.auth_url==='string'?res.auth_url.trim():'';
  if(!authUrl)throw new Error('URL otorisasi Google Calendar tidak tersedia.');
  window.location.assign(authUrl);
}

// Memutus koneksi Google Calendar di server tanpa mengakhiri sesi Supabase atau menghapus kalender di Google.
async function disconnect(){
  await callGoogleCalendarFunction({action:'disconnect'});
  cachedCalendarList=[];
  monsterCalendarPromise=null;
  if(typeof S!=='undefined'&&S?.account)delete S.account.gcalMonsterCalendarId;
  applyCalendarConnectionStatus({connected:false,reconnect_required:false,google_email:null});
  if(typeof AccountManager!=='undefined'&&typeof AccountManager.setCalendarSyncEnabled==='function'&&S?.ownerUid){
    await AccountManager.setCalendarSyncEnabled(false).catch(()=>{});
  }
  try{window.sessionStorage?.removeItem(CALENDAR_CALLBACK_KEY)}catch(_){}
}

if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  window.addEventListener('message',event=>{
    if(event.origin!==window.location.origin)return;
    if(event.data?.type!=='btlb-gcal-callback')return;
    if(!S?.ownerUid)return;
    handleCalendarCallbackPayload(event.data.payload);
  });
}

// Mendaftarkan implementasi Google Calendar yang memenuhi kontrak umum.
function configureCalendarProvider(provider){
  const methods=['connect','disconnect','syncTaskReminder','removeReminder'];
  if(!provider||methods.some(method=>typeof provider[method]!=='function')){
    throw new TypeError('CalendarProvider harus menyediakan connect, disconnect, syncTaskReminder, dan removeReminder.');
  }
  calendarProvider=provider;
}

configureCalendarProvider({
  connect,disconnect,syncTaskReminder,removeReminder,
  refreshStatus,processPendingCallback,syncAllReminders,pullCalendarEvents,syncCalendarIfReady,
  fetchCalendarList,getCalendarList,isCalendarReadOnly,ensureMonsterCalendar,
  pullGoogleTasks,syncGoogleTask,deleteGoogleTask,syncAllGoogleTasks,
  buildEventPayload:buildCalendarEventPayload
});

const CalendarProvider={
  configureProvider:configureCalendarProvider,
  connect(...args){requirePremiumCalendar();return calendarProvider.connect(...args)},
  disconnect(...args){return calendarProvider.disconnect(...args)},
  syncTaskReminder(...args){requirePremiumCalendar();return calendarProvider.syncTaskReminder(...args)},
  removeReminder(...args){requirePremiumCalendar();return calendarProvider.removeReminder(...args)},
  refreshStatus(...args){return (calendarProvider.refreshStatus||refreshStatus)(...args)},
  processPendingCallback(...args){return (calendarProvider.processPendingCallback||processPendingCallback)(...args)},
  syncAllReminders(...args){requirePremiumCalendar();return calendarProvider.syncAllReminders(...args)},
  pullCalendarEvents(...args){requirePremiumCalendar();return (calendarProvider.pullCalendarEvents||pullCalendarEvents)(...args)},
  fetchCalendarList(...args){requirePremiumCalendar();return (calendarProvider.fetchCalendarList||fetchCalendarList)(...args)},
  getCalendarList(...args){return (calendarProvider.getCalendarList||getCalendarList)(...args)},
  ensureMonsterCalendar(...args){requirePremiumCalendar();return (calendarProvider.ensureMonsterCalendar||ensureMonsterCalendar)(...args)},
  isCalendarReadOnly,
  pullGoogleTasks(...args){requirePremiumCalendar();return (calendarProvider.pullGoogleTasks||pullGoogleTasks)(...args)},
  syncGoogleTask(...args){requirePremiumCalendar();return (calendarProvider.syncGoogleTask||syncGoogleTask)(...args)},
  deleteGoogleTask(...args){requirePremiumCalendar();return (calendarProvider.deleteGoogleTask||deleteGoogleTask)(...args)},
  syncAllGoogleTasks(...args){requirePremiumCalendar();return (calendarProvider.syncAllGoogleTasks||syncAllGoogleTasks)(...args)},
  syncCalendarIfReady(...args){return (calendarProvider.syncCalendarIfReady||syncCalendarIfReady)(...args)},
  buildEventPayload:buildCalendarEventPayload
};