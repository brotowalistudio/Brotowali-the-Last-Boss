// @tugas: Mesin notifikasi multi-lapis (Native Android LocalNotifications, Web Notification API, & pengingat dalam aplikasi) khusus Premium
(function(global){
  let reminderIntervalId=0, channelReady=false;

  // Menghasilkan ID numerik 31-bit positif deterministik (1..2147483647) dari ID string untuk plugin LocalNotifications native.
  function notifNumericId(id){
    const str=String(id||'');
    let h=0;
    for(let i=0;i<str.length;i++)h=((h<<5)-h+str.charCodeAt(i))|0;
    return (h&0x7fffffff)||1;
  }

  // Mengambil terjemahan aman: tx(key,...args) bila tersedia dan bukan key mentah, selain itu fallback.
  function notifTx(key,fallback,...args){
    if(typeof tx==='function'){
      try{
        const v=tx(key,...args);
        if(typeof v==='string'&&v!==key)return v;
      }catch(_){}
    }
    return fallback;
  }

  // Memformat tanggal YYYY-MM-DD (opsional jam HH:mm) menjadi label ringkas seperti "20 Des · 09:00".
  function formatReminderWhen(dateStr,timeStr){
    const raw=String(dateStr||'').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;
    const[y,m,d]=raw.split('-').map(Number);
    const dt=new Date(y,m-1,d);
    if(!Number.isFinite(dt.getTime())||dt.getFullYear()!==y||dt.getMonth()!==m-1||dt.getDate()!==d)return raw;
    let label=raw;
    try{
      const locale=typeof loc==='function'?loc():'id-ID';
      label=new Intl.DateTimeFormat(locale,{day:'numeric',month:'short'}).format(dt);
    }catch(_){}
    const t=typeof timeStr==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr)?timeStr:'';
    return t?`${label} · ${t}`:label;
  }

  // Membuat channel notifikasi Android berprioritas tinggi agar pengingat tampil sebagai banner dan berbunyi.
  async function ensureReminderChannel(){
    if(channelReady)return true;
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(!ln||typeof ln.createChannel!=='function')return false;
    try{
      await ln.createChannel({
        id:'btlb-reminders',
        name:notifTx('rem_ch_name','BTLB Reminders'),
        description:notifTx('rem_ch_desc','Event, Monster, and Quest deadline reminders'),
        importance:4,
        visibility:1,
        sound:'default',
        vibration:true
      });
      channelReady=true;
      return true;
    }catch(_){return false}
  }

  // Mengubah tanggal 'YYYY-MM-DD' dan jam 'HH:mm' lokal menjadi timestamp milidetik.
  function parseLocalDateTimeMs(dateStr,timeStr){
    if(typeof dateStr!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))return NaN;
    const[y,m,d]=dateStr.split('-').map(Number);
    let hh=9,mm=0;
    if(typeof timeStr==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr)){
      [hh,mm]=timeStr.split(':').map(Number);
    }
    return new Date(y,m-1,d,hh,mm,0,0).getTime();
  }

  // Menghitung waktu pemicu pengingat (fireAtMs) serta judul dan isi notifikasi untuk Acara, Monster terjadwal, atau Tenggat Quest.
  function computeReminderTrigger(item){
    if(!item||typeof item!=='object')return null;
    if(item.type==='daily')return null;
    if(item.type){
      if(item.status==='selesai'||item.done===true)return null;
      if(item.type==='monster'&&item.scheduledDate){
        if(item.reminderMinutes===null||item.reminderMinutes===undefined||item.reminderMinutes==='')return null;
        const baseMs=parseLocalDateTimeMs(item.scheduledDate,item.scheduledTime||'09:00');
        if(!Number.isFinite(baseMs))return null;
        const offset=Math.max(0,Number(item.reminderMinutes)||0)*60000;
        const when=formatReminderWhen(item.scheduledDate,item.scheduledTime||'');
        return{
          targetAtMs:baseMs,
          fireAtMs:baseMs-offset,
          title:String(item.title||'Monster'),
          when,
          body:notifTx('rem_notif_body',`${when} — it's time.`,when)
        };
      }
      if(item.deadline){
        const dl=String(item.deadline).trim();
        const hasTime=dl.length>10;
        const when=formatReminderWhen(hasTime?dl.slice(0,10):dl,hasTime?dl.slice(11,16):'');
        const baseMs=hasTime
          ?parseLocalDateTimeMs(dl.slice(0,10),dl.slice(11,16))
          :parseLocalDateTimeMs(dl,'09:00');
        if(!Number.isFinite(baseMs))return null;
        const remMin=item.reminderMinutes!==null&&item.reminderMinutes!==undefined&&item.reminderMinutes!==''?Math.max(0,Number(item.reminderMinutes)||0):0;
        return{
          targetAtMs:baseMs,
          fireAtMs:baseMs-remMin*60000,
          title:String(item.title||'Quest'),
          when,
          body:notifTx('rem_notif_body',`${when} — it's time.`,when)
        };
      }
      return null;
    }
    if(item.date){
      if(item.reminderMinutes===null||item.reminderMinutes===undefined||item.reminderMinutes==='')return null;
      const isRec=Boolean(item.recurrence&&item.recurrence.freq&&item.recurrence.freq!=='none');
      const targetDate=(isRec&&typeof nextEventOccurrence==='function')?nextEventOccurrence(item,today()):item.date;
      if(!targetDate)return null;
      const timeStr=item.allDay?'09:00':(item.startTime||'09:00');
      const baseMs=parseLocalDateTimeMs(targetDate,timeStr);
      if(!Number.isFinite(baseMs))return null;
      const offset=Math.max(0,Number(item.reminderMinutes)||0)*60000;
      const when=formatReminderWhen(targetDate,item.allDay?'':timeStr);
      return{
        targetAtMs:baseMs,
        fireAtMs:baseMs-offset,
        title:String(item.title||'Event'),
        when,
        body:notifTx('rem_notif_body',`${when} — it's time.`,when)
      };
    }
    return null;
  }

  // Meminta izin notifikasi native Android (LocalNotifications) atau fallback ke Web Notification API.
  async function requestReminderPermission(){
    if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return 'denied';
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(ln){
      try{
        if(typeof ln.checkPermissions==='function'){
          const cur=await ln.checkPermissions();
          if(cur?.display==='granted')return 'granted';
        }
        if(typeof ln.requestPermissions==='function'){
          const res=await ln.requestPermissions();
          return res?.display==='granted'?'granted':'denied';
        }
      }catch(_){return 'denied'}
      return 'denied';
    }
    if(typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.())return 'denied';
    if(typeof Notification==='undefined')return 'denied';
    if(Notification.permission==='granted')return 'granted';
    if(Notification.permission!=='denied'&&typeof Notification.requestPermission==='function'){
      try{return await Notification.requestPermission()}catch(_){return 'denied'}
    }
    return Notification.permission||'denied';
  }

  // Menampilkan notifikasi web melalui Service Worker registration dengan fallback Notification API.
  async function showWebNotification(title,body,tag){
    const isNative=typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.();
    if(isNative||typeof Notification==='undefined'||Notification.permission!=='granted')return false;
    const opts={
      body:String(body||''),
      icon:'./assets/icon-192.png',
      badge:'./assets/icon-192.png',
      tag:String(tag||'btlb-reminder'),
      renotify:true,
      data:{url:'./'}
    };
    if(typeof navigator!=='undefined'&&navigator.serviceWorker){
      try{
        const reg=await navigator.serviceWorker.ready;
        if(reg&&typeof reg.showNotification==='function'){
          await reg.showNotification(String(title||'BTLB'),opts);
          return true;
        }
      }catch(_){}
    }
    try{new Notification(String(title||'BTLB'),{body:opts.body,icon:opts.icon,tag:opts.tag});return true}catch(_){return false}
  }

  // Mengonversi VAPID public key Base64URL menjadi Uint8Array untuk PushManager.subscribe.
  function urlBase64ToUint8Array(base64String){
    if(typeof base64String!=='string')return new Uint8Array(0);
    const cleaned=base64String.trim();
    if(!cleaned||!/^[A-Za-z0-9\-_]+$/.test(cleaned))return new Uint8Array(0);
    try{
      const padding='='.repeat((4-(cleaned.length%4))%4);
      const base64=(cleaned+padding).replace(/-/g,'+').replace(/_/g,'/');
      const raw=atob(base64);
      const out=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
      return out;
    }catch(_){return new Uint8Array(0)}
  }

  // Mengonversi ArrayBuffer key langganan Push menjadi string Base64URL.
  function arrayBufferToBase64Url(buf){
    if(!buf)return '';
    const bytes=new Uint8Array(buf);
    let bin='';
    for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }

  // Meminta izin notifikasi web, mendaftarkan langganan PushManager, dan menyimpannya ke Supabase.
  async function ensureWebPushSubscription(){
    const isNative=typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.();
    if(isNative)return{ok:false,reason:'native'};
    if(typeof Notification==='undefined'||typeof navigator==='undefined'||!navigator.serviceWorker||typeof PushManager==='undefined'){
      return{ok:false,reason:'unsupported'};
    }
    let perm=Notification.permission;
    if(perm!=='granted'&&typeof Notification.requestPermission==='function'){
      try{perm=await Notification.requestPermission()}catch(_){perm='denied'}
    }
    if(perm!=='granted')return{ok:false,reason:'denied'};
    const vapidKey=typeof WEB_PUSH_VAPID_PUBLIC_KEY==='string'?WEB_PUSH_VAPID_PUBLIC_KEY.trim():'';
    if(!vapidKey||vapidKey.startsWith('REPLACE_')){
      return{ok:false,reason:'missing_vapid'};
    }
    const appKey=urlBase64ToUint8Array(vapidKey);
    if(!appKey.length)return{ok:false,reason:'invalid_vapid'};
    const reg=await navigator.serviceWorker.ready;
    if(!reg||!reg.pushManager)return{ok:false,reason:'unsupported'};
    let sub=await reg.pushManager.getSubscription();
    if(!sub){
      sub=await reg.pushManager.subscribe({
        userVisibleOnly:true,
        applicationServerKey:appKey
      });
    }
    const p256dh=arrayBufferToBase64Url(sub.getKey?.('p256dh'));
    const auth=arrayBufferToBase64Url(sub.getKey?.('auth'));
    const uid=typeof S!=='undefined'?S?.account?.uid:null;
    if(uid&&typeof BTLBWebPushSync!=='undefined'&&typeof BTLBWebPushSync.saveSubscription==='function'){
      await BTLBWebPushSync.saveSubscription(uid,{endpoint:sub.endpoint,p256dh,auth});
    }
    return{ok:true,subscription:sub};
  }

  // Mengirimkan notifikasi uji coba langsung di perangkat untuk memverifikasi izin dan tampilan banner.
  async function sendTestNotification(){
    const isNative=typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.();
    if(isNative){
      const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
      if(!ln||typeof ln.schedule!=='function')return false;
      const perm=await requestReminderPermission();
      if(perm!=='granted')return false;
      await ensureReminderChannel();
      await ln.schedule({notifications:[{
        id:notifNumericId('btlb-test'),
        title:'BTLB',
        body:typeof tx==='function'?tx('acc_push_test_body'):'Notifikasi aktif.',
        channelId:'btlb-reminders',
        schedule:{at:new Date(Date.now()+1000)}
      }]});
      return true;
    }
    if(typeof Notification==='undefined')return false;
    let perm=Notification.permission;
    if(perm!=='granted'&&typeof Notification.requestPermission==='function'){
      try{perm=await Notification.requestPermission()}catch(_){perm='denied'}
    }
    if(perm!=='granted')return false;
    return showWebNotification('BTLB',typeof tx==='function'?tx('acc_push_test_body'):'Notifikasi aktif.','btlb-test');
  }

  // Menjadwalkan notifikasi sistem untuk Event, Monster terjadwal, atau Quest bertenggat (hanya Premium).
  async function scheduleItemReminder(item){
    if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return false;
    if(!item||!item.id)return false;
    await cancelItemReminder(item.id);
    const info=computeReminderTrigger(item);
    if(!info||info.fireAtMs<=Date.now())return false;
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(ln&&typeof ln.schedule==='function'){
      try{
        await ensureReminderChannel();
        await ln.schedule({
          notifications:[{
            id:notifNumericId(item.id),
            title:info.title,
            body:info.body,
            channelId:'btlb-reminders',
            schedule:{at:new Date(info.fireAtMs),allowWhileIdle:true}
          }]
        });
      }catch(_){}
    }
    const uid=typeof S!=='undefined'?S?.account?.uid:null;
    if(uid&&typeof BTLBWebPushSync!=='undefined'&&typeof BTLBWebPushSync.upsertReminder==='function'){
      BTLBWebPushSync.upsertReminder(uid,{
        item_id:String(item.id),
        title:info.title,
        body:info.body,
        fire_at:new Date(info.fireAtMs).toISOString(),
        sent:false
      }).catch(err=>console.warn('BTLB web push reminder sync failed',err));
    }
    return true;
  }

  // Membatalkan notifikasi sistem berdasarkan ID item.
  async function cancelItemReminder(id){
    if(!id)return false;
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(ln&&typeof ln.cancel==='function'){
      try{
        await ln.cancel({notifications:[{id:notifNumericId(id)}]});
      }catch(_){}
    }
    const uid=typeof S!=='undefined'?S?.account?.uid:null;
    if(uid&&typeof isCalendarPremium==='function'&&isCalendarPremium()&&
      typeof BTLBWebPushSync!=='undefined'&&typeof BTLBWebPushSync.deleteReminder==='function'){
      BTLBWebPushSync.deleteReminder(uid,String(id)).catch(err=>console.warn('BTLB web push reminder delete failed',err));
    }
    return true;
  }

  // Memeriksa pengingat yang telah jatuh tempo dan memicu notifikasi OS + toast dalam aplikasi tanpa duplikasi.
  function checkDueReminders(nowMs=Date.now()){
    if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return 0;
    if(typeof S==='undefined'||!S)return 0;
    let triggered=0;
    const process=item=>{
      const info=computeReminderTrigger(item);
      if(!info)return;
      const isRecEvent=!item.type&&Boolean(item.recurrence&&item.recurrence.freq&&item.recurrence.freq!=='none');
      const alreadyNotified=isRecEvent?(Number(item.notifiedAt)>=info.fireAtMs):(Number(item.notifiedAt)>0);
      if(alreadyNotified)return;
      if(nowMs<info.fireAtMs)return;
      if(nowMs-info.fireAtMs>12*60*60*1000){
        item.notifiedAt=nowMs;
        return;
      }
      item.notifiedAt=nowMs;
      triggered++;
      const msg=typeof tx==='function'?tx('rem_fire',info.title,info.when||info.body):`${info.title} (${info.when||info.body})`;
      if(typeof toast==='function')toast(msg);
      showWebNotification(info.title,info.body,'btlb-rem-'+item.id);
    };
    (S.events||[]).forEach(process);
    (S.quests||[]).forEach(process);
    if(triggered>0&&typeof save==='function')save();
    return triggered;
  }

  // Memulai interval pengecekan pengingat tiap 30 detik, saat aplikasi aktif, dan membuat channel Android.
  function initReminderLoop(){
    if(reminderIntervalId)return;
    ensureReminderChannel();
    const runCheck=()=>{
      if(typeof storageReady!=='undefined'&&storageReady&&typeof appOutdated!=='undefined'&&!appOutdated){
        checkDueReminders();
      }
    };
    reminderIntervalId=setInterval(runCheck,30000);
    setTimeout(runCheck,1200);
    if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
      document.addEventListener('visibilitychange',()=>{
        if(!document.hidden)runCheck();
      });
    }
    if(typeof window!=='undefined'&&window.Capacitor?.Plugins?.App?.addListener){
      try{
        window.Capacitor.Plugins.App.addListener('appStateChange',({isActive})=>{
          if(isActive)runCheck();
        });
      }catch(_){}
    }
  }

  initReminderLoop();

  global.notifNumericId=notifNumericId;
  global.ensureReminderChannel=ensureReminderChannel;
  global.computeReminderTrigger=computeReminderTrigger;
  global.requestReminderPermission=requestReminderPermission;
  global.scheduleItemReminder=scheduleItemReminder;
  global.cancelItemReminder=cancelItemReminder;
  global.checkDueReminders=checkDueReminders;
  global.showWebNotification=showWebNotification;
  global.urlBase64ToUint8Array=urlBase64ToUint8Array;
  global.ensureWebPushSubscription=ensureWebPushSubscription;
  global.sendTestNotification=sendTestNotification;
})(window);
