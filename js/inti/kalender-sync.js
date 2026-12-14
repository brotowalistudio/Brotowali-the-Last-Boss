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
    if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu acara Google Calendar tidak valid.');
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

// Mengambil token akses Google yang disimpan sementara untuk sesi kalender aktif.
function getCalendarAccessToken(){
  const token=window.sessionStorage.getItem(CALENDAR_TOKEN_KEY);
  if(!token)throw new Error('Hubungkan ulang Google Calendar untuk memperbarui izin akses.');
  return token;
}

// Menangani respons API tanpa mengakhiri sesi login BTLB ketika token Google kedaluwarsa.
async function calendarResponse(response){
  if(response.status===401){
    S.account.gcalConnected=false;
    S.account.calendarSyncEnabled=false;
    save();render();
    toast(tx('acc_calendar_reconnect'));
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

// Mengirim operasi event Google Calendar menggunakan token akses Google yang aktif.
async function requestCalendarEvent(method,eventId,payload){
  const token=getCalendarAccessToken();
  const url=eventId?`${CALENDAR_API}/${encodeURIComponent(eventId)}`:CALENDAR_API;
  const response=await fetch(url,{
    method,
    headers:{
      Authorization:`Bearer ${token}`,
      'Content-Type':'application/json'
    },
    body:payload?JSON.stringify(payload):undefined
  });
  return calendarResponse(response);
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
  if(typeof render==='function')render();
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

// Menyelesaikan koneksi Web setelah redirect OAuth dan menyimpan status Premium.
async function completeConnect(){
  requirePremiumCalendar();
  if(!window.sessionStorage.getItem(CALENDAR_TOKEN_KEY))throw new Error('Token Google Calendar tidak ditemukan setelah login.');
  await AccountManager.setCalendarSyncEnabled(true);
  window.sessionStorage.removeItem(CALENDAR_CONNECT_REQUEST_KEY);
  await syncAllReminders();
}

// Menyambungkan Google Calendar melalui OAuth Web atau plugin native Android.
async function connect(){
  requirePremiumCalendar();
  if(!window.Capacitor?.isNativePlatform()){
    await AccountManager.connectCalendar();
    return;
  }
  const plugin=window.Capacitor?.Plugins?.SocialLogin;
  if(!plugin||typeof plugin.initialize!=='function'||typeof plugin.login!=='function'){
    throw new Error('Plugin Google Sign-In native belum tersedia.');
  }
  await plugin.initialize({
    google:{
      webClientId:GOOGLE_WEB_CLIENT_ID,
      skipAuthOnlyAuthorizationAfterSignIn:true
    }
  });
  const login=await plugin.login({provider:'google',options:{scopes:[CALENDAR_SCOPE]}});
  const accessToken=login?.result?.accessToken?.token||login?.result?.accessToken;
  if(typeof accessToken!=='string'||!accessToken.trim())throw new Error('Google Calendar tidak mengembalikan access token.');
  window.sessionStorage.setItem(CALENDAR_TOKEN_KEY,accessToken);
  await AccountManager.setCalendarSyncEnabled(true);
  await syncAllReminders();
}

// Memutus sinkronisasi kalender tanpa mengakhiri sesi Supabase atau akun BTLB.
async function disconnect(){
  await AccountManager.setCalendarSyncEnabled(false);
  window.sessionStorage.removeItem(CALENDAR_TOKEN_KEY);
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
  completeConnect,syncAllReminders,buildEventPayload:buildCalendarEventPayload
});

const CalendarProvider={
  configureProvider:configureCalendarProvider,
  connect(...args){requirePremiumCalendar();return calendarProvider.connect(...args)},
  disconnect(...args){return calendarProvider.disconnect(...args)},
  syncTaskReminder(...args){requirePremiumCalendar();return calendarProvider.syncTaskReminder(...args)},
  removeReminder(...args){requirePremiumCalendar();return calendarProvider.removeReminder(...args)},
  completeConnect(...args){requirePremiumCalendar();return calendarProvider.completeConnect(...args)},
  syncAllReminders(...args){requirePremiumCalendar();return calendarProvider.syncAllReminders(...args)},
  buildEventPayload:buildCalendarEventPayload
};
