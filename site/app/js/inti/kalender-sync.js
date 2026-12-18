// @tugas: Sinkronisasi Premium ke Google Calendar melalui Supabase Edge Function (OAuth server-side)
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
  task.updatedAt=Date.now();
}

// Membentuk payload API Google Calendar dari Acara, Monster terjadwal, Tenggat Quest, atau reminderTime lama.
function buildCalendarEventPayload(task){
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  const summary=String(task.title||task.text||'Pengingat BTLB').slice(0,500);
  const baseDesc='Dibuat oleh BTLB — Brotowali The Last Boss.';
  const description=task.note?`${String(task.note).slice(0,500)}\n\n${baseDesc}`:baseDesc;
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  if(!task.type&&task.date){
    if(task.allDay){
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
    response=await fetch(getGoogleCalendarEndpoint(),{
      method:'POST',
      headers,
      body:JSON.stringify(payload)
    });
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

// Meneruskan request Google Calendar API v3 melalui aksi proxy pada Edge Function.
async function proxyCalendarRequest(method,path,{query,body}={}){
  const payload={action:'proxy',method,path};
  if(query&&typeof query==='object')payload.query=query;
  if(body!==undefined)payload.body=body;
  return callGoogleCalendarFunction(payload);
}

// Mengirim operasi event Google Calendar melalui proxy Edge Function.
async function requestCalendarEvent(method,eventId,payload){
  const path=eventId?`/calendars/primary/events/${encodeURIComponent(eventId)}`:'/calendars/primary/events';
  let body=payload;
  if(method==='PATCH'&&payload){
    body={...payload,start:{...payload.start},end:{...payload.end}};
    if(body.start.dateTime){body.start.date=null;body.end.date=null}
    else if(body.start.date){body.start.dateTime=null;body.end.dateTime=null}
  }
  return proxyCalendarRequest(method,path,{body});
}

// Menyinkronkan satu pengingat secara idempoten melalui PATCH atau POST, lalu menandainya tersinkron.
async function syncTaskReminder(task){
  requirePremiumCalendar();
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  if(!hasSyncableSchedule(task))return null;
  const payload=buildCalendarEventPayload(task);
  let event;
  try{
    if(task.gcalEventId){
      try{
        event=await requestCalendarEvent('PATCH',task.gcalEventId,payload);
      }catch(error){
        if(error?.status===404||error?.status===410){
          delete task.gcalEventId;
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
      event=await requestCalendarEvent('POST',null,payload);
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
  if(!event?.id)throw new Error('Google Calendar tidak mengembalikan ID event.');
  task.gcalEventId=event.id;
  task.needsCalendarSync=false;
  delete task.gcalError;
  delete task.gcalDetached;
  task.gcalUpdatedAt=Date.parse(event.updated)||Date.now();
  save(false,{skipAccountSync:true});
  return event.id;
}

// Menghapus satu event kalender tanpa membuat ulang saat sinkronisasi berikutnya.
async function removeReminder(task){
  requirePremiumCalendar();
  if(!task?.gcalEventId)return;
  try{
    await requestCalendarEvent('DELETE',task.gcalEventId);
  }catch(error){
    if(error?.status!==404&&error?.status!==410)throw error;
  }
  delete task.gcalEventId;
  save(false,{skipAccountSync:true});
}

// Mengirim hanya item kalender lokal yang berubah atau belum memiliki ID Google Calendar.
async function syncAllReminders(){
  requirePremiumCalendar();
  const tasks=[];
  (S.events||[]).forEach(ev=>{
    if(hasSyncableSchedule(ev)&&!ev.gcalError&&!ev.gcalDetached&&(ev.needsCalendarSync===true||!ev.gcalEventId))tasks.push(ev);
  });
  (S.quests||[]).forEach(quest=>{
    if(quest.type!=='daily'&&quest.status!=='selesai'&&quest.done!==true&&hasSyncableSchedule(quest)&&
      !quest.gcalError&&!quest.gcalDetached&&(quest.needsCalendarSync===true||!quest.gcalEventId))tasks.push(quest);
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
// Menjalankan sinkronisasi atau penghapusan event Google Calendar di latar belakang tanpa memblokir simpanan lokal saat offline.
function syncItemCalendarSafe(item,action='sync'){
  if(!item||typeof isCalendarPremium!=='function'||!isCalendarPremium())return;
  if(!S?.account?.gcalConnected||!S?.account?.calendarSyncEnabled)return;
  if(action==='remove'){
    if(item.gcalEventId)Promise.resolve().then(()=>CalendarProvider.removeReminder(item)).catch(()=>{});
    return;
  }
  if(hasSyncableSchedule(item))Promise.resolve().then(()=>CalendarProvider.syncTaskReminder(item)).catch(()=>{});
}

// Mengambil event Google Calendar, memperbarui perubahan remote, lalu merekonsiliasi event lokal yang dihapus.
async function pullCalendarEvents(){
  requirePremiumCalendar();
  const nowMs=Date.now();
  const timeMin=new Date(nowMs-30*86400000).toISOString();
  const timeMax=new Date(nowMs+400*86400000).toISOString();
  const rangeStart=formatCalendarLocalDate(new Date(nowMs-30*86400000));
  const rangeEnd=formatCalendarLocalDate(new Date(nowMs+400*86400000));
  const items=[];
  let pageToken='';
  do{
    const query={singleEvents:'true',orderBy:'startTime',maxResults:250,timeMin,timeMax,showDeleted:'true'};
    if(pageToken)query.pageToken=pageToken;
    const data=await proxyCalendarRequest('GET','/calendars/primary/events',{query});
    if(Array.isArray(data?.items))items.push(...data.items);
    pageToken=typeof data?.nextPageToken==='string'&&data.nextPageToken.trim()?data.nextPageToken.trim():'';
  }while(pageToken);
  if(!Array.isArray(S.events))S.events=[];
  if(!Array.isArray(S.deletedGcalIds))S.deletedGcalIds=[];
  const deletedSet=new Set(S.deletedGcalIds);
  const remoteActiveIds=new Set(items.filter(item=>item&&item.id&&item.status!=='cancelled')
    .map(item=>String(item.id).trim().slice(0,256)).filter(Boolean));
  let added=0,updated=0,changedEvents=false,changedQuests=false;
  for(const ev of items){
    if(!ev||!ev.id)continue;
    const gcalId=String(ev.id).trim().slice(0,256);
    if(ev.status==='cancelled'){
      const existingEv=S.events.find(x=>x.gcalEventId===gcalId);
      if(existingEv){
        if(typeof cancelItemReminder==='function')await cancelItemReminder(existingEv.id);
        S.events=S.events.filter(x=>x.id!==existingEv.id);
        changedEvents=true;
      }
      const existingQuest=(S.quests||[]).find(x=>x.gcalEventId===gcalId);
      if(existingQuest){
        delete existingQuest.gcalEventId;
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
    const title=(String(ev.summary||'Event').trim()||'Event').slice(0,120);
    let note=typeof ev.description==='string'?ev.description:'';
    note=note.replace(/\n\nDibuat oleh BTLB — Brotowali The Last Boss\.$/,'').replace(/^Dibuat oleh BTLB — Brotowali The Last Boss\.$/,'').trim().slice(0,500);
    let date='',endDate='',allDay=false,startTime='',endTime='';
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
        }
      }
    }else{
      continue;
    }
    const existingEv=S.events.find(x=>x.gcalEventId===gcalId);
    const existingQuest=(S.quests||[]).find(x=>x.gcalEventId===gcalId);
    const remoteUpdatedAt=Date.parse(ev.updated);
    const gcalUpdatedAt=remoteUpdatedAt||existingEv?.gcalUpdatedAt||existingQuest?.gcalUpdatedAt||Date.now();
    if(existingEv){
      if(!(remoteUpdatedAt>Number(existingEv.updatedAt||0)||existingEv.needsCalendarSync!==true))continue;
      const previous=JSON.stringify([
        existingEv.title,existingEv.date,existingEv.endDate,existingEv.allDay,
        existingEv.startTime,existingEv.endTime,existingEv.note,existingEv.needsCalendarSync,
        existingEv.updatedAt,existingEv.gcalUpdatedAt
      ]);
      existingEv.title=title;
      existingEv.date=date;
      existingEv.endDate=endDate;
      existingEv.allDay=allDay;
      existingEv.startTime=startTime;
      existingEv.endTime=endTime;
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
        existingEv.startTime,existingEv.endTime,existingEv.note,existingEv.needsCalendarSync,
        existingEv.updatedAt,existingEv.gcalUpdatedAt
      ]))changedEvents=true;
    }else if(existingQuest){
      if(!(remoteUpdatedAt>Number(existingQuest.updatedAt||0)||existingQuest.needsCalendarSync!==true))continue;
      const previous=JSON.stringify([
        existingQuest.title,existingQuest.scheduledDate,existingQuest.scheduledTime,
        existingQuest.deadline,existingQuest.needsCalendarSync,existingQuest.updatedAt,existingQuest.gcalUpdatedAt
      ]);
      existingQuest.title=title;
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
        existingQuest.deadline,existingQuest.needsCalendarSync,existingQuest.updatedAt,existingQuest.gcalUpdatedAt
      ]))changedQuests=true;
    }else{
      S.events.push({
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
        gcalRecurringEventId:gcalRecId,
        seriesId,
        recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId},
        excludedDates:[],
        notifiedAt:null,
        createdAt:Date.now(),
        needsCalendarSync:false,
        updatedAt:gcalUpdatedAt,
        gcalUpdatedAt
      });
      added++;
      changedEvents=true;
    }
  }
  const staleEvents=S.events.filter(ev=>ev.gcalEventId&&ev.date>=rangeStart&&ev.date<=rangeEnd&&!remoteActiveIds.has(ev.gcalEventId));
  if(typeof cancelItemReminder==='function')await Promise.all(staleEvents.map(ev=>cancelItemReminder(ev.id)));
  if(staleEvents.length){
    const staleIds=new Set(staleEvents.map(ev=>ev.id));
    S.events=S.events.filter(ev=>!staleIds.has(ev.id));
    changedEvents=true;
  }
  if((changedEvents||changedQuests||staleEvents.length>0)&&typeof save==='function')save(false,{skipAccountSync:true});
  if((changedEvents||changedQuests)&&typeof render==='function')render({background:true});
  return{added,updated,total:items.length};
}

// Menarik perubahan Google Calendar terlebih dahulu, lalu mengirim perubahan lokal.
let isCalendarSyncing=false;
function syncCalendarIfReady(){
  if(isCalendarSyncing)return Promise.resolve(null);
  if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return Promise.resolve(null);
  if(!S?.ownerUid||!S?.account?.gcalConnected||!S?.account?.calendarSyncEnabled)return Promise.resolve(null);
  isCalendarSyncing=true;
  return (async()=>{
    try{
      await CalendarProvider.pullCalendarEvents();
      await CalendarProvider.syncAllReminders();
      return true;
    }catch(error){
      console.warn('BTLB automatic Google Calendar sync skipped',error?.status||error?.message||'');
      return null;
    }finally{
      isCalendarSyncing=false;
    }
  })();
}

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

// Memutus koneksi Google Calendar di server tanpa mengakhiri sesi Supabase atau akun BTLB.
async function disconnect(){
  await callGoogleCalendarFunction({action:'disconnect'});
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
  refreshStatus,processPendingCallback,syncAllReminders,pullCalendarEvents,syncCalendarIfReady,buildEventPayload:buildCalendarEventPayload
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
  syncCalendarIfReady(...args){return (calendarProvider.syncCalendarIfReady||syncCalendarIfReady)(...args)},
  buildEventPayload:buildCalendarEventPayload
};
