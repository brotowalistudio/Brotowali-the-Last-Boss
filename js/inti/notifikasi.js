// @tugas: Mesin notifikasi multi-lapis (Native Android LocalNotifications, Web Notification API, & pengingat dalam aplikasi) khusus Premium
(function(global){
  let reminderIntervalId=0;

  // Menghasilkan ID numerik 31-bit deterministik dari ID string untuk plugin LocalNotifications native.
  function notifNumericId(id){
    const str=String(id||'');
    let h=0;
    for(let i=0;i<str.length;i++)h=((h<<5)-h+str.charCodeAt(i))|0;
    return Math.abs(h)||1;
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
        return{
          targetAtMs:baseMs,
          fireAtMs:baseMs-offset,
          title:String(item.title||'Monster'),
          body:item.scheduledTime?`${item.scheduledDate} · ${item.scheduledTime}`:item.scheduledDate
        };
      }
      if(item.deadline){
        const dl=String(item.deadline).trim();
        const baseMs=dl.length>10
          ?parseLocalDateTimeMs(dl.slice(0,10),dl.slice(11,16))
          :parseLocalDateTimeMs(dl,'09:00');
        if(!Number.isFinite(baseMs))return null;
        const remMin=item.reminderMinutes!==null&&item.reminderMinutes!==undefined&&item.reminderMinutes!==''?Math.max(0,Number(item.reminderMinutes)||0):0;
        return{
          targetAtMs:baseMs,
          fireAtMs:baseMs-remMin*60000,
          title:String(item.title||'Quest'),
          body:dl
        };
      }
      return null;
    }
    if(item.date){
      if(item.reminderMinutes===null||item.reminderMinutes===undefined||item.reminderMinutes==='')return null;
      const timeStr=item.allDay?'09:00':(item.startTime||'09:00');
      const baseMs=parseLocalDateTimeMs(item.date,timeStr);
      if(!Number.isFinite(baseMs))return null;
      const offset=Math.max(0,Number(item.reminderMinutes)||0)*60000;
      return{
        targetAtMs:baseMs,
        fireAtMs:baseMs-offset,
        title:String(item.title||'Acara'),
        body:item.allDay?item.date:`${item.date} · ${timeStr}`
      };
    }
    return null;
  }

  // Meminta izin notifikasi native Android (LocalNotifications) atau fallback ke Web Notification API.
  async function requestReminderPermission(){
    if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return 'denied';
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(ln&&typeof ln.requestPermissions==='function'){
      try{
        const res=await ln.requestPermissions();
        return res?.display==='granted'?'granted':'denied';
      }catch(_){return 'denied'}
    }
    if(typeof Notification==='undefined')return 'denied';
    if(Notification.permission==='granted')return 'granted';
    if(Notification.permission!=='denied'&&typeof Notification.requestPermission==='function'){
      try{return await Notification.requestPermission()}catch(_){return 'denied'}
    }
    return Notification.permission||'denied';
  }

  // Menjadwalkan notifikasi sistem untuk Acara, Monster terjadwal, atau Quest bertenggat (hanya Premium).
  async function scheduleItemReminder(item){
    if(typeof isCalendarPremium!=='function'||!isCalendarPremium())return false;
    if(!item||!item.id)return false;
    await cancelItemReminder(item.id);
    const info=computeReminderTrigger(item);
    if(!info||info.fireAtMs<=Date.now())return false;
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(ln&&typeof ln.schedule==='function'){
      try{
        await ln.schedule({
          notifications:[{
            id:notifNumericId(item.id),
            title:info.title,
            body:info.body,
            schedule:{at:new Date(info.fireAtMs)}
          }]
        });
      }catch(_){}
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
      if(Number(item.notifiedAt)>0)return;
      if(nowMs<info.fireAtMs)return;
      item.notifiedAt=nowMs;
      triggered++;
      const msg=typeof tx==='function'?tx('rem_fire',info.title,info.body):`${info.title} (${info.body})`;
      if(typeof toast==='function')toast(msg);
      if(typeof Notification!=='undefined'&&Notification.permission==='granted'){
        try{new Notification(info.title,{body:info.body})}catch(_){}
      }
    };
    (S.events||[]).forEach(process);
    (S.quests||[]).forEach(process);
    if(triggered>0&&typeof save==='function')save();
    return triggered;
  }

  // Memulai interval pengecekan pengingat tiap 30 detik dan saat tab kembali aktif.
  function initReminderLoop(){
    if(reminderIntervalId)return;
    reminderIntervalId=setInterval(()=>{
      if(typeof storageReady!=='undefined'&&storageReady&&typeof appOutdated!=='undefined'&&!appOutdated){
        checkDueReminders();
      }
    },30000);
    if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
      document.addEventListener('visibilitychange',()=>{
        if(!document.hidden&&typeof storageReady!=='undefined'&&storageReady&&typeof appOutdated!=='undefined'&&!appOutdated){
          checkDueReminders();
        }
      });
    }
  }

  initReminderLoop();

  global.notifNumericId=notifNumericId;
  global.computeReminderTrigger=computeReminderTrigger;
  global.requestReminderPermission=requestReminderPermission;
  global.scheduleItemReminder=scheduleItemReminder;
  global.cancelItemReminder=cancelItemReminder;
  global.checkDueReminders=checkDueReminders;
})(window);
