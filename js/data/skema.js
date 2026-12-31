// @tugas: Definisi dan normalisasi struktur state aplikasi
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const TUTORIAL_KEYS=Object.freeze(['home','quest','perjalanan','shop','profil','pengaturan','labos','relik','coin','gm','monster','hierarchy','link','daily','notes','story','backup']);
// Membaca aturan default aplikasi dari Economy.RULES tanpa menulis ulang nilai ekonominya.
function defaultRules(){
  const RULES=(typeof Economy!=='undefined'&&Economy&&typeof Economy.RULES==='object'&&Economy.RULES)?Economy.RULES:{};
  const shop=RULES.shop&&typeof RULES.shop==='object'?RULES.shop:{};
  const daily=RULES.daily&&typeof RULES.daily==='object'?RULES.daily:{};
  const monster=RULES.monster&&typeof RULES.monster==='object'?RULES.monster:{};
  const bonus=RULES.bonus&&typeof RULES.bonus==='object'?RULES.bonus:{};
  const streak=RULES.streak&&typeof RULES.streak==='object'?RULES.streak:{};
  const inflation=RULES.inflation&&typeof RULES.inflation==='object'?RULES.inflation:{};
  const monsterMinutes=Array.isArray(monster.minutes)&&monster.minutes.length?[...monster.minutes]:[5,10,15,20,25,30,35,40,45,50,55,60,120];
  const monsterLegacyMinutes=[];
  const kursOptions=Array.isArray(shop.kursOptions)&&shop.kursOptions.length?[...shop.kursOptions]:[2,3,4,5];
  return{
    kursOptions,
    defaultKurs:Number.isFinite(shop.defaultKurs)?Math.round(shop.defaultKurs):3,
    minKurs:Math.min(...kursOptions),
    maxKurs:Math.max(...kursOptions),
    gmLockDays:Number.isFinite(shop.gmLockDays)?Math.round(shop.gmLockDays):LOCK_DAYS,
    maxShopMinutes:Number.isFinite(shop.maxMinutes)?Math.round(shop.maxMinutes):480,
    defaultShopMinutes:15,
    maxRelik:3,
    maxInflationPct:Number.isFinite(inflation.maxPct)?Math.round(inflation.maxPct):100,
    inflationStepPct:Number.isFinite(inflation.stepPct)?Math.round(inflation.stepPct):10,
    dailyPriorityCoin:Number.isFinite(daily.priorityCoin)?Math.round(daily.priorityCoin):20,
    dailyNonPriorityCoin:Number.isFinite(daily.nonPriorityCoin)?Math.round(daily.nonPriorityCoin):1,
    maxDailyPriority:Number.isFinite(daily.maxPriority)?Math.round(daily.maxPriority):5,
    streakMinLevel:Number.isFinite(streak.minLevel)?Math.round(streak.minLevel):1,
    monsterMinutes,
    monsterLegacyMinutes,
    monsterDefaultMinutes:monsterMinutes.includes(15)?15:(monsterMinutes[0]||15),
    monsterDifficulties:['easy','medium','hard'],
    itemMinutes:monsterMinutes,
    itemDefaultMinutes:monsterMinutes.includes(15)?15:(monsterMinutes[0]||15),
    maxMiniBonus:bonus.mini&&Number.isFinite(bonus.mini.max)?Math.round(bonus.mini.max):300,
    maxBosDividend:bonus.bos&&Number.isFinite(bonus.bos.max)?Math.round(bonus.bos.max):1500,
    questTypes:['bos','mini','elite','monster','daily'],
    bonusStatuses:['none','menunggu','cair','tidakBerlaku']
  };
}
// Mengembalikan item Shop bawaan sesuai bahasa aktif.
function defaultShopItems(lang){
  if(lang==='id')return[
    {id:'s1',name:'Istirahat 15 menit',minutes:15},
    {id:'s2',name:'Waktu hiburan 45 menit',minutes:45},
    {id:'s3',name:'Waktu luang bebas 1 jam',minutes:60}
  ];
  return[
    {id:'s1',name:'15-minute break',minutes:15},
    {id:'s2',name:'45-minute downtime',minutes:45},
    {id:'s3',name:'1-hour free time',minutes:60}
  ];
}
const DELETED_ITEM_BUCKETS=Object.freeze(['quests','events','notes','relik','chapters','shop']);
const DEF=(lang)=>{
  const R=defaultRules();
  const useLang=lang==='id'?'id':'en';
  return{
    v:SCHEMA_VERSION,
    startedAt:today(),
    lang:useLang,
    notes:[],
    coins:0,
    quests:[],
    events:[],
    relik:[],
    relikHistory:[],
    chapters:[],
    menunggu:[],
    ledger:[],
    coinLog:[],
    buyLog:[],
    lastDaily:'',
    dailyYesterday:null,
    dayLog:{},
    yearlyStats:{},
    recovery:{shortBreak:null,allowImportantEvents:false,updatedAt:0,restDays:{}},
    ownerUid:null,
    localUpdatedAt:null,
    gcalEvents:[],
    deletedGcalIds:[],
    deletedItems:{},
    account:{uid:null,email:null,displayName:null,avatarUrl:null,isPremium:false,premiumType:null,premiumPurchasedAt:null,premiumPaidUsd:null,premiumQuote:null,bestWeeklyWs:0,currentWeeklyWs:0,lastSyncAt:null,gcalConnected:false,gcalReconnectRequired:false,gcalEmail:null,calendarSyncEnabled:false,weeklyWsEvaluatedThrough:''},
    cosmetics:{equipped:{petSkin:'default',petHat:'none',petNeck:'none',petAura:'none',themeId:'default',profileFrame:'none'}},
    entitlementsCache:{ownedSkins:[],gcalSync:false,syncedAt:0},
    lastBackup:Date.now(),
    labos:null,
    labosArchive:[],
    profile:{name:'',bio:'',personality:[],characteristics:[],hobbies:[],learning:[],skills:[],photoIds:[],avatarMode:'google'},
    theme:{bg:'#F6F0EA',pri:'#3F7A5C',pack:'default'},
    prefs:{petMode:'full',petVariant:'light',petBelt:'default',petAcc:true,font:'default',langChosen:false,onbHide:false,seenTips:[],tutSeen:[]},
    pet:{proudUntil:0,focusUntil:0},
    rules:{perItem:20,changedAt:0}, // perItem tidak dipakai lagi (koin item = menit x pengali); dibiarkan agar cadangan lama tetap valid
    economy:{
      kursGM:R.defaultKurs,
      gmLockUntil:0,
      pendingGmConfig:null,
      firstUsedAt:0,
      currentInflationPct:0,
      lastMondayEval:'',
      lastRL:0,
      rlv:0,
      actDay:'',
      dailyBalanceHistory:[],
      escrowCoins:0,
      escrowLogs:[],
      streak:{last:'',n:0},
      maxSeen:'',
      hariAktif:0,
      siklusEval:0,
     pinId:'',
      pinGantiAt:'',
      saranBeruntun:0,
      migrasiV1Selesai:false
    },
    shop:defaultShopItems(useLang)
  };
};
const $=s=>document.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isTodayTs=t=>{if(!(typeof t==='number'&&Number.isFinite(t)&&t>0))return false;const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())===today()};
const fmt=t=>new Date(t).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function isO(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
function merge(d,s){ // deep merge aman: struktur bawaan (d) dilengkapi data tersimpan (s); tipe yang tidak cocok dibuang
  if(d===null)return s!==undefined?s:null;
  if(Array.isArray(d))return Array.isArray(s)?s:d;
  if(isO(d)){const o={...d};if(!isO(s))return o;
    for(const k of Object.keys(s)){if(k==='__proto__'||k==='constructor'||k==='prototype')continue;o[k]=k in d?merge(d[k],s[k]):s[k]}
    return o}
  return s!==undefined&&s!==null&&typeof s===typeof d?s:d}
const MINS=[5,10,15,20,25,30,35,40,45,50,55,60], clampN=(v,a,b)=>Math.min(b,Math.max(a,v)); // time-box baku (menit)
const LOG_MAX=2500, MAXN=999999999, PAGE=25, STORY_MAX=12000, BK_DAYS=14, RLV=3; // LOG_MAX = batas riwayat koin dan pembelian; MAXN = batas atas angka; PAGE = item per halaman; STORY_MAX = batas teks AI; BK_DAYS = jeda pengingat cadangan; RLV = versi rumus inflasi
// Menyelaraskan properti item quest mengikuti tipe quest dan aturan koin Daily otomatis (20/1) tanpa mengubah got item terbayar.
function normItems(q){ // properti item mengikuti tipe quest: Daily (coins, star, pri, sb, got) atau proyek (minutes, difficulty, paidDay); dipakai saat memuat data dan saat tipe quest diubah
  const R=defaultRules();
  q.items.forEach(i=>{
    if(q.type==='daily'){i.star=i.star===true;i.pri=i.paid&&i.pri===true;i.sb=i.paid&&i.sb===true;i.coins=(i.star||i.pri)?R.dailyPriorityCoin:R.dailyNonPriorityCoin;delete i.minutes;delete i.difficulty;delete i.paidDay;
      if(i.paid){const g=Math.round(Number(i.got));i.got=g>=1?Math.min(g,999):(i.pri?R.dailyPriorityCoin:R.dailyNonPriorityCoin)}else delete i.got} // got = koin yang benar-benar cair, dipakai pratinjau
    else{i.minutes=R.itemMinutes.includes(i.minutes)?i.minutes:R.itemDefaultMinutes;i.difficulty=['easy','medium','hard'].includes(i.difficulty)?i.difficulty:'easy';delete i.coins;delete i.star;delete i.pri;delete i.sb;delete i.got;
      if(!(i.paid&&typeof i.paidDay==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.paidDay)))delete i.paidDay}})}
function normQuest(t){ // saat tipe quest diubah: item mengikuti tipe baru, penanda yang tidak relevan dibuang
  normItems(t);
  if(t.type==='daily')t.isLocked=false;
  if(t.type!=='mini'){delete t.bonus;delete t.bonusState}
  if(t.type!=='bos')delete t.divPaid}

// Tabel tipe induk yang diizinkan untuk setiap tipe quest
const INDUK_BOLEH={
  bos:[],
  mini:['bos'],
  elite:['bos','mini'],
  monster:['bos','mini','elite'],
  daily:[]
};
// Tabel tipe induk ketat untuk pembuatan dan perubahan relasi baru (Boss -> Mini Boss -> Elite -> Monster)
const INDUK_BOLEH_KETAT={
  bos:[],
  mini:['bos'],
  elite:['mini'],
  monster:['elite'],
  daily:[]
};
// Daftar 10 label suasana hati yang valid untuk catatan bebas multi-pilih
const NOTE_MOODS=['tenang','bingung','lelah','tertekan','senang','sedih','marah','kosong','semangat','bosan'];
// Menormalisasi entri statistik tahunan satu tahun kalender agar aman dari data cadangan lama atau tidak valid.
function normYearStats(yr,raw){
  const s=v=>typeof v==='string'?v:'', sl=(v,n)=>s(v).slice(0,n), arr=a=>Array.isArray(a)?a:[], dk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  const src=isO(raw)?raw:{};
  const activeDays=Array.from(new Set(arr(src.activeDays).filter(d=>dk(d)&&d.startsWith(yr+'-')))).sort();
  const moodCounts={};
  if(isO(src.moodCounts)){
    for(const m of NOTE_MOODS){
      const c=Math.min(MAXN,Math.max(0,Math.round(Number(src.moodCounts[m]))));
      if(Number.isFinite(c)&&c>0)moodCounts[m]=c;
    }
  }
  const completedChapters=Array.from(new Set(arr(src.completedChapters).map(x=>sl(x,120).trim()).filter(Boolean))).slice(0,200);
  const completedBosses=Array.from(new Set(arr(src.completedBosses).map(x=>sl(x,120).trim()).filter(Boolean))).slice(0,500);
  const rewardMap=new Map();
  arr(src.favoriteRewards).filter(isO).forEach(x=>{
    const name=sl(x.name,80).trim();
    const count=Math.min(MAXN,Math.max(0,Math.round(Number(x.count))));
    if(!name||!Number.isFinite(count)||count<=0)return;
    const key=name.toLowerCase();
    const cur=rewardMap.get(key);
    if(cur)cur.count=Math.min(MAXN,cur.count+count);
    else rewardMap.set(key,{name,count});
  });
  const favoriteRewards=[...rewardMap.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,100);
  return{activeDays,moodCounts,completedChapters,completedBosses,favoriteRewards};
}
// Menormalisasi state mentah v1 atau v2 agar memenuhi skema terkini termasuk default sesi fokus Monster.
// Merapikan dan menormalisasi struktur state v2 (serta mereset pinId/pinGantiAt cadangan lama ke nilai kosong bawaan)
function fix(raw){
  const R=defaultRules(), base=DEF(), o=isO(raw)?{...base,...raw}:base;
  if(!isO(o.profile))o.profile=base.profile;
  if(!Array.isArray(o.gcalEvents))o.gcalEvents=[];
  o.ownerUid=typeof o.ownerUid==='string'&&o.ownerUid.trim()?o.ownerUid.trim().slice(0,200):null;
  o.localUpdatedAt=typeof o.localUpdatedAt==='number'&&Number.isFinite(o.localUpdatedAt)&&o.localUpdatedAt>0?Math.round(o.localUpdatedAt):null;
  const account=isO(o.account)?o.account:{};
  const wsCurrent=Math.max(0,Math.min(MAXN,Math.floor(Number(account.currentWeeklyWs)||0)));
  o.account={
    uid:o.ownerUid,
    email:o.ownerUid&&typeof account.email==='string'?account.email.slice(0,254):null,
    displayName:o.ownerUid&&typeof account.displayName==='string'?account.displayName.slice(0,100):null,
    avatarUrl:o.ownerUid&&typeof account.avatarUrl==='string'&&/^https:\/\//i.test(account.avatarUrl.trim())?account.avatarUrl.trim().slice(0,500):null,
    isPremium:!!o.ownerUid&&account.isPremium===true,
    premiumType:o.ownerUid&&typeof account.premiumType==='string'?account.premiumType.slice(0,40):null,
    premiumPurchasedAt:o.ownerUid&&typeof account.premiumPurchasedAt==='string'&&account.premiumPurchasedAt.trim()?account.premiumPurchasedAt.slice(0,64):null,
    premiumPaidUsd:o.ownerUid&&typeof account.premiumPaidUsd==='number'&&Number.isFinite(account.premiumPaidUsd)&&account.premiumPaidUsd>=0?Math.round(account.premiumPaidUsd*100)/100:null,
    premiumQuote:isO(account.premiumQuote)?{
      baseUsd:Math.max(0,Number(account.premiumQuote.baseUsd)||3),
      discountPct:Math.max(0,Math.min(50,Math.floor(Number(account.premiumQuote.discountPct)||0))),
      finalUsd:Math.max(0,Number(account.premiumQuote.finalUsd)||3),
      bestWeeklyWs:Math.max(0,Math.floor(Number(account.premiumQuote.bestWeeklyWs)||0)),
      checkoutUrl:typeof account.premiumQuote.checkoutUrl==='string'&&/^https?:\/\/.+/i.test(account.premiumQuote.checkoutUrl.trim())?account.premiumQuote.checkoutUrl.trim().slice(0,500):null
    }:null,
    bestWeeklyWs:Math.max(wsCurrent,Math.min(MAXN,Math.floor(Number(account.bestWeeklyWs)||0))),
    currentWeeklyWs:wsCurrent,
    lastSyncAt:o.ownerUid&&typeof account.lastSyncAt==='number'&&Number.isFinite(account.lastSyncAt)&&account.lastSyncAt>0?Math.round(account.lastSyncAt):null,
    gcalConnected:!!o.ownerUid&&account.isPremium===true&&account.gcalConnected===true,
    gcalReconnectRequired:!!o.ownerUid&&account.isPremium===true&&account.gcalReconnectRequired===true,
    gcalEmail:o.ownerUid&&typeof account.gcalEmail==='string'&&account.gcalEmail.trim()?account.gcalEmail.trim().slice(0,120):null,
    gcalMonsterCalendarId:o.ownerUid&&typeof account.gcalMonsterCalendarId==='string'&&account.gcalMonsterCalendarId.trim()?account.gcalMonsterCalendarId.trim().slice(0,256):null,
    calendarSyncEnabled:!!o.ownerUid&&account.isPremium===true&&account.calendarSyncEnabled===true,
    weeklyWsEvaluatedThrough:typeof account.weeklyWsEvaluatedThrough==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(account.weeklyWsEvaluatedThrough)?account.weeklyWsEvaluatedThrough:''
  };
  const P=o.profile, s=v=>typeof v==='string'?v:'', sl=(v,n)=>s(v).slice(0,n), arr=a=>Array.isArray(a)?a:[], num=v=>typeof v==='number'&&Number.isFinite(v), idc=v=>s(v).replace(/[^\w.-]/g,'_').slice(0,60), // id hanya huruf/angka/_/-/. agar aman dipakai di atribut HTML (berkas impor tidak tepercaya)
    dd=(set,id)=>{let i=idc(id);while(!i||set.has(i))i=uid();set.add(i);return i}, // id unik: kembar/kosong diganti uid()
    cap=n=>Math.min(MAXN,n), dk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v),
    Sq=new Set(), Si=new Set(), Ss=new Set(), Sn=new Set(), Sc=new Set(), Sk=new Set(), Sr=new Set(), Sch=new Set(), Sl=new Set();

  P.name=sl(P.name,40);P.bio=sl(P.bio,2000);
  P.personality=arr(P.personality).filter(isO).map(x=>({label:sl(x.label,60),value:sl(x.value,60),icon:hasI(x.icon)?x.icon:''})).filter(x=>x.label.trim()||x.value.trim());
  P.hobbies=arr(P.hobbies).filter(x=>typeof x==='string'||isO(x)).map(x=>typeof x==='string'?{name:x.slice(0,60),icon:''}:{name:sl(x.name,60),icon:hasI(x.icon)?x.icon:''}).filter(x=>x.name.trim()); // hobi lama (teks saja) dimigrasi jadi {name, icon}
  P.photoIds=cleanPhotoIds(P.photoIds,1);
  P.avatarMode=['google','pet','initial'].includes(P.avatarMode)?P.avatarMode:'google';
  P.learning=arr(P.learning).filter(isO).map(x=>({topic:sl(x.topic,60),status:x.status==='selesai'?'selesai':'sedang',icon:hasI(x.icon)?x.icon:''})).filter(x=>x.topic.trim());
  P.characteristics=arr(P.characteristics).filter(isO).map(x=>({id:dd(Sc,x.id),icon:hasI(x.icon)?x.icon:'brain',title:sl(x.title,40),traits:arr(x.traits).filter(t=>typeof t==='string').map(t=>t.slice(0,60)).filter(t=>t.trim())})).filter(x=>x.title.trim());
  P.skills=arr(P.skills).filter(isO).map(x=>({id:dd(Sk,x.id),icon:hasI(x.icon)?x.icon:'award',name:sl(x.name,40),level:LV.includes(x.level)?x.level:'Pemula',desc:sl(x.desc,300)})).filter(x=>x.name.trim());

  // 1. Sanitasi Relik v2 (maksimal 3 item; nama <= 120, alasan <= 600, yangDijaga <= 600, foto <= 1 item)
  o.relik=arr(o.relik).filter(isO).map(r=>{
    const rawNama=r.nama!==undefined?r.nama:r.name;
    const rawAlasan=r.alasan!==undefined?r.alasan:r.note;
    let fotoArr=[];
    if(Array.isArray(r.foto))fotoArr=cleanPhotoIds(r.foto,1);
    else if(typeof r.foto==='string'&&r.foto.trim())fotoArr=cleanPhotoIds([r.foto],1);
    else if(Array.isArray(r.photoIds))fotoArr=cleanPhotoIds(r.photoIds,1);
    else if(typeof r.photoId==='string'&&r.photoId.trim())fotoArr=cleanPhotoIds([r.photoId],1);
    return{
      id:dd(Sr,r.id),
      nama:sl(rawNama,120),
      alasan:sl(rawAlasan,600),
      yangDijaga:sl(r.yangDijaga,600),
      foto:fotoArr,
      createdAt:num(r.createdAt)&&r.createdAt>0?Math.min(r.createdAt,Date.now()):Date.now(),
      ...(num(r.updatedAt)&&r.updatedAt>0?{updatedAt:Math.min(r.updatedAt,Date.now())}:{})
    };
  }).filter(r=>r.nama.trim()).slice(0,R.maxRelik);
  const relikIds=new Set(o.relik.map(r=>r.id));
  o.relikHistory=arr(o.relikHistory).filter(isO).map(x=>{
    const aksi=['tambah','ubah','hapus'].includes(x.aksi)?x.aksi:'';
    const nama=sl(x.nama,120).trim();
    if(!aksi||!nama)return null;
    const prevNama=sl(x.prevNama,120).trim();
    return{
      ts:num(x.ts)&&x.ts>0?Math.min(x.ts,Date.now()):Date.now(),
      aksi,
      relicId:idc(x.relicId)||'',
      nama,
      ...(prevNama?{prevNama}:{})
    };
  }).filter(Boolean).slice(-200);

  // 2. Sanitasi Chapters v2 & LABOS (maksimal 1 chapter aktif; labos & labosArchive hanya untuk pra-migrasi v1)
  const isV1Raw=Number.isInteger(raw?.v)&&raw.v===1;
  let hasActiveChapter=false;
  o.chapters=arr(o.chapters).filter(ch=>isO(ch)&&s(ch.title).trim()).slice(0,200).map(ch=>{
    const t=n=>num(n)&&n>0?n:0;
    let status=['aktif','completed','archived'].includes(ch.status)?ch.status:'aktif';
    if(status==='aktif'){
      if(hasActiveChapter)status='archived';
      else hasActiveChapter=true;
    }
    const ph=cleanPhotoIds(ch.photoIds,3);
    const idList=a=>[...new Set(arr(a).map(idc).filter(Boolean))].slice(0,500);
    const refl=sl(ch.reflection,2000);
    const titleList=a=>arr(a).map(x=>sl(x,120).trim()).filter(Boolean).slice(0,100);
    const snap=isO(ch.snapshot)?{
      bosTitles:titleList(ch.snapshot.bosTitles),
      miniBosTitles:titleList(ch.snapshot.miniBosTitles),
      relikNames:titleList(ch.snapshot.relikNames)
    }:null;
    return{
      id:dd(Sch,ch.id),
      title:sl(ch.title,120),
      why:sl(ch.why,600),
      futureScene:sl(ch.futureScene,600),
      startedAt:t(ch.startedAt)||Date.now(),
      status,
      archivedAt:status==='archived'?(t(ch.archivedAt)||Date.now()):t(ch.archivedAt),
      completedAt:status==='completed'?(t(ch.completedAt)||Date.now()):t(ch.completedAt),
      ...(refl.trim()?{reflection:refl}:{}),
      ...(snap?{snapshot:snap}:{}),
      ...(Array.isArray(ch.bosIds)?{bosIds:idList(ch.bosIds)}:{}),
      ...(Array.isArray(ch.miniBosIds)?{miniBosIds:idList(ch.miniBosIds)}:{}),
      ...(Array.isArray(ch.relikIds)?{relikIds:idList(ch.relikIds)}:{}),
      ...(ph.length?{photoIds:ph}:{}),
      ...(num(ch.updatedAt)&&ch.updatedAt>0?{updatedAt:Math.round(ch.updatedAt)}:{})
    };
  });

  const lbx=x=>{const n={id:idc(x.id)||uid(),title:sl(x.title,120),why:sl(x.why,600),futureScene:sl(x.futureScene,600),startedAt:num(x.startedAt)&&x.startedAt>0?x.startedAt:Date.now()},ph=cleanPhotoIds(x.photoIds,3);if(ph.length)n.photoIds=ph;return n};
  if(isV1Raw){
    o.labos=isO(o.labos)&&s(o.labos.title).trim()?lbx(o.labos):null; // maksimal 1 LABOS aktif (dipertahankan hanya saat pra-migrasi v1)
    o.labosArchive=arr(o.labosArchive).filter(a=>isO(a)&&s(a.title).trim()).slice(0,200).map(a=>{const t=n=>num(n)&&n>0?n:0;return{...lbx(a),status:a.status==='completed'?'completed':'archived',archivedAt:t(a.archivedAt),completedAt:t(a.completedAt)}});
  }else{
    o.labos=null;
    o.labosArchive=[];
  }

  const labosIds=new Set([
    ...o.chapters.map(ch=>ch.id),
    ...(o.labos?[o.labos.id]:[]),
    ...o.labosArchive.map(a=>a.id)
  ]);

  const isDateTime=v=>{if(typeof v!=='string')return false;const m=/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d$/.exec(v.trim());return!!m&&dk(m[1])};
  const normDeadline=v=>typeof v==='string'&&(dk(v.trim())||isDateTime(v))?v.trim():'';
  const tmOk=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.trim());
  const normRemMin=v=>{if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isInteger(n)&&n>=0&&n<=10080?n:null};
  const normRecurrence=rawRec=>{
    const rec=isO(rawRec)?rawRec:{};
    const freq=['none','weekly','monthly'].includes(rec.freq)?rec.freq:'none';
    const daysOfWeek=[...new Set(arr(rec.daysOfWeek).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6))].sort((a,b)=>a-b);
    const domRaw=rec.dayOfMonth;
    const dayOfMonth=domRaw!==null&&domRaw!==undefined&&domRaw!==''&&Number.isInteger(Number(domRaw))&&Number(domRaw)>=1&&Number(domRaw)<=31?Number(domRaw):null;
    const until=dk(rec.until)?rec.until:'';
    const seriesId=typeof rec.seriesId==='string'&&rec.seriesId.trim()?rec.seriesId.trim().slice(0,80):'';
    return{freq,daysOfWeek,dayOfMonth,until,seriesId};
  };
  const normExcludedDates=raw=>[...new Set(arr(raw).filter(d=>dk(d)))].sort();

  // 3. Sanitasi Quest v2 (5 tipe: bos, mini, elite, monster, daily; field baru & aturan khusus monster)
  o.quests=arr(o.quests).filter(isO).map(q=>{
    const type=R.questTypes.includes(q.type)?q.type:'mini';
    const status=['belum','berjalan','selesai'].includes(q.status)?q.status:'belum';
   const rawParent=typeof q.parentId==='string'&&idc(q.parentId)?idc(q.parentId):null;
    const legacy=q.legacy===true;
    const aturanLama=type==='mini'&&q.aturanLama===true;
    const grandfatherV1Bonus=q.grandfatherV1Bonus===true;
    const mulaiKerja=dk(q.mulaiKerja)?q.mulaiKerja:null;
    const selesai=dk(q.selesai)?q.selesai:null;

    // Ekstraksi tautan v2 atau migrasi dari properti lama (linkedToLabos / chapterId / relikId)
    let rawTautan=null;
    if(isO(q.tautan)&&(q.tautan.jenis==='labos'||q.tautan.jenis==='relik')&&typeof q.tautan.id==='string'&&idc(q.tautan.id)){
      rawTautan={jenis:q.tautan.jenis,id:idc(q.tautan.id)};
    }else if(q.linkedToLabos===true){
      const activeLabosId=(o.labos&&o.labos.id)||(o.chapters.find(c=>c.status==='aktif')?.id)||'';
      if(activeLabosId)rawTautan={jenis:'labos',id:activeLabosId};
    }else if(typeof q.chapterId==='string'&&idc(q.chapterId)){
      rawTautan={jenis:'labos',id:idc(q.chapterId)};
    }else if(typeof q.relikId==='string'&&idc(q.relikId)){
      rawTautan={jenis:'relik',id:idc(q.relikId)};
    }else if(typeof q.relicId==='string'&&idc(q.relicId)){
      rawTautan={jenis:'relik',id:idc(q.relicId)};
    }

    // Validasi khusus Monster termasuk mode timer count-up serta timestamp aktif sesi.
    let monsterFields={};
    if(type==='monster'){
      const rawDif=q.kesulitan!==undefined?q.kesulitan:q.difficulty;
      const kesulitan=R.monsterDifficulties.includes(rawDif)?rawDif:'easy';
      const rawMenitSrc=q.menit!==undefined?q.menit:q.minutes;
      const rawMenit=Number(rawMenitSrc);
      const menit=(rawMenitSrc===null||rawMenitSrc===0)?0:(Number.isSafeInteger(rawMenit)&&rawMenit>0?rawMenit:R.monsterDefaultMinutes);
      let statusSesi=['idle','running','paused'].includes(q.statusSesi)?q.statusSesi:'idle';
      const modeSesi=['countdown','countup'].includes(q.modeSesi)?q.modeSesi:'countdown';
      const sisaDetik=num(q.sisaDetik)&&q.sisaDetik>=0?Math.min(MAXN,q.sisaDetik):0;
      let waktuSelesai=modeSesi==='countdown'&&statusSesi==='running'&&num(q.waktuSelesai)&&q.waktuSelesai>0?Math.round(q.waktuSelesai):0;
      let waktuMulai=modeSesi==='countup'&&statusSesi==='running'&&num(q.waktuMulai)&&q.waktuMulai>0?Math.round(q.waktuMulai):0;
      if(statusSesi==='running'&&modeSesi==='countdown'&&waktuSelesai<=0)statusSesi='idle';
      if(statusSesi==='running'&&modeSesi==='countup'&&waktuMulai<=0)statusSesi='paused';
      if(statusSesi!=='running'){waktuSelesai=0;waktuMulai=0}
      const pausedAt=statusSesi==='paused'&&num(q.pausedAt)&&q.pausedAt>0?Math.round(q.pausedAt):0;
      const menitSelesai=num(q.menitSelesai)&&q.menitSelesai>=0?Math.min(MAXN,Math.floor(q.menitSelesai)):undefined;
      const koinSelesai=num(q.koinSelesai)&&q.koinSelesai>=0?cap(Math.round(q.koinSelesai)):undefined;
      const scheduledDate=dk(q.scheduledDate)?q.scheduledDate:'';
      const scheduledTime=tmOk(q.scheduledTime)?q.scheduledTime.trim():'';
      const reminderMinutes=normRemMin(q.reminderMinutes);
      const notifiedAt=num(q.notifiedAt)&&q.notifiedAt>0?Math.round(q.notifiedAt):null;
      const recurrence=normRecurrence(q.recurrence);
      const rawSeriesId=typeof q.seriesId==='string'&&q.seriesId.trim()?q.seriesId.trim().slice(0,80):'';
      const gcalRecurringEventId=typeof q.gcalRecurringEventId==='string'&&q.gcalRecurringEventId.trim()?q.gcalRecurringEventId.trim().slice(0,256):'';
      const seriesId=recurrence.seriesId||rawSeriesId||(gcalRecurringEventId?'gcal-'+gcalRecurringEventId:'');
      if(seriesId&&!recurrence.seriesId)recurrence.seriesId=seriesId;
      const excludedDates=normExcludedDates(q.excludedDates);
      const sessionRev=num(q.sessionRev)&&q.sessionRev>0?Math.floor(q.sessionRev):0;
      const sessionUpdatedAt=num(q.sessionUpdatedAt)&&q.sessionUpdatedAt>0?Math.round(q.sessionUpdatedAt):0;
      monsterFields={kesulitan,menit,sisaDetik,waktuSelesai,waktuMulai,pausedAt,statusSesi,modeSesi,sessionRev,sessionUpdatedAt,menitSelesai,koinSelesai,scheduledDate,scheduledTime,reminderMinutes,notifiedAt,recurrence,seriesId,gcalRecurringEventId,excludedDates};
    }

    const canBonus=type==='mini'||type==='bos';
    const bonusMax=type==='bos'?R.maxBosDividend:R.maxMiniBonus;
    const bonusStatus=canBonus&&R.bonusStatuses.includes(q.bonusStatus)?q.bonusStatus:'none';
    const bonusAmount=canBonus&&num(q.bonusAmount)&&q.bonusAmount>=0?(grandfatherV1Bonus?cap(Math.round(q.bonusAmount)):Math.min(bonusMax,Math.round(q.bonusAmount))):0;

    let starUsed=0;
    const cleanItems=arr(q.items).filter(isO).map(it=>{
      const isStar=type==='daily'&&it.star===true&&starUsed<R.maxDailyPriority;
      if(isStar)starUsed++;
      const isPri=type==='daily'&&it.paid&&it.pri===true;
      return{...it,
        id:dd(Si,it.id),
        text:sl(it.text,200),
        gcalEventId:typeof it.gcalEventId==='string'&&it.gcalEventId.trim()?it.gcalEventId.trim().slice(0,256):null,
        reminderTime:num(it.reminderTime)&&it.reminderTime>0?Math.round(it.reminderTime):null,
        done:!!it.done,
        paid:!!it.paid,
        minutes:R.itemMinutes.includes(it.minutes)?it.minutes:R.itemDefaultMinutes,
        difficulty:R.monsterDifficulties.includes(it.difficulty)?it.difficulty:'easy',
        coins:(isStar||isPri)?R.dailyPriorityCoin:R.dailyNonPriorityCoin,
        needsCalendarSync:it.needsCalendarSync===true,
        gcalError:it.gcalError===true,
        gcalDetached:it.gcalDetached===true,
        star:isStar,
        pri:it.pri===true,
        sb:it.sb===true,
        aturanLama:it.aturanLama===true
      };
    }).filter(it=>it.text.trim());

    const cleanQ={...q,
      id:dd(Sq,q.id),
      title:sl(q.title,120),
      note:sl(q.note,300),
      type,
      status,
      parentId:rawParent,
      tautan:null,
      gcalEventId:typeof q.gcalEventId==='string'&&q.gcalEventId.trim()?q.gcalEventId.trim().slice(0,256):null,
      gcalError:q.gcalError===true,
      gcalDetached:q.gcalDetached===true,
      needsCalendarSync:q.needsCalendarSync===true,
      updatedAt:num(q.updatedAt)&&q.updatedAt>0?Math.round(q.updatedAt):0,
      gcalUpdatedAt:num(q.gcalUpdatedAt)&&q.gcalUpdatedAt>0?Math.round(q.gcalUpdatedAt):null,
      reminderTime:num(q.reminderTime)&&q.reminderTime>0?Math.round(q.reminderTime):null,
      _rawTautan:rawTautan,
      legacy,
      aturanLama,
      grandfatherV1Bonus,
      mulaiKerja,
      selesai,
      ...(type!=='daily'?{deadline:normDeadline(q.deadline)}:{}),
      ...monsterFields,
      bonusStatus,
      bonusAmount,
      isLocked:type!=='daily'&&(q.isLocked===true||status==='berjalan'||status==='selesai'||(type==='monster'&&(monsterFields.statusSesi!=='idle'||Boolean(q.doneAt)||q.done===true||q.paid===true))), // quest lama yang sudah jalan atau monster yang pernah dimulai ikut terkunci
      items:cleanItems
    };

    delete cleanQ.linkedToLabos;
    delete cleanQ.chapterId;
    delete cleanQ.relikId;
    delete cleanQ.relicId;
    if(type!=='monster'){delete cleanQ.kesulitan;delete cleanQ.menit;delete cleanQ.sisaDetik;delete cleanQ.waktuSelesai;delete cleanQ.waktuMulai;delete cleanQ.statusSesi;delete cleanQ.modeSesi;delete cleanQ.sessionRev;delete cleanQ.sessionUpdatedAt;delete cleanQ.menitSelesai;delete cleanQ.koinSelesai;delete cleanQ.scheduledDate;delete cleanQ.scheduledTime;delete cleanQ.reminderMinutes;delete cleanQ.notifiedAt;delete cleanQ.recurrence;delete cleanQ.seriesId;delete cleanQ.gcalRecurringEventId;delete cleanQ.excludedDates}
    if(type==='daily')delete cleanQ.deadline;
    delete cleanQ.difficulty;
    delete cleanQ.minutes;
    if(['elite','mini','bos'].includes(type)&&status!=='selesai'&&q.tundaSelesai===true)cleanQ.tundaSelesai=true;else delete cleanQ.tundaSelesai;

    return cleanQ;
  }).filter(q=>q.title.trim());

  const validBosIds=new Set(o.quests.filter(q=>q.type==='bos').map(q=>q.id));
  const validMiniIds=new Set(o.quests.filter(q=>q.type==='mini').map(q=>q.id));
  for(const list of [o.chapters,o.labos,o.labosArchive]){
    if(!Array.isArray(list))continue;
    for(const ch of list){
      if(!ch)continue;
      if(Array.isArray(ch.bosIds))ch.bosIds=ch.bosIds.filter(id=>validBosIds.has(id));
      if(Array.isArray(ch.miniBosIds))ch.miniBosIds=ch.miniBosIds.filter(id=>validMiniIds.has(id));
    }
  }

  // 4. Validasi Aturan Induk (parentId) sesuai Tabel 2.3 & anti-siklus/loop
  const qById=new Map(o.quests.map(q=>[q.id,q]));
  o.quests.forEach(q=>{
    const allowed=INDUK_BOLEH[q.type]||[];
    if(!allowed.length||!q.parentId||q.parentId===q.id){q.parentId=null;return}
    const parent=qById.get(q.parentId);
    if(!parent||!allowed.includes(parent.type)){q.parentId=null;return}
    const visited=new Set([q.id]);
    let curr=parent;
    while(curr){
      if(visited.has(curr.id)){q.parentId=null;return}
      visited.add(curr.id);
      curr=curr.parentId?qById.get(curr.parentId):null;
    }
    q.parentId=parent.id;
  });

  // 5. Finalisasi Tautan (hanya untuk quest mandiri bos/mini/elite/monster dengan target id valid di labos atau relik)
  o.quests.forEach(q=>{
    const t=q._rawTautan;
    delete q._rawTautan;
    const bolehBertaut=['bos','mini','elite','monster'].includes(q.type)&&q.parentId===null;
    if(!bolehBertaut||!t){q.tautan=null;return}
    if(t.jenis==='labos'&&labosIds.has(t.id))q.tautan={jenis:'labos',id:t.id};
    else if(t.jenis==='relik'&&relikIds.has(t.id))q.tautan={jenis:'relik',id:t.id};
    else q.tautan=null;
  });

  o.quests.forEach(q=>{
    normItems(q);
    if('reflection' in q){
      if(typeof q.reflection==='string'&&q.reflection.trim())q.reflection=sl(q.reflection,500);
      else delete q.reflection;
    }
    if(q.status==='selesai'&&q.type!=='daily'&&!(typeof q.doneAt==='number'&&Number.isFinite(q.doneAt)&&q.doneAt>0))q.doneAt=Date.now(); // quest selesai wajib punya tanggal selesai agar muncul di arsip Perjalanan (Daily tidak memakai doneAt)
  });

  // Pertahankan penanda bonus v1 hanya jika data masih v1 atau memang membawa field bonus v1 (agar objek v2 bersih tidak berubah)
  o.quests.forEach(q=>{
    if(q.type==='monster'&&q.status==='selesai'&&q.done!==true)q.done=true;
    const hasV1BonusFields=isV1Raw||('bonus' in q)||('bonusState' in q)||('divPaid' in q);
    if(!hasV1BonusFields)return;
    q.bonus=num(q.bonus)&&q.bonus>0?Math.min(R.maxMiniBonus,Math.round(q.bonus)):0;
    q.bonusState=q.type==='mini'?(q.bonusState==='pending'&&q.bonus>0?'pending':(q.bonusState==='paid'||(q.status==='selesai'&&q.items.length>0)?'paid':undefined)):undefined;
    q.divPaid=q.type==='bos'&&('divPaid' in q?q.divPaid===true:q.status==='selesai');
    if(q.bonusState===undefined)delete q.bonusState;
  });

  o.quests.forEach(q=>{const ph=cleanPhotoIds(q.photoIds,q.type==='bos'?2:q.type==='daily'?0:1);if(ph.length)q.photoIds=ph;else delete q.photoIds});

  o.shop=arr(o.shop).filter(isO).map(x=>{const mn=Math.round(Number(x.minutes));return{id:dd(Ss,x.id),name:sl(x.name,80),minutes:clampN(mn>0?mn:Math.round(Number(x.price)/R.defaultKurs)||R.defaultShopMinutes,1,R.maxShopMinutes),...(num(x.updatedAt)&&x.updatedAt>0?{updatedAt:Math.round(x.updatedAt)}:{})}}).filter(x=>x.name.trim()); // hadiah lama: harga dibagi kurs default jadi menit
  const shopIds=new Set(o.shop.map(x=>x.id));

  const ts=v=>num(v)&&v>0?v:0, ni=(v,m)=>num(v)&&v>0?Math.min(m,Math.round(v)):0;

  // Sanitasi Antrean Koin Menunggu v2 (cicilan 25% H+1 s.d. H+4)
  o.menunggu=arr(o.menunggu).filter(isO).map(x=>{
    const koin=ni(x.koin,MAXN);
    const tanggalCair=dk(x.tanggalCair)?x.tanggalCair:'';
    if(!tanggalCair||koin<=0)return null;
    const hariKe=Number.isInteger(x.hariKe)&&x.hariKe>=1?Math.min(365,x.hariKe):1;
    const tanggalAsal=dk(x.tanggalAsal)?x.tanggalAsal:tanggalCair;
    return{tanggalCair,koin,hariKe,tanggalAsal};
  }).filter(Boolean).slice(0,500);

  // Sanitasi Buku Besar (ledger) v2
  o.ledger=arr(o.ledger).filter(isO).map(x=>{
    const tVal=ts(x.t)||Date.now();
    const dStr=dk(x.date)?x.date:(()=>{const d=new Date(tVal);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())})();
    const koin=num(x.koin)?Math.round(x.koin):0;
    return{
      id:dd(Sl,x.id),
      t:tVal,
      date:dStr,
      jenis:sl(x.jenis,40)||'lainnya',
      koin,
      saldoSesudah:num(x.saldoSesudah)&&x.saldoSesudah>=0?cap(Math.round(x.saldoSesudah)):0,
      refId:idc(x.refId),
      ket:sl(x.ket,260)
    };
  }).slice(0,LOG_MAX);

  o.coins=num(o.coins)?cap(Math.max(0,Math.round(o.coins))):0;
  o.coinLog=arr(o.coinLog).filter(l=>isO(l)&&num(l.t)&&num(l.n)).map(l=>({t:l.t,n:Math.round(l.n),why:sl(l.why,260)})).slice(0,LOG_MAX);
  o.buyLog=arr(o.buyLog).filter(l=>isO(l)&&num(l.t)&&num(l.price)).map(l=>({t:l.t,sid:idc(l.sid),name:sl(l.name,80),price:cap(Math.max(0,Math.round(l.price)))})).slice(0,LOG_MAX);
  const dl={}, dlEntries=[];
  if(isO(o.dayLog))for(const[k,v]of Object.entries(o.dayLog))if(dk(k)&&isO(v)&&Number.isInteger(v.t)&&Number.isInteger(v.d)&&v.t>=0&&v.d>=0&&v.d<=v.t)dlEntries.push([k,{t:v.t,d:v.d}]);
  dlEntries.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).slice(-730).forEach(([k,v])=>{dl[k]=v}); // simpan maksimal 730 hari terbaru (2 tahun) agar tidak tumbuh tanpa batas
  o.dayLog=dl;
  const ys={};
  if(isO(o.yearlyStats)){
    for(const[yr,val]of Object.entries(o.yearlyStats)){
      if(!/^\d{4}$/.test(yr)||!isO(val))continue;
      ys[yr]=normYearStats(yr,val);
    }
  }
  o.yearlyStats=ys;
  o.lastDaily=dk(o.lastDaily)?o.lastDaily:'';
  if(isO(o.dailyYesterday)&&dk(o.dailyYesterday.date)){
    const yItems={};
    if(isO(o.dailyYesterday.items)){
      for(const[k,v]of Object.entries(o.dailyYesterday.items)){
        if(typeof k!=='string'||!k||!isO(v))continue;
        yItems[k]={done:v.done===true,paid:v.paid===true,pri:v.pri===true,sb:v.sb===true,...(Number.isInteger(v.got)&&v.got>=0?{got:v.got}:{})};
      }
    }
    o.dailyYesterday={date:o.dailyYesterday.date,items:yItems};
  }else o.dailyYesterday=null;
  const Sev=new Set();
  o.events=arr(o.events).filter(isO).map(ev=>{
    const title=sl(ev.title,120);
    const date=dk(ev.date)?ev.date:'';
    if(!title.trim()||!date)return null;
    const endDate=dk(ev.endDate)&&ev.endDate>=date?ev.endDate:'';
    const startTime=tmOk(ev.startTime)?ev.startTime.trim():'';
    const rawEndTime=tmOk(ev.endTime)?ev.endTime.trim():'';
    const allDay=ev.allDay===true||(!startTime&&ev.allDay!==false);
    const endTime=allDay||(rawEndTime&&(!endDate||endDate===date)&&(!startTime||rawEndTime<=startTime))?'':rawEndTime;
    const gcalRecurringEventId=typeof ev.gcalRecurringEventId==='string'&&ev.gcalRecurringEventId.trim()?ev.gcalRecurringEventId.trim().slice(0,256):'';
    const rec=normRecurrence(ev.recurrence);
    const rawSeriesId=typeof ev.seriesId==='string'&&ev.seriesId.trim()?ev.seriesId.trim().slice(0,80):'';
    const seriesId=rec.seriesId||rawSeriesId||(gcalRecurringEventId?'gcal-'+gcalRecurringEventId:'');
    if(seriesId&&!rec.seriesId)rec.seriesId=seriesId;
    return{
      id:dd(Sev,ev.id),
      title,
      date,
      endDate,
      startTime:allDay?'':startTime,
      endTime,
      allDay,
      important:Boolean(ev.important),
      note:sl(ev.note,500),
      reminderMinutes:normRemMin(ev.reminderMinutes),
      recurrence:rec,
      seriesId,
      excludedDates:normExcludedDates(ev.excludedDates),
      gcalEventId:typeof ev.gcalEventId==='string'&&ev.gcalEventId.trim()?ev.gcalEventId.trim().slice(0,256):null,
      gcalCalendarId:typeof ev.gcalCalendarId==='string'&&ev.gcalCalendarId.trim()?ev.gcalCalendarId.trim().slice(0,256):null,
      gcalReadOnly:ev.gcalReadOnly===true,
      gcalError:ev.gcalError===true,
      gcalDetached:ev.gcalDetached===true,
      gcalRecurringEventId,
      needsCalendarSync:ev.needsCalendarSync===true,
      updatedAt:num(ev.updatedAt)&&ev.updatedAt>0?Math.round(ev.updatedAt):0,
      gcalUpdatedAt:num(ev.gcalUpdatedAt)&&ev.gcalUpdatedAt>0?Math.round(ev.gcalUpdatedAt):null,
      notifiedAt:num(ev.notifiedAt)&&ev.notifiedAt>0?Math.round(ev.notifiedAt):null,
      createdAt:num(ev.createdAt)&&ev.createdAt>0?Math.min(Math.round(ev.createdAt),Date.now()):Date.now()
    };
  }).filter(Boolean).slice(0,2000);
  o.deletedGcalIds=[...new Set(arr(o.deletedGcalIds).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,256)))].slice(-2000);
  const cleanDeleted={};
  if(isO(o.deletedItems)){
    for(const bucket of DELETED_ITEM_BUCKETS){
      const rawMap=o.deletedItems[bucket];
      if(!isO(rawMap))continue;
      const entries=Object.entries(rawMap)
        .filter(([k,v])=>{const id=String(k||'').trim();return id&&id!=='__proto__'&&id!=='constructor'&&id!=='prototype'&&num(v)&&v>0})
        .map(([k,v])=>[String(k).trim().slice(0,128),Math.round(v)])
        .sort((a,b)=>b[1]-a[1])
        .slice(0,1000);
      if(entries.length)cleanDeleted[bucket]=Object.fromEntries(entries);
    }
  }
  o.deletedItems=cleanDeleted;

  o.lastBackup=num(o.lastBackup)&&o.lastBackup>0?o.lastBackup:Date.now();
  o.notes=arr(o.notes).filter(isO).map(x=>{
    const tags=[...new Set(arr(x.tags).map(t=>t==='kecewa'?'kosong':t).filter(t=>NOTE_MOODS.includes(t)))];
    const n={id:dd(Sn,x.id),t:Number(x.t)||Date.now(),tags,linkedQuestId:idc(x.linkedQuestId),text:sl(x.text,50000),...(num(x.updatedAt)&&x.updatedAt>0?{updatedAt:Math.round(x.updatedAt)}:{})};
    if(['ide','jurnal','refleksi'].includes(x.tag))n.tag=x.tag;
    const ph=cleanPhotoIds(x.photoIds,1);if(ph.length)n.photoIds=ph;
    return n;
  }).filter(x=>x.text.trim());
  o.lang=o.lang==='id'?'id':'en';
  // Pertahankan penanda v:1 jika data mentah belum dimigrasi agar boot() tahu migrasi harus dijalankan
  o.v=isV1Raw?1:2;
  if(!isO(o.rules))o.rules={};
  o.rules.perItem=cap(Math.max(1,Math.round(Number(o.rules.perItem))||20));
  o.rules.changedAt=num(o.rules.changedAt)&&o.rules.changedAt>0?Math.min(o.rules.changedAt,Date.now()):0; // tidak boleh di masa depan
  const hx=h=>typeof h==='string'&&/^#[0-9a-f]{6}$/i.test(h), dt=base.theme; // warna tema tidak valid kembali ke bawaan
  if(!isO(o.theme))o.theme={};
  o.theme={bg:hx(o.theme.bg)?o.theme.bg:dt.bg,pri:hx(o.theme.pri)?o.theme.pri:dt.pri,pack:typeof o.theme.pack==='string'&&/^[a-z0-9_-]{1,40}$/i.test(o.theme.pack)?o.theme.pack:dt.pack};
  if(!isO(o.prefs))o.prefs={};
  const pmValid=['full','micro','static','off'].includes(o.prefs.petMode);
  if('petAnim' in o.prefs){ // migrasi preferensi lama petAnim ke petMode
    if(!pmValid||o.prefs.petAnim===false)o.prefs.petMode=o.prefs.petAnim===false?'static':'full';
    delete o.prefs.petAnim;
  }else if(!pmValid)o.prefs.petMode='full';
  o.prefs.petVariant=['light','dark','pink'].includes(o.prefs.petVariant)?o.prefs.petVariant:'light';
  o.prefs.petBelt=['default','cream','dark','pink','blue','green','gold','purple'].includes(o.prefs.petBelt)?o.prefs.petBelt:'default';
  o.prefs.petAcc=o.prefs.petAcc!==false;
  o.prefs.font=['default','nunito','quicksand','jakarta','lora'].includes(o.prefs.font)?o.prefs.font:'default';
  o.prefs.langChosen=o.prefs.langChosen===true;
  o.prefs.seenTips=[...new Set(arr(o.prefs.seenTips).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,40)))].slice(0,50);
  o.prefs.tutSeen=[...new Set(arr(o.prefs.tutSeen).filter(x=>typeof x==='string'&&TUTORIAL_KEYS.includes(x.trim())).map(x=>x.trim()))].slice(0,TUTORIAL_KEYS.length);
  o.prefs.onbHide=o.prefs.onbHide===true;
  const tsOk=(v,capMs)=>{const n=Number(v);return Number.isFinite(n)&&n>0?Math.min(n,Date.now()+capMs):0};
  if(!isO(o.pet))o.pet={};
  o.pet={proudUntil:tsOk(o.pet.proudUntil,21*60*1000),focusUntil:tsOk(o.pet.focusUntil,6*60*1000)};

  const E=isO(o.economy)?o.economy:{}, Sh=new Set(), Se=new Set(), seen=new Set();
  const kg=v=>{const n=Math.round(Number(v));return Number.isFinite(n)&&R.kursOptions.includes(n)?n:R.defaultKurs};
  const firstTs=ts(E.firstUsedAt);
  const fallbackStart=firstTs>0&&firstTs<=Date.now()?(()=>{const d=new Date(firstTs);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())})():today();
  o.startedAt=dk(o.startedAt)?o.startedAt:fallbackStart;

  const shp=a=>arr(a).filter(isO).slice(0,60).map(x=>{const mn=Math.round(Number(x.minutes));return{id:dd(Sh,x.id),name:sl(x.name,80),minutes:clampN(mn>0?mn:R.defaultShopMinutes,1,R.maxShopMinutes)}}).filter(x=>x.name.trim());
  const pg=isO(E.pendingGmConfig)&&arr(E.pendingGmConfig.shop).length?{kursGM:kg(E.pendingGmConfig.kursGM),shop:shp(E.pendingGmConfig.shop),at:ts(E.pendingGmConfig.at)}:null;

  const validStreak=isO(E.streak)&&dk(E.streak.last)?{last:E.streak.last,n:Math.max(R.streakMinLevel,ni(E.streak.n,9999))}:{last:'',n:0};

  o.economy={
    kursGM:kg(E.kursGM),
    gmLockUntil:ts(E.gmLockUntil)||(o.rules.changedAt>0?o.rules.changedAt+R.gmLockDays*864e5:0),
    pendingGmConfig:pg&&pg.shop.length?pg:null,
    firstUsedAt:Math.min(Date.now(),firstTs||Date.now()),
    currentInflationPct:Number.isInteger(E.currentInflationPct)&&E.currentInflationPct>=0&&E.currentInflationPct<=R.maxInflationPct&&E.currentInflationPct%R.inflationStepPct===0?E.currentInflationPct:0,
    lastMondayEval:dk(E.lastMondayEval)?E.lastMondayEval:'',
    lastRL:num(E.lastRL)&&E.lastRL>=0?E.lastRL:0,
    rlv:E.rlv===RLV?RLV:0,
    actDay:dk(E.actDay)?E.actDay:'',
    dailyBalanceHistory:arr(E.dailyBalanceHistory).filter(h=>isO(h)&&dk(h.date)&&!seen.has(h.date)&&seen.add(h.date)).map(h=>({date:h.date,closingBalance:ni(h.closingBalance,MAXN),earnedCoins:ni(h.earnedCoins,MAXN),completedMinutes:ni(h.completedMinutes,99999)})).sort((a,b)=>a.date<b.date?-1:1).slice(-90),
    escrowCoins:ni(E.escrowCoins,MAXN),
    escrowLogs:arr(E.escrowLogs).filter(isO).slice(0,200).map(x=>({id:dd(Se,x.id),title:sl(x.title,200),minutes:ni(x.minutes,99999),coins:ni(x.coins,MAXN),date:dk(x.date)?x.date:today()})),
    streak:validStreak,
    maxSeen:dk(E.maxSeen)?E.maxSeen:'',
    hariAktif:ni(E.hariAktif,999999),
    siklusEval:ni(E.siklusEval,999999),
    pinId:'',
    pinGantiAt:'',
    saranBeruntun:ni(E.saranBeruntun,999),
    migrasiV1Selesai:E.migrasiV1Selesai===true
  };
  // Normalisasi slot kosmetik & cache hak akses (ID tersimpan tetap dipertahankan saat offline)
  const cosDef=base.cosmetics.equipped;
  const eqRaw=isO(o.cosmetics)&&isO(o.cosmetics.equipped)?o.cosmetics.equipped:{};
  const normSlot=(v,fb)=>{const t=typeof v==='string'?v.trim().slice(0,64):'';return t||fb};
  o.cosmetics={
    equipped:{
      petSkin:normSlot(eqRaw.petSkin,cosDef.petSkin),
      petHat:normSlot(eqRaw.petHat,cosDef.petHat),
      petNeck:normSlot(eqRaw.petNeck,cosDef.petNeck),
      petAura:normSlot(eqRaw.petAura,cosDef.petAura),
      themeId:normSlot(eqRaw.themeId,cosDef.themeId),
      profileFrame:normSlot(eqRaw.profileFrame,cosDef.profileFrame)
    }
  };
  const ec=isO(o.entitlementsCache)?o.entitlementsCache:{};
  o.entitlementsCache={
    ownedSkins:[...new Set(arr(ec.ownedSkins).filter(x=>typeof x==='string').map(x=>x.trim().slice(0,64)).filter(Boolean))].slice(0,200),
    gcalSync:Boolean(ec.gcalSync),
    syncedAt:num(ec.syncedAt)&&ec.syncedAt>=0?Math.round(ec.syncedAt):0
  };
  const recRaw=isO(o.recovery)?o.recovery:{};
  const sbRaw=isO(recRaw.shortBreak)?recRaw.shortBreak:null;
  const sbStart=sbRaw&&num(sbRaw.startedAt)&&sbRaw.startedAt>=0?Math.round(sbRaw.startedAt):NaN;
  const sbEnd=sbRaw&&num(sbRaw.endsAt)&&sbRaw.endsAt>=0?Math.round(sbRaw.endsAt):NaN;
  const sbDur=sbRaw&&num(sbRaw.durationMs)&&sbRaw.durationMs>0?Math.round(sbRaw.durationMs):(Number.isFinite(sbStart)&&Number.isFinite(sbEnd)?Math.max(0,sbEnd-sbStart):0);
  const sbUpd=sbRaw&&num(sbRaw.updatedAt)&&sbRaw.updatedAt>=0?Math.round(sbRaw.updatedAt):0;
  const normShortBreak=(Number.isFinite(sbStart)&&Number.isFinite(sbEnd)&&sbEnd>sbStart)?{startedAt:sbStart,endsAt:sbEnd,durationMs:sbDur,updatedAt:sbUpd}:null;
  const normRestDays={};
  if(isO(recRaw.restDays)){
    for(const[k,v]of Object.entries(recRaw.restDays)){
      if(!dk(k)||!isO(v))continue;
      const cAt=num(v.createdAt)&&v.createdAt>=0?Math.round(v.createdAt):0;
      const uAt=num(v.updatedAt)&&v.updatedAt>=0?Math.round(v.updatedAt):cAt;
      const xAt=v.canceledAt!==null&&v.canceledAt!==undefined&&num(v.canceledAt)&&v.canceledAt>=0?Math.round(v.canceledAt):null;
      normRestDays[k]={note:sl(v.note,500),createdAt:cAt,updatedAt:uAt,canceledAt:xAt};
    }
  }
  o.recovery={
    shortBreak:normShortBreak,
    allowImportantEvents:Boolean(recRaw.allowImportantEvents),
    updatedAt:num(recRaw.updatedAt)&&recRaw.updatedAt>=0?Math.round(recRaw.updatedAt):0,
    restDays:normRestDays
  };
  return o}

