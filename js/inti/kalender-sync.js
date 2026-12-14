// @tugas: Sinkronisasi Premium ke Google Calendar dengan OAuth incremental dan event idempoten
const CALENDAR_SCOPE='https://www.googleapis.com/auth/calendar.events';
const CALENDAR_API='https://www.googleapis.com/calendar/v3/calendars/primary/events';
const CALENDAR_TOKEN_KEY='btlb-google-calendar-access-token';
const CALENDAR_CONNECT_REQUEST_KEY='btlb-google-calendar-connect-requested';
const unavailableCalendarProvider={
  async connect(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async disconnect(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async syncTaskReminder(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async removeReminder(){throw new Error('Google Calendar adapter belum dikonfigurasi.')}
};
let calendarProvider=unavailableCalendarProvider;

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

// Membentuk payload API Google Calendar dari Acara, Monster terjadwal, Tenggat Quest, atau reminderTime lama.
function buildCalendarEventPayload(task){
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  const summary=String(task.title||task.text||'Pengingat BTLB').slice(0,500);
  const baseDesc='Dibuat oleh BTLB — Brotowali The Last Boss.';
  const description=task.note?`${String(task.note).slice(0,500)}\n\n${baseDesc}`:baseDesc;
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
    return{summary,description,start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()}};
  }
  if(task.type==='monster'&&task.scheduledDate){
    const start=parseCalendarLocalDateTime(task.scheduledDate,task.scheduledTime||'09:00');
    if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu jadwal Monster tidak valid.');
    const mins=Number(task.menit!==undefined?task.menit:task.minutes)||30;
    const end=new Date(start.getTime()+mins*60*1000);
    return{summary,description,start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()}};
  }
  if(task.type&&task.type!=='daily'&&task.deadline){
    const dl=String(task.deadline).trim();
    if(dl.length>10){
      const start=parseCalendarLocalDateTime(dl.slice(0,10),dl.slice(11,16));
      if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu tenggat Quest tidak valid.');
      const end=new Date(start.getTime()+30*60*1000);
      return{summary,description,start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()}};
    }
    return{summary,description,start:{date:dl},end:{date:addCalendarDays(dl,1)}};
  }
  const start=new Date(Number(task.reminderTime));
  if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu pengingat Google Calendar tidak valid.');
  const end=new Date(start.getTime()+30*60*1000);
  return{summary,description,start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()}};
}

// Mengembalikan key localStorage per akun untuk menyimpan accessToken + expiresAt secara persisten.
function getCalendarTokenStorageKey(){
  const uid=(typeof S!=='undefined'&&(S?.ownerUid||S?.account?.uid))||'default';
  return `btlb-gcal-token:${uid}`;
}

// Menyimpan accessToken Google Calendar beserta waktu kedaluwarsanya secara persisten per akun.
function saveCalendarToken(accessToken,expiresInSec=3500){
  if(typeof accessToken!=='string'||!accessToken.trim())return;
  const tok=accessToken.trim();
  const expiresAt=Date.now()+Math.max(60,Number(expiresInSec)||3500)*1000;
  try{window.sessionStorage?.setItem(CALENDAR_TOKEN_KEY,tok)}catch(_){}
  try{window.localStorage?.setItem(getCalendarTokenStorageKey(),JSON.stringify({accessToken:tok,expiresAt}))}catch(_){}
}

// Menghapus token Google Calendar dari sessionStorage maupun penyimpanan persisten akun.
function clearCalendarToken(){
  try{window.sessionStorage?.removeItem(CALENDAR_TOKEN_KEY)}catch(_){}
  try{window.localStorage?.removeItem(getCalendarTokenStorageKey())}catch(_){}
}

// Membaca token akses Google yang masih valid dari sessionStorage atau localStorage persisten.
function getCalendarAccessToken(){
  try{
    const ses=window.sessionStorage?.getItem(CALENDAR_TOKEN_KEY);
    if(ses&&ses.trim())return ses.trim();
  }catch(_){}
  try{
    const raw=window.localStorage?.getItem(getCalendarTokenStorageKey());
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed?.accessToken&&(!parsed.expiresAt||Date.now()<Number(parsed.expiresAt)-30000)){
        try{window.sessionStorage?.setItem(CALENDAR_TOKEN_KEY,parsed.accessToken)}catch(_){}
        return parsed.accessToken;
      }
    }
  }catch(_){}
  return '';
}

// Mencoba memperbarui token Google Calendar secara senyap di Android native via SocialLogin.login.
async function refreshCalendarTokenSilently(){
  if(!window.Capacitor?.isNativePlatform?.())return '';
  if(typeof AccountManager==='undefined'||typeof AccountManager.connectCalendar!=='function')return '';
  try{
    const newToken=await AccountManager.connectCalendar();
    if(typeof newToken==='string'&&newToken.trim()){
      saveCalendarToken(newToken);
      return newToken.trim();
    }
  }catch(_){}
  return '';
}

// Mengambil token valid (memperbarui secara senyap di Android native bila perlu) atau melempar pesan jelas.
async function getValidCalendarAccessToken(){
  const existing=getCalendarAccessToken();
  if(existing)return existing;
  const refreshed=await refreshCalendarTokenSilently();
  if(refreshed)return refreshed;
  if(typeof toast==='function')toast(tx('acc_calendar_reconnect'));
  throw new Error('Hubungkan ulang Google Calendar untuk memperbarui izin akses.');
}

// Menangani respons API tanpa mengakhiri sesi login BTLB ketika token Google kedaluwarsa.
async function calendarResponse(response){
  if(response.status===401){
    S.account.gcalConnected=false;
    S.account.calendarSyncEnabled=false;
    clearCalendarToken();
    save();if(typeof render==='function')render({background:true});
    if(typeof toast==='function')toast(tx('acc_calendar_reconnect'));
    throw new Error('Token Google Calendar telah kedaluwarsa.');
  }
  if(!response.ok){
    const detail=await response.text();
    const error=new Error(`Google Calendar gagal (${response.status}): ${detail.slice(0,300)}`);
    error.status=response.status;
    throw error;
  }
  return response.status===204?null:response.json();
}

// Menjalankan fetch Google Calendar dengan auto-refresh 1x saat token kosong atau respons 401 di Android native.
async function fetchCalendarWithAutoRefresh(url,options={}){
  let token=await getValidCalendarAccessToken();
  const doFetch=t=>fetch(url,{
    ...options,
    headers:{
      ...(options.headers||{}),
      Authorization:`Bearer ${t}`
    }
  });
  let response=await doFetch(token);
  if(response.status===401){
    clearCalendarToken();
    const refreshed=await refreshCalendarTokenSilently();
    if(refreshed){
      response=await doFetch(refreshed);
    }
  }
  return calendarResponse(response);
}

// Mengirim operasi event Google Calendar menggunakan token akses Google yang aktif.
async function requestCalendarEvent(method,eventId,payload){
  const url=eventId?`${CALENDAR_API}/${encodeURIComponent(eventId)}`:CALENDAR_API;
  return fetchCalendarWithAutoRefresh(url,{
    method,
    headers:{'Content-Type':'application/json'},
    body:payload?JSON.stringify(payload):undefined
  });
}

// Menyinkronkan satu pengingat secara idempoten melalui PATCH atau POST.
async function syncTaskReminder(task){
  requirePremiumCalendar();
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  if(!hasSyncableSchedule(task))return null;
  const payload=buildCalendarEventPayload(task);
  let event;
  if(task.gcalEventId){
    try{
      event=await requestCalendarEvent('PATCH',task.gcalEventId,payload);
    }catch(error){
      if(error?.status!==404)throw error;
    }
  }
  if(!event){
    event=await requestCalendarEvent('POST',null,payload);
  }
  if(!event?.id)throw new Error('Google Calendar tidak mengembalikan ID event.');
  task.gcalEventId=event.id;
  save();
  return event.id;
}

// Menghapus satu event kalender tanpa membuat ulang saat sinkronisasi berikutnya.
async function removeReminder(task){
  requirePremiumCalendar();
  if(!task?.gcalEventId)return;
  await requestCalendarEvent('DELETE',task.gcalEventId);
  delete task.gcalEventId;
  save();
}

// Menyinkronkan semua Acara, Monster terjadwal, Tenggat Quest, dan item pengingat aktif.
async function syncAllReminders(){
  requirePremiumCalendar();
  const tasks=[];
  (S.events||[]).forEach(ev=>{
    if(hasSyncableSchedule(ev))tasks.push(ev);
  });
  (S.quests||[]).forEach(quest=>{
    if(quest.type!=='daily'&&quest.status!=='selesai'&&quest.done!==true&&hasSyncableSchedule(quest))tasks.push(quest);
    (quest.items||[]).forEach(item=>{
      if(item.reminderTime)tasks.push(item);
    });
  });
  for(const task of tasks)await CalendarProvider.syncTaskReminder(task);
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

// Mengambil event dari Google Calendar (30 hari ke belakang hingga 400 hari ke depan + pagination nextPageToken) dan menyimpannya ke S.events tanpa duplikasi.
async function pullCalendarEvents(){
  requirePremiumCalendar();
  const nowMs=Date.now();
  const timeMin=new Date(nowMs-30*86400000).toISOString();
  const timeMax=new Date(nowMs+400*86400000).toISOString();
  const items=[];
  let pageToken='';
  do{
    const url=`${CALENDAR_API}?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}${pageToken?`&pageToken=${encodeURIComponent(pageToken)}`:''}`;
    const data=await fetchCalendarWithAutoRefresh(url,{method:'GET'});
    if(Array.isArray(data?.items))items.push(...data.items);
    pageToken=typeof data?.nextPageToken==='string'&&data.nextPageToken.trim()?data.nextPageToken.trim():'';
  }while(pageToken);
  if(!Array.isArray(S.events))S.events=[];
  if(!Array.isArray(S.deletedGcalIds))S.deletedGcalIds=[];
  const deletedSet=new Set(S.deletedGcalIds);
  let added=0,updated=0;
  for(const ev of items){
    if(!ev||!ev.id||ev.status==='cancelled')continue;
    const gcalId=String(ev.id).trim().slice(0,256);
    if(!gcalId||deletedSet.has(gcalId))continue;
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
    if(existingEv){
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
      updated++;
    }else if(existingQuest){
      existingQuest.title=title;
      if(existingQuest.type==='monster'){
        existingQuest.scheduledDate=date;
        existingQuest.scheduledTime=allDay?'':startTime;
      }else if(existingQuest.type&&existingQuest.type!=='daily'){
        existingQuest.deadline=allDay?date:`${date} ${startTime}`;
      }
      updated++;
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
        createdAt:Date.now()
      });
      added++;
    }
  }
  if((added>0||updated>0)&&typeof save==='function')save();
  if(typeof render==='function')render({background:true});
  return{added,updated,total:items.length};
}

// Menjalankan sinkronisasi dua arah secara aman jika Google Calendar sudah terhubung.
function syncCalendarIfReady(){
  if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return Promise.resolve(null);
  if(!S?.account?.gcalConnected||!S?.account?.calendarSyncEnabled)return Promise.resolve(null);
  if(!getCalendarAccessToken()&&!window.Capacitor?.isNativePlatform?.())return Promise.resolve(null);
  return (async()=>{
    try{
      await CalendarProvider.pullCalendarEvents();
      await CalendarProvider.syncAllReminders();
      return true;
    }catch(_){return null}
  })();
}

// Menyelesaikan koneksi Web setelah redirect OAuth dan menyimpan status Premium.
async function completeConnect(){
  requirePremiumCalendar();
  const tok=getCalendarAccessToken();
  if(!tok)throw new Error('Token Google Calendar tidak ditemukan setelah login.');
  saveCalendarToken(tok);
  await AccountManager.setCalendarSyncEnabled(true);
  window.sessionStorage.removeItem(CALENDAR_CONNECT_REQUEST_KEY);
  await syncAllReminders();
  await pullCalendarEvents();
}

// Menyambungkan Google Calendar melalui OAuth Web atau plugin native Android.
async function connect(){
  requirePremiumCalendar();
  if(!window.Capacitor?.isNativePlatform()){
    await AccountManager.connectCalendar();
    return;
  }
  const accessToken=await AccountManager.connectCalendar();
  if(typeof accessToken!=='string'||!accessToken.trim())throw new Error('Google Calendar tidak mengembalikan access token.');
  saveCalendarToken(accessToken);
  await AccountManager.setCalendarSyncEnabled(true);
  await syncAllReminders();
  await pullCalendarEvents();
}

// Memutus sinkronisasi kalender tanpa mengakhiri sesi Supabase atau akun BTLB.
async function disconnect(){
  await AccountManager.setCalendarSyncEnabled(false);
  clearCalendarToken();
  window.sessionStorage.removeItem(CALENDAR_CONNECT_REQUEST_KEY);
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
  completeConnect,syncAllReminders,pullCalendarEvents,buildEventPayload:buildCalendarEventPayload
});

const CalendarProvider={
  configureProvider:configureCalendarProvider,
  connect(...args){requirePremiumCalendar();return calendarProvider.connect(...args)},
  disconnect(...args){return calendarProvider.disconnect(...args)},
  syncTaskReminder(...args){requirePremiumCalendar();return calendarProvider.syncTaskReminder(...args)},
  removeReminder(...args){requirePremiumCalendar();return calendarProvider.removeReminder(...args)},
  completeConnect(...args){requirePremiumCalendar();return calendarProvider.completeConnect(...args)},
  syncAllReminders(...args){requirePremiumCalendar();return calendarProvider.syncAllReminders(...args)},
  pullCalendarEvents(...args){requirePremiumCalendar();return (calendarProvider.pullCalendarEvents||pullCalendarEvents)(...args)},
  buildEventPayload:buildCalendarEventPayload
};
