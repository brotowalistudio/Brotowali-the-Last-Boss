// @tugas: Mesin notifikasi lokal/offline (Web Notification API saat tab terbuka, ekspor .ics, & Native Android LocalNotifications)
(function(global){
  let reminderIntervalId=0, channelReady=false, legacyChannelCleaned=false;
  const REMINDER_CHANNEL_ID='btlb-reminders-v2';
  const PREV_REMINDER_CHANNEL_ID='btlb-reminders';
  const REMINDER_SOUND='panci_jatuh.wav';

  // Menghasilkan ID numerik 31-bit positif deterministik (1..2147483647) dengan hash FNV-1a 32-bit.
  function notifIdFor(key){
    const str=String(key||'');
    let h=2166136261>>>0;
    for(let i=0;i<str.length;i++){
      h^=str.charCodeAt(i);
      h=Math.imul(h,16777619)>>>0;
    }
    return (h&0x7fffffff)||1;
  }

  // Alias kompatibilitas untuk menghasilkan ID numerik 31-bit deterministik dari ID string.
  function notifNumericId(id){
    return notifIdFor(id);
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

  // Membentuk payload notifikasi native Android dengan channel dan suara pengingat terpusat.
  function buildNativeNotification(id,title,body,schedule){
    return{id,title,body,channelId:REMINDER_CHANNEL_ID,sound:REMINDER_SOUND,schedule};
  }

  // Membuat channel notifikasi Android berprioritas tinggi agar pengingat tampil sebagai banner dan berbunyi.
  async function ensureReminderChannel(){
    if(channelReady)return true;
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(!ln||typeof ln.createChannel!=='function')return false;
    try{
      await ln.createChannel({
        id:REMINDER_CHANNEL_ID,
        name:notifTx('rem_ch_name','BTLB Reminders'),
        description:notifTx('rem_ch_desc','Event, Monster, and Quest deadline reminders'),
        importance:4,
        visibility:1,
        sound:REMINDER_SOUND,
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

  // Mengirimkan notifikasi uji coba langsung di perangkat untuk memverifikasi izin dan tampilan banner.
  async function sendTestNotification(){
    const isNative=typeof window!=='undefined'&&window.Capacitor?.isNativePlatform?.();
    if(isNative){
      const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
      if(!ln||typeof ln.schedule!=='function')return false;
      const perm=await requestReminderPermission();
      if(perm!=='granted')return false;
      await ensureReminderChannel();
      await ln.schedule({notifications:[buildNativeNotification(
        notifNumericId('btlb-test'),
        'BTLB',
        typeof tx==='function'?tx('acc_push_test_body'):'Notifikasi aktif.',
        {at:new Date(Date.now()+1000)}
      )]});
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

  // Menjadwalkan notifikasi sistem untuk Event, Monster terjadwal, atau Quest bertenggat.
  async function scheduleItemReminder(item){
    if(!item||!item.id)return false;
    await cancelItemReminder(item.id);
    const info=computeReminderTrigger(item);
    if(!info||info.fireAtMs<=Date.now())return false;
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(ln&&typeof ln.schedule==='function'){
      try{
        await ensureReminderChannel();
        await ln.schedule({
          notifications:[buildNativeNotification(
            notifNumericId(item.id),
            info.title,
            info.body,
            {at:new Date(info.fireAtMs),allowWhileIdle:true}
          )]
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

  // Menyelaraskan alarm native Android dalam rolling window 14 hari (maks 50 alarm terdekat).
  async function reconcileReminders(nowMs=Date.now()){
    if(typeof S==='undefined'||!S)return{scheduled:0,cancelled:0};
    const ln=typeof getLocalNotificationsPlugin==='function'?getLocalNotificationsPlugin():null;
    if(!ln)return{scheduled:0,cancelled:0};
    const maxAt=nowMs+14*86400000;
    const pool=[...(Array.isArray(S.events)?S.events:[]),...(Array.isArray(S.quests)?S.quests:[])];
    const targets=[];
    for(const item of pool){
      if(!item||!item.id)continue;
      const info=computeReminderTrigger(item);
      if(!info||!Number.isFinite(info.fireAtMs))continue;
      if(info.fireAtMs>nowMs&&info.fireAtMs<=maxAt){
        targets.push({id:notifIdFor(item.id),item,info});
      }
    }
    targets.sort((a,b)=>a.info.fireAtMs-b.info.fireAtMs);
    const capped=targets.slice(0,50);
    const targetMap=new Map();
    for(const t of capped)targetMap.set(t.id,t);

    const pendingMap=new Map();
    let pendingOk=false;
    if(typeof ln.getPending==='function'){
      try{
        const res=await ln.getPending();
        const list=Array.isArray(res?.notifications)?res.notifications:[];
        for(const n of list){
          const pid=Number(n&&n.id);
          if(!Number.isFinite(pid))continue;
          const rawAt=n?.schedule?.at;
          const atMs=rawAt instanceof Date?rawAt.getTime():(rawAt?new Date(rawAt).getTime():NaN);
          pendingMap.set(pid,{atMs:Number.isFinite(atMs)?atMs:NaN,sound:typeof n?.sound==='string'?n.sound:''});
        }
        pendingOk=true;
      }catch(_){}
    }

    let cancelled=0;
    if(pendingOk&&typeof ln.cancel==='function'){
      const stale=[];
      for(const pid of pendingMap.keys()){
        if(!targetMap.has(pid))stale.push({id:pid});
      }
      if(stale.length){
        try{await ln.cancel({notifications:stale});cancelled=stale.length}catch(_){}
      }
    }

    const toSchedule=[];
    for(const t of capped){
      if(pendingOk&&pendingMap.has(t.id)){
        const prev=pendingMap.get(t.id);
        if(Number.isFinite(prev.atMs)&&Math.abs(prev.atMs-t.info.fireAtMs)<=1000&&prev.sound===REMINDER_SOUND)continue;
      }
      toSchedule.push(buildNativeNotification(
        t.id,
        t.info.title,
        t.info.body,
        {at:new Date(t.info.fireAtMs),allowWhileIdle:true}
      ));
    }

    let scheduled=0;
    let scheduleFailed=false;
    if(toSchedule.length&&typeof ln.schedule==='function'){
      try{
        await ensureReminderChannel();
        await ln.schedule({notifications:toSchedule});
        scheduled=toSchedule.length;
      }catch(_){scheduleFailed=true}
    }
    if(pendingOk&&!legacyChannelCleaned&&!scheduleFailed&&typeof ln.deleteChannel==='function'){
      try{await ln.deleteChannel({id:PREV_REMINDER_CHANNEL_ID})}catch(_){}finally{legacyChannelCleaned=true}
    }
    return{scheduled,cancelled};
  }

  // Meng-escape teks sesuai aturan RFC 5545 untuk field .ics.
  function icsEscape(v){
    return String(v||'')
      .replace(/\\/g,'\\\\')
      .replace(/;/g,'\\;')
      .replace(/,/g,'\\,')
      .replace(/\r?\n/g,'\\n');
  }

  // Memformat angka 2 digit dengan leading zero.
  function icsPad2(n){return String(n).padStart(2,'0')}

  // Memformat tanggal lokal ke YYYYMMDD.
  function icsDateStr(d){
    return `${d.getFullYear()}${icsPad2(d.getMonth()+1)}${icsPad2(d.getDate())}`;
  }

  // Memformat tanggal/waktu lokal ke YYYYMMDDTHHMMSS.
  function icsLocalDateTimeStr(d){
    return `${icsDateStr(d)}T${icsPad2(d.getHours())}${icsPad2(d.getMinutes())}${icsPad2(d.getSeconds())}`;
  }

  // Memformat timestamp UTC ke YYYYMMDDTHHMMSSZ.
  function icsUtcStamp(d){
    return `${d.getUTCFullYear()}${icsPad2(d.getUTCMonth()+1)}${icsPad2(d.getUTCDate())}T${icsPad2(d.getUTCHours())}${icsPad2(d.getUTCMinutes())}${icsPad2(d.getUTCSeconds())}Z`;
  }

  // Membangun isi file .ics RFC 5545 client-side dari Event, Monster terjadwal, atau Quest bertenggat.
  function buildIcs(item){
    if(!item||typeof item!=='object')return'';
    const uid=`${String(item.id||notifIdFor(item.title||'btlb'))}@btlb.app`;
    const now=new Date();
    const rawDate=item.date||item.scheduledDate||(item.deadline?String(item.deadline).slice(0,10):'');
    let dateStr=rawDate&&/^\d{4}-\d{2}-\d{2}$/.test(rawDate)?rawDate:'';
    if(!dateStr){
      dateStr=`${now.getFullYear()}-${icsPad2(now.getMonth()+1)}-${icsPad2(now.getDate())}`;
    }
    const rawTime=item.allDay?'':(item.startTime||item.scheduledTime||(item.deadline&&String(item.deadline).length>10?String(item.deadline).slice(11,16):''));
    const allDay=Boolean(item.allDay)||!rawTime||!/^\d{2}:\d{2}$/.test(rawTime);
    const [yr,mo,dy]=dateStr.split('-').map(Number);

    let dtStartLine='', dtEndLine='';
    if(allDay){
      const s=new Date(yr,mo-1,dy);
      const e=new Date(yr,mo-1,dy+1);
      dtStartLine=`DTSTART;VALUE=DATE:${icsDateStr(s)}`;
      dtEndLine=`DTEND;VALUE=DATE:${icsDateStr(e)}`;
    }else{
      const [hh,mm]=rawTime.split(':').map(Number);
      const s=new Date(yr,mo-1,dy,hh||0,mm||0,0);
      const durMin=Math.max(1,Number(item.duration||item.estMin||item.minutes)||30);
      const e=new Date(s.getTime()+durMin*60000);
      dtStartLine=`DTSTART:${icsLocalDateTimeStr(s)}`;
      dtEndLine=`DTEND:${icsLocalDateTimeStr(e)}`;
    }

    const summary=icsEscape(item.title||'BTLB');
    const desc=icsEscape(item.desc||item.note||item.notes||'');
    return[
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BTLB//Productivity//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${icsEscape(uid)}`,
      `DTSTAMP:${icsUtcStamp(now)}`,
      dtStartLine,
      dtEndLine,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ].join('\r\n');
  }

  // Mengunduh item sebagai file .ics dan membersihkan object URL setelahnya.
  function downloadIcs(item){
    try{
      const ics=buildIcs(item);
      if(!ics||typeof Blob==='undefined'||typeof URL==='undefined'||typeof document==='undefined')return false;
      const safeName=String(item?.title||'btlb-event').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'btlb-event';
      const blob=new Blob([ics],{type:'text/calendar;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;
      a.download=`${safeName}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(()=>{try{URL.revokeObjectURL(url)}catch(_){}},1000);
      return true;
    }catch(_){return false}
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
    setTimeout(()=>{runCheck();reconcileReminders().catch(()=>{})},1200);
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

  global.notifIdFor=notifIdFor;
  global.notifNumericId=notifNumericId;
  global.ensureReminderChannel=ensureReminderChannel;
  global.computeReminderTrigger=computeReminderTrigger;
  global.requestReminderPermission=requestReminderPermission;
  global.scheduleItemReminder=scheduleItemReminder;
  global.cancelItemReminder=cancelItemReminder;
  global.reconcileReminders=reconcileReminders;
  global.checkDueReminders=checkDueReminders;
  global.buildIcs=buildIcs;
  global.downloadIcs=downloadIcs;
  global.showWebNotification=showWebNotification;
  global.sendTestNotification=sendTestNotification;
})(window);
