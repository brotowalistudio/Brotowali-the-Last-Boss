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
  if(typeof S==='undefined'||S.account?.isPremium!==true)throw new Error('Google Calendar memerlukan akun Premium.');
}

// Membentuk payload API Google Calendar dari quest atau pengingat dengan batas waktu 30 menit.
function buildCalendarEventPayload(task){
  if(!task||typeof task!== 'object')throw new TypeError('Pengingat Google Calendar tidak valid.');
  const start=new Date(Number(task.reminderTime));
  if(!Number.isFinite(start.getTime()))throw new TypeError('Waktu pengingat Google Calendar tidak valid.');
  const end=new Date(start.getTime()+30*60*1000);
  return{
    summary:String(task.title||task.text||'Pengingat BTLB').slice(0,500),
    description:'Dibuat oleh BTLB — Brotowali The Last Boss.',
    start:{dateTime:start.toISOString()},
    end:{dateTime:end.toISOString()}
  };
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
  if(!task.reminderTime)return null;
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

// Menyinkronkan semua quest dan item yang memiliki pengingat aktif.
async function syncAllReminders(){
  requirePremiumCalendar();
  const tasks=[];
  (S.quests||[]).forEach(quest=>{
    if(quest.reminderTime)tasks.push(quest);
    (quest.items||[]).forEach(item=>{
      if(item.reminderTime)tasks.push(item);
    });
  });
  for(const task of tasks)await syncTaskReminder(task);
  render();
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
